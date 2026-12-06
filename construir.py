#!/usr/bin/env python3
"""Build a self-contained SMX Fight Stars HTML from the character directories."""

import argparse
import base64
import json
import math
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parent
POSES = json.loads((ROOT / "src/poses.json").read_text(encoding="utf-8"))
SUPER_POSES = ("super-windup", "super-impact", "super-recoil")
SUPER_TRANSITIONS = ("super-approach", "super-followthrough")
OPTIONAL_POSES = set(SUPER_POSES + SUPER_TRANSITIONS) | {"light-windup", "light-approach", "light-clear", "light-turn", "launcher", "launcher-windup", "air-finisher", "air-second",
                  "dash-exit", "land", "attack-followthrough",
                  "walk-contact", "walk-midstep", "walk-pushoff", "hit"}
MECHANICS = json.loads((ROOT / "src/mecanicas.json").read_text(encoding="utf-8"))
KINDS = {"orb", "bolt", "seal", "quake", "dash", "stand"}
SHAPES = {"magic", "fist", "staff", "armor", "blade"}
STAND_POSES = (
    "idle", "light-1", "light-2", "light-3", "light-4", "heavy-1", "heavy-2",
    "heavy-3", "heavy-4", "windup", "approach", "recoil", "launcher-windup",
    "launcher", "air-light", "air-heavy", "air-finisher", "special",
)
DEFAULT_MOTION = dict(steps=7, bob=1.5, lean=.02, entry=18, drop=15, beat=[0] * 4, shape="fist")
DEFAULT_GUARD = dict(lean=.03, recoil=5)
PNG = b"\x89PNG\r\n\x1a\n"


def require(condition, message):
    if not condition:
        raise ValueError(message)


def number(value, lower, upper):
    return type(value) in (int, float) and math.isfinite(value) and lower <= value <= upper


def data_url(path, media_type, check, embed):
    data = path.read_bytes()
    require(check(data), f"Formato de imagen incorrecto en {path.name}")
    return (
        f"data:{media_type};base64,{base64.b64encode(data).decode('ascii')}"
        if embed else ""
    )


def load_sprite_calibration(folder):
    source = folder / "sprite-calibracion.json"
    if not source.is_file():
        return {}, None
    calibration = json.loads(source.read_text(encoding="utf-8"))
    reference = calibration["faceReference"]
    crop, eye = reference["crop"], reference["eye"]
    require(len(crop) == 4 and len(eye) == 2 and
            all(type(value) is int and value >= 0 for value in crop) and
            all(length > 0 for length in crop[2:]) and
            all(number(value, start, start + size)
                for value, start, size in zip(eye, crop[:2], crop[2:])) and
            number(reference["headHeight"], 15, 45) and reference["pose"] in POSES,
            "Revisa las medidas del rostro de referencia")
    frames = calibration["frames"]
    require(isinstance(frames, dict) and all(
        re.fullmatch(r"[a-z0-9-]+\.png", file) and isinstance(fit, list) and len(fit) == 4
        and all(number(value, 0, 1000) for value in fit[:2])
        and number(fit[2], 15, 45) and number(fit[3], -45, 45)
        for file, fit in frames.items()
    ), "Revisa los anclajes y proporciones de los sprites")
    return {file: fit[2] for file, fit in frames.items()}, reference["headHeight"]


def load_katana_animations(folder, embed, head_heights):
    animations = json.loads((folder / "katana-animaciones.json").read_text(encoding="utf-8"))
    require(isinstance(animations, dict), "katana-animaciones.json debe ser un objeto")
    moves = animations.get("moves")
    require(isinstance(moves, list) and len(moves) == 14,
            "La katana necesita 14 secuencias de ataque")

    def load_frame(frame, label, track_blade):
        require(isinstance(frame, dict), f"Revisa el fotograma de {label}")
        file, blade = frame.get("file"), frame.get("blade")
        anchor, baseline = frame.get("anchor", .5), frame.get("baseline", 1)
        require(isinstance(file, str) and re.fullmatch(r"[a-z0-9-]+\.png", file) and
                number(anchor, 0, 1) and number(baseline, 0, 1),
                f"Revisa el sprite y el anclaje de {label}")
        result = {
            "src": data_url(folder / "sprites" / file, "image/png",
                            lambda data: data.startswith(PNG), embed),
            "anchor": anchor, "baseline": baseline,
        }
        if file in head_heights:
            result["headHeight"] = head_heights[file]
        if track_blade:
            require(isinstance(blade, list) and len(blade) == 4 and
                    all(number(value, 0, 1) for value in blade) and blade[:2] != blade[2:],
                    f"Revisa el seguimiento de la hoja de {label}")
            result["blade"] = blade
        return result

    def load_move(move, label):
        require(isinstance(move, dict), f"{label} necesita un objeto")
        frames = move.get("frames")
        sweep, vertical = move.get("sweep", 0), move.get("vertical", 1)
        require(isinstance(frames, list) and len(frames) == 4 and
                number(sweep, -math.tau, math.tau) and number(vertical, 0, 1),
                f"{label} necesita cuatro fases y un arco válido")
        sequence = [load_frame(frame, f"la fase {phase} de {label}", True)
                    for phase, frame in enumerate(frames, 1)]
        result = {"frames": sequence, "sweep": sweep, "vertical": vertical}
        if "activeSweep" in move:
            require(number(move["activeSweep"], -math.tau, math.tau),
                    f"{label} necesita un arco de impacto válido")
            result["activeSweep"] = move["activeSweep"]
        return result

    loaded_moves = [load_move(move, f"el corte de katana {index}")
                    for index, move in enumerate(moves, 1)]
    output = {"katanaMoves": loaded_moves}
    if "skillSweep" in animations:
        output["katanaSkillSweepVariant"] = len(loaded_moves)
        loaded_moves.append(load_move(animations["skillSweep"], "el barrido de katana"))
    if "field" in animations:
        field = animations["field"]
        require(isinstance(field, list) and len(field) == 4,
                "La definitiva de campo de la katana necesita cuatro fotogramas")
        output["katanaFieldFrames"] = [
            load_frame(frame, f"la fase {phase} de la definitiva de campo", False)
            for phase, frame in enumerate(field, 1)
        ]
    return output


def load_kit(kit):
    require(isinstance(kit, dict) and set(kit) ==
            {"active", "fieldUltimate", "attackUltimate", "passive"},
            "'kit' necesita habilidades activas, definitiva de campo, definitiva de ataque y pasiva")
    active = kit["active"]
    require(isinstance(active, list) and 2 <= len(active) <= 4,
            "'kit.active' necesita de 2 a 4 habilidades")

    def move(entry, category):
        require(isinstance(entry, dict), f"'{category}' debe definir un movimiento")
        for field in ("id", "name", "icon"):
            require(isinstance(entry.get(field), str) and entry[field].strip(),
                    f"'{category}.{field}' debe ser texto")
        identifier = entry["id"]
        if category in ("fieldUltimate", "attackUltimate"):
            mechanic = entry.get("mechanic")
            require(isinstance(mechanic, str) and MECHANICS[category].get(mechanic) == identifier,
                    f"'{category}' necesita una mecánica registrada para su función")
        else:
            require(identifier in MECHANICS[category],
                    f"Mecánica desconocida para '{category}': {identifier}")
        result = [entry["name"], identifier, entry["icon"]]
        if category in ("active", "attackUltimate"):
            cooldown = entry.get("cooldown")
            require(number(cooldown, .1, 120), f"'{category}.cooldown' debe estar entre 0,1 y 120 segundos")
            result.append(cooldown)
        return result

    abilities = [move(entry, "active") for entry in active]
    require(len({entry[1] for entry in abilities}) == len(abilities),
            "Las habilidades activas deben tener identificadores distintos")
    return abilities + [None] * (4 - len(abilities)) + [
        move(kit[category], category)
        for category in ("fieldUltimate", "attackUltimate", "passive")
    ]


def load_character(folder, embed=True):
    try:
        profile = json.loads((folder / "character.json").read_text(encoding="utf-8"))
        require(isinstance(profile, dict), "character.json debe contener un objeto")
        kit = profile.pop("kit", None)
        profile["skillBook"] = load_kit(kit)
        profile["fieldMechanic"] = kit["fieldUltimate"]["mechanic"]
        profile["attackMechanic"] = kit["attackUltimate"]["mechanic"]
        require(profile["fieldMechanic"] != "iai" or (folder / "shodan").is_dir(),
                "Redención Shodan necesita sus sprites en 'shodan/'")
        for field in ("name", "role", "special"):
            require(isinstance(profile.get(field), str) and profile[field].strip(),
                    f"'{field}' debe ser texto")
        require(number(profile.get("speed"), 0.1, 15), "'speed' debe estar entre 0.1 y 15")
        require(number(profile.get("power"), .1, 4), "'power' debe estar entre 0.1 y 4")
        require(number(profile.get("artScale", 1), .4, 2),
                "'artScale' debe estar entre 0.4 y 2")
        require(isinstance(profile.get("color"), str) and re.fullmatch(r"#[\da-fA-F]{6}", profile["color"]),
                "'color' debe tener formato #RRGGBB")
        require(profile.get("kind") in KINDS, f"'kind' debe ser uno de {', '.join(sorted(KINDS))}")
        order = profile.get("order", 100)
        require(type(order) is int, "'order' debe ser entero")

        motion = {**DEFAULT_MOTION, **profile.get("motion", {})}
        require(motion["shape"] in SHAPES, "'motion.shape' no reconoce ese estilo")
        for key, lower, upper in (("steps", 1, 30), ("bob", 0, 10), ("lean", -.2, .2),
                                  ("entry", 1, 90), ("drop", 1, 90)):
            require(number(motion[key], lower, upper), f"'motion.{key}' está fuera de rango")
        beat = motion["beat"]
        require(isinstance(beat, list) and len(beat) == 4 and
                all(type(n) is int and -6 <= n <= 24 for n in beat),
                "'motion.beat' necesita cuatro enteros entre -6 y 24")

        guard = {**DEFAULT_GUARD, **profile.get("guard", {})}
        require(number(guard["lean"], -.5, .5) and number(guard["recoil"], 0, 25),
                "'guard' tiene valores fuera de rango")
        impacts = profile.get("heavyImpactHeights", [109, 132, 120, 95])
        require(isinstance(impacts, list) and len(impacts) == 4 and
                all(number(n, 0, 240) for n in impacts),
                "'heavyImpactHeights' necesita cuatro alturas")
        idle = profile.get("idle", "idle")
        require(idle in ("idle", "idle-alternate"), "'idle' debe ser idle o idle-alternate")
        settings = profile.get("frames", {})
        require(isinstance(settings, dict), "'frames' debe contener un objeto")
        require(all(name in POSES for name in settings), "'frames' tiene un nombre de sprite desconocido")

        aliases = profile.get("poseAliases", {})
        require(isinstance(aliases, dict) and all(
            name in POSES and name is not None and source in POSES and
            source is not None and source not in aliases
            for name, source in aliases.items()
        ), "'poseAliases' debe enlazar poses directas")

        light_arcs = profile.get("lightArcs")
        if light_arcs is not None:
            require(isinstance(light_arcs, list) and len(light_arcs) == 4 and all(
                isinstance(arc, list) and len(arc) == 7
                and all(number(value, -600, 600) for value in arc)
                and arc[2] > 4 and arc[3] > 4 for arc in light_arcs
            ), "'lightArcs' necesita cuatro arcos válidos")
        skipped_walk = profile.get("skipWalkPoses", [])
        require(isinstance(skipped_walk, list) and all(
            isinstance(name, str) and name.startswith("walk-") and name in POSES
            for name in skipped_walk
        ) and len(set(skipped_walk)) <= 6, "'skipWalkPoses' debe conservar al menos tres poses")
        profile["skipWalkSlots"] = [POSES.index(name) for name in skipped_walk]
        head_heights, reference_head_height = load_sprite_calibration(folder)
        if reference_head_height is not None:
            profile["referenceHeadHeight"] = reference_head_height
        if any(move and move[1] == "meteorSolder" for move in profile["skillBook"][:4]):
            poses = json.loads((folder / "soldador-animacion.json").read_text(encoding="utf-8"))
            require(isinstance(poses, list) and len(poses) == 20, "Faltan las poses del soldador")
            for index, frame in enumerate(poses, 1):
                require(isinstance(frame, dict) and number(frame.get("anchor"), 0, 1)
                        and number(frame.get("headHeight"), 15, 45)
                        and isinstance(frame.get("grip"), list) and len(frame["grip"]) == 2
                        and all(number(value, 0, 1) for value in frame["grip"]),
                        f"Revisa el anclaje corporal del soldador en la pose {index}")
                sprite = folder / "sprites" / f"meteoro-{index}.png"
                header = sprite.read_bytes()[:24]
                frame["width"] = int.from_bytes(header[16:20], "big")
                frame["height"] = int.from_bytes(header[20:24], "big")
                frame["src"] = data_url(sprite, "image/png", lambda data: data.startswith(PNG), embed)
            profile["solderBodies"] = poses
            profile["solderHead"] = data_url(folder / "sprites" / "meteoro-soldador.png", "image/png",
                                             lambda data: data.startswith(PNG), embed)
            authored = folder / "soldador-imagegen"
            if (authored / "frames.json").is_file():
                clips = json.loads((authored / "frames.json").read_text(encoding="utf-8"))
                for name, clip in clips.items():
                    frames = clip["frames"]
                    require(len(frames) >= 8 and 0 <= clip["impact"] < len(frames),
                            f"Secuencia ImageGen incompleta: {name}")
                    for index, frame in enumerate(frames, 1):
                        require(re.fullmatch(r"(?:light[1-5]|heavy[1-4]|side|overhead|raise|lower)", name)
                                and frame["file"] == f"{name}-{index:02}.webp"
                                and all(number(frame[key], 0, 1.15) for key in ("anchor", "baseline")),
                                f"Anclaje ImageGen incorrecto: {name}-{index}")
                        frame["src"] = data_url(authored / frame.pop("file"), "image/webp",
                                                lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP", embed)
                profile["solderAuthored"] = clips
        frames = []
        for name in POSES:
            if name is None or name in skipped_walk or (name == "idle-alternate" and idle != name):
                frames.append(None)
                continue
            sprite = folder / "sprites" / f"{aliases.get(name, name)}.png"
            if name in OPTIONAL_POSES and not sprite.is_file():
                require(name not in settings, f"Falta el sprite opcional configurado: {name}.png")
                frames.append(None)
                continue
            spec = settings.get(name, {})
            anchor, scale = spec.get("anchor", .5), spec.get("scale", 1)
            require(number(anchor, 0, 1) and number(scale, .4, 2),
                    f"Revisa el anclaje y escala de {name}")
            frame = {
                "src": data_url(sprite, "image/png",
                                lambda data: data.startswith(PNG), embed),
                "anchor": anchor, "scale": scale,
            }
            if sprite.name in head_heights:
                frame["headHeight"] = head_heights[sprite.name]
            if "blade" in spec:
                blade = spec["blade"]
                require(isinstance(blade, list) and len(blade) == 3 and all(
                    isinstance(point, list) and len(point) == 2 and
                    all(number(value, 0, 1) for value in point) for point in blade
                ) and blade[0] != blade[2], f"'blade' de {name} necesita base, centro y punta")
                frame["blade"] = blade
            frames.append(frame)


        if profile.get("duo"):
            partner = folder / "companion"
            partner_poses = profile.pop("duoPoseFiles", {})
            require(isinstance(partner_poses, dict) and all(
                pose in POSES and isinstance(name, str) and re.fullmatch(r"[a-z0-9-]+", name)
                for pose, name in partner_poses.items()
            ), "'duoPoseFiles' debe asignar nombres de sprites válidos")
            profile["duoFrames"] = [
                data_url(partner / f"{partner_poses.get(name, aliases.get(name, name))}.png",
                         "image/png", lambda data: data.startswith(PNG), embed) if frame else None
                for name, frame in zip(POSES, frames)
            ]
            relay_poses = ("relay-ready", "relay-stride", "relay-brake", "relay-retreat")
            relay_files = [folder / side / f"{pose}.png"
                           for side in ("sprites", "companion") for pose in relay_poses]
            if any(file.is_file() for file in relay_files):
                profile["duoRelayFrames"] = [
                    data_url(file, "image/png", lambda data: data.startswith(PNG), embed)
                    for file in relay_files
                ]
            basic_files = [folder / side / f"basic-{kind}-{variant}.png"
                           for side in ("sprites", "companion")
                           for kind in ("light", "heavy") for variant in range(1, 4)]
            if any(file.is_file() for file in basic_files):
                profile["duoBasicFrames"] = [
                    data_url(file, "image/png", lambda data: data.startswith(PNG), embed)
                    for file in basic_files
                ]
            leash_files = [partner / f"leash-{phase}.png"
                           for phase in ("windup", "cast", "pull")]
            if any(file.is_file() for file in leash_files):
                profile["duoLeashFrames"] = [
                    data_url(file, "image/png", lambda data: data.startswith(PNG), embed)
                    for file in leash_files
                ]
            pounce_files = [folder / "sprites" / f"pounce-{phase}.png"
                            for phase in ("collar", "crouch", "flight", "land")]
            if any(file.is_file() for file in pounce_files):
                profile["duoPounceFrames"] = [
                    data_url(file, "image/png", lambda data: data.startswith(PNG), embed)
                    for file in pounce_files
                ]
            turron_files = [folder / "sprites" / f"turron-{phase}.png"
                            for phase in ("windup", "throw", "recover")]
            if any(file.is_file() for file in turron_files):
                profile["duoTurronFrames"] = [
                    data_url(file, "image/png", lambda data: data.startswith(PNG), embed)
                    for file in turron_files
                ]

        if profile.get("randomArsenal") and (folder / "katana-animaciones.json").is_file():
            profile.update(load_katana_animations(folder, embed, head_heights))
        elif profile.get("randomArsenal"):
            impact_poses = (
                *(f"katana-ligero-{i}" for i in range(1, 5)),
                *(f"katana-fuerte-{i}" for i in range(1, 5)),
                "katana-ascendente", "katana-aereo-ligero", "katana-aereo-fuerte", "katana-remate-aereo",
                "katana-embestida", "katana-super",
            )
            phase_poses = ("katana-preparacion-nueva", "katana-impulso-nuevo",
                           "katana-seguimiento-nuevo", "katana-recuperacion-nueva",
                           "katana-preparacion-embestida")
            profile["arsenalImpactAnchors"] = [.38, .44, .43, .45, .42, .48, .44, .46,
                                                .43, .38, .44, .43, .42, .45]
            profile["arsenalPhaseAnchors"] = [.61, .44, .40, .48, .56]
            profile["katanaWindupAnchors"] = [.46, .65, .45, .60, .49, .52, .66, .55]
            blade_paths = json.loads((folder / "katana-trayectorias.json").read_text(encoding="utf-8"))
            require(len(blade_paths) == len(impact_poses) and all(
                len(path) == 6 and all(number(value, 0, 1) for value in path[:4])
                and number(path[4], -3, 3) and number(path[5], 0, 1)
                and path[:2] != path[2:4]
                for path in blade_paths
            ), "Revisa las trayectorias de la katana")
            profile["katanaBladePaths"] = blade_paths
            profile["arsenalFrames"] = [[
                data_url(folder / "sprites" / f"{pose}.png", "image/png",
                         lambda data: data.startswith(PNG), embed)
                for pose in impact_poses
            ]]
            profile["arsenalPhaseFrames"] = [[
                data_url(folder / "sprites" / f"{pose}.png", "image/png",
                         lambda data: data.startswith(PNG), embed)
                for pose in phase_poses
            ]]
            profile["katanaWindupFrames"] = [
                data_url(folder / "sprites" / f"katana-enlace-{i}.png", "image/png",
                         lambda data: data.startswith(PNG), embed)
                for i in range(1, 9)
            ]
        pixel_portrait = folder / "portrait-pixel.webp"
        portrait = pixel_portrait if pixel_portrait.is_file() else folder / "portrait.webp"
        if not portrait.is_file():
            portrait = folder.parent.parent / "recursos" / "retratos" / f"{folder.name}.webp"
        profile.update(
            slug=folder.name, order=order, motion=motion, guard=guard,
            heavyImpactHeights=impacts, idlePose=POSES.index(idle), frames=frames,
            portrait=data_url(portrait, "image/webp",
                              lambda data: data.startswith(b"RIFF") and data[8:12] == b"WEBP", embed),
        )
        skill_atlas = folder / "habilidades.png"
        require(skill_atlas.is_file(), "Falta la hoja de sprites de habilidades")
        profile["skillAtlas"] = data_url(skill_atlas, "image/png", lambda data:
                                         data.startswith(PNG) and data[16:24] ==
                                         b"\x00\x00\x00\xc0\x00\x00\x00\xe0", embed)
        idle_sprite = folder / "sprites" / (aliases.get(idle, idle) + ".png")
        profile["skillBodyHeight"] = int.from_bytes(idle_sprite.read_bytes()[20:24], "big")
        walk_heights = []
        for name in (f"walk-{index}" for index in range(1, 7)):
            if name in skipped_walk:
                continue
            path = folder / "sprites" / f"{aliases.get(name, name)}.png"
            if path.is_file():
                walk_heights.append(int.from_bytes(path.read_bytes()[20:24], "big"))
        walk_heights.sort()
        profile["walkBodyHeight"] = (walk_heights[len(walk_heights) // 2]
                                     if walk_heights else profile["skillBodyHeight"])
        for key, name in (("skillBodyAtlas", "habilidades-poses.webp"),
                          ("skillShodanAtlas", "habilidades-shodan.webp"),
                          ("stompAtlas", "pisoton-poses.webp"),
                          ("sandeRunAtlas", "sande-carrera.webp")):
            atlas = folder / name
            if atlas.is_file():
                profile[key] = data_url(atlas, "image/webp", lambda data:
                                        data.startswith(b"RIFF") and data[8:12] == b"WEBP", embed)
        form_directory = folder / "shodan"
        if form_directory.is_dir():
            forms = json.loads((form_directory / "frames.json").read_text(encoding="utf-8"))
            originals = {sprite.stem for sprite in (folder / "sprites").glob("*.png")}
            skipped_shodan = profile.get("shodanSkipWalkPoses", [])
            require(isinstance(skipped_shodan, list) and all(
                isinstance(name, str) and name.startswith("walk-") and name in originals
                for name in skipped_shodan
            ) and len(set(skipped_shodan)) <= 6, "Conserva al menos tres poses de marcha Shodan")
            extras = profile.get("shodanExtraPoses", [])
            require(isinstance(extras, list) and all(
                isinstance(name, str) and re.fullmatch(r"[a-z0-9-]+", name)
                and name not in POSES and name != "transform-reveal"
                for name in extras
            ) and len(set(extras)) == len(extras), "Poses adicionales Shodan incorrectas")
            require(set(forms) == (originals - set(skipped_shodan)) | {"transform-reveal"} | set(extras),
                    "Cada sprite original necesita su propia pose Shodan")
            canvas = profile.get("shodanCanvas")
            require(isinstance(canvas, dict) and all(
                type(canvas.get(key)) is int and 1 <= canvas[key] <= 1024
                for key in ("width", "height", "baseline", "bodyHeight")
            ) and canvas["bodyHeight"] <= canvas["baseline"] < canvas["height"],
                "El lienzo y la línea de apoyo Shodan deben ser comunes")
            dimensions = (canvas["width"].to_bytes(4, "big") +
                          canvas["height"].to_bytes(4, "big"))
            for name, frame in forms.items():
                require(name == "transform-reveal" or name in POSES or name in extras, "Pose Shodan desconocida")
                blade = frame.get("blade")
                if blade is not None:
                    require(isinstance(blade, list) and len(blade) == 3 and all(
                        isinstance(point, list) and len(point) == 2 and
                        all(number(value, 0, 1) for value in point) for point in blade
                    ), f"Anclajes de espada Shodan incorrectos: {name}")
                frame["src"] = data_url(form_directory / (name + ".png"), "image/png",
                                        lambda data: data.startswith(PNG) and
                                        data[16:24] == dimensions, embed)
            canvas["referenceHeight"] = profile["skillBodyHeight"]
            profile["shodanFrames"] = [forms.get(name) for name in POSES]
            profile["shodanReveal"] = forms["transform-reveal"]
            profile["shodanExtraFrames"] = {name: forms[name] for name in extras}
        attack_rig = profile.get("attackRig")
        if attack_rig is not None:
            require(isinstance(attack_rig, dict) and all(
                number(attack_rig.get(key), low, high)
                for key, low, high in (("neck", .15, .4), ("hips", .45, .8),
                                       ("armOffset", .08, .35), ("turn", 1, 6))
            ), "'attackRig' necesita cuello, cadera y anclaje del brazo válidos")
        rig_file = folder / "walk-rig.json"
        if rig_file.is_file():
            rig = json.loads(rig_file.read_text(encoding="utf-8"))
            require(all(type(rig.get(k)) is int and 0 < rig[k] <= 512
                        for k in ("width", "height", "origin", "floor")),
                    "Revisa las dimensiones y anclajes del rig de marcha")
            require(rig["origin"] < rig["width"] and rig["floor"] <= rig["height"],
                    "El origen del rig debe estar dentro de su lienzo")
            parts = rig.get("parts")
            require(isinstance(parts, dict) and all(
                isinstance(rect, list) and len(rect) == 4
                and all(type(value) is int and 0 <= value <= 4096 for value in rect)
                and rect[2] > 0 and rect[3] > 0 for rect in parts.values()
            ), "Revisa las regiones del atlas de marcha")
            rig_frames = rig.get("frames")
            require(isinstance(rig_frames, dict) and all(
                name in POSES and name.startswith("walk-") and isinstance(layers, list)
                and 0 < len(layers) <= 16 and all(
                    isinstance(layer, list) and len(layer) in (3, 4) and layer[0] in parts
                    and all(type(value) is int and -256 <= value <= 512 for value in layer[1:3])
                    and (len(layer) == 3 or isinstance(layer[3], list)
                         and 1 <= len(layer[3]) <= 3 and all(
                             isinstance(joint, list) and len(joint) == 3
                             and all(type(value) is int and -256 <= value <= 512 for value in joint[:2])
                             and number(joint[2], -45, 45) for joint in layer[3]
                         ))
                    for layer in layers
                ) for name, layers in rig_frames.items()
            ), "Revisa las capas del rig de marcha")
            rig["frames"] = {POSES.index(name): layers for name, layers in rig_frames.items()}
            rig["src"] = data_url(folder / "walk-parts.png", "image/png",
                                  lambda data: data.startswith(PNG), embed)
            profile["walkRig"] = rig
        if profile["kind"] == "stand":
            require("specialMove" in profile, "Configura el especial del Stand")
            stand_aliases = profile.get("standAliases", {})
            require(isinstance(stand_aliases, dict) and all(
                pose in STAND_POSES and isinstance(asset, str)
                and re.fullmatch(r"[a-z0-9-]+", asset) for pose, asset in stand_aliases.items()
            ), "'standAliases' debe enlazar poses del Stand con nombres de archivo")
            assets = {stand_aliases.get(pose, pose) for pose in STAND_POSES}
            super_files = {pose for pose in SUPER_POSES + SUPER_TRANSITIONS
                           if (folder / "sprites" / f"stand-{pose}.png").is_file()}
            require(not super_files or set(SUPER_POSES).issubset(super_files),
                    "El superataque del Stand necesita las tres poses")
            assets.update(super_files)
            for pose in ("air-second", "attack-followthrough"):
                if (folder / "sprites" / f"stand-{pose}.png").is_file():
                    assets.add(pose)
            anchors = profile.get("standAnchors", {})
            require(isinstance(anchors, dict) and set(anchors) == assets
                    and all(isinstance(point, list) and len(point) == 2
                            and all(number(value, 0, 1) for value in point)
                            for point in anchors.values()),
                    "'standAnchors' necesita un punto por pose del Stand")
            profile["standSprites"] = {
                pose: data_url(folder / "sprites" / f"stand-{pose}.png", "image/png",
                               lambda data: data.startswith(PNG), embed)
                for pose in sorted(assets)
            }
        reach = profile.get("attackReach", {})
        require(isinstance(reach, dict) and all(
            action in {"light", "heavy", "air", "launcher"} and number(extra, 0, 60)
            for action, extra in reach.items()
        ), "'attackReach' admite entre 0 y 60 unidades extra por tipo de ataque")
        if "launcher" in profile:
            launcher = profile["launcher"]
            require(isinstance(launcher, dict) and type(launcher.get("start")) is int
                    and 6 <= launcher["start"] <= 22
                    and number(launcher.get("range"), 70, 180)
                    and number(launcher.get("damage"), 1, 25),
                    "Configura start, range y damage en 'launcher'")
        if "specialEnergy" in profile:
            require(type(profile["specialEnergy"]) is int and
                    0 <= profile["specialEnergy"] <= 100,
                    "'specialEnergy' debe ser un entero de 0 a 100")
        if "specialMove" in profile:
            move = profile["specialMove"]
            require(isinstance(move, dict) and all(number(move.get(k), 1, 600)
                    for k in ("start", "end", "damage")) and move["end"] > move["start"],
                    "Configura start, end y damage en 'specialMove'")
            keys = ("speed", "radius") if profile["kind"] in {"orb", "bolt", "seal"} else ("range",)
            require(all(number(move.get(k), 1, 600) for k in keys),
                    f"'specialMove' necesita también {', '.join(keys)}")
        return profile
    except (OSError, ValueError, TypeError, AttributeError) as error:
        raise ValueError(f"{folder.name}: {error}") from error


def load_roster(directory, embed=True):
    folders = sorted(folder for folder in directory.iterdir() if folder.is_dir() and not folder.name.startswith("."))
    require(len(folders) >= 2, "El juego necesita al menos dos carpetas de personaje")
    return sorted((load_character(folder, embed) for folder in folders),
                  key=lambda fighter: (fighter["order"], fighter["slug"]))


def build_script(roster, lan=False):
    src = ROOT / "src"
    data = json.dumps(roster, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
    data = data.replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")
    # Give aliases and shared art one decoded URL string in the standalone file.
    assets = {}

    def image_reference(match):
        source = match[1]
        index = assets.setdefault(source, len(assets))
        return f"fighterAssets[{index}]"

    data = re.sub(r'"(data:image/[a-z]+;base64,[A-Za-z0-9+/=]+)"', image_reference, data)
    icons = [
        data_url(ROOT / "recursos" / "ods" / f"{number}.png", "image/png",
                 lambda content: content.startswith(PNG), True)
        for number in range(1, 18)
    ]
    combat_icons = {
        file.stem: data_url(file, "image/png", lambda content: content.startswith(PNG), True)
        for file in sorted((ROOT / "recursos" / "arte-combate").glob("*.png"))
    }
    courtyard = data_url(
        ROOT / "recursos" / "escenarios" / "patio.webp", "image/webp",
        lambda content: content.startswith(b"RIFF") and content[8:12] == b"WEBP", True,
    )
    script = "\n".join((src / part).read_text(encoding="utf-8")
                       for part in ("menu.js", "controles.js", "audio.js", "definitivas.js", "habilidades.js", "arte-combate.js", "entrenamiento.js", "combate.js", "lan.js", "soldador.js", "render.js"))
    return (script.replace("__FIGHTER_ASSETS__", json.dumps(list(assets), separators=(",", ":")), 1)
            .replace("__FIGHTERS__", data, 1)
            .replace("__COMBAT_ART__", json.dumps(combat_icons, separators=(",", ":")), 1)
            .replace("__COURTYARD__", json.dumps(courtyard), 1)
            .replace("__ODS_ICONS__", json.dumps(icons, separators=(",", ":")), 1)
            .replace("__LAN_ENABLED__", "true" if lan else "false", 1))


def build(output, lan=False):
    roster = load_roster(ROOT / "personajes")
    src = ROOT / "src"
    html = (src / "juego.html").read_text(encoding="utf-8")
    html = html.replace("__STYLES__", (src / "estilos.css").read_text(encoding="utf-8"), 1)
    diego_selection_background = data_url(
        ROOT / "personajes" / "diego" / "fondo-seleccion.webp", "image/webp",
        lambda content: content.startswith(b"RIFF") and content[8:12] == b"WEBP", True,
    )
    html = html.replace("__DIEGO_SELECTION_BACKGROUND__", diego_selection_background, 1)
    html = html.replace("__SCRIPTS__", build_script(roster, lan), 1)
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(html, encoding="utf-8")
    return len(roster)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--salida", type=Path, default=ROOT / "dist/smx-fight-stars.html",
                        help="ruta del archivo HTML generado")
    options = parser.parse_args()
    try:
        count = build(options.salida)
    except (OSError, ValueError) as error:
        parser.exit(1, f"No se pudo construir el juego: {error}\n")
    print(f"{count} luchadores · {options.salida}")


if __name__ == "__main__":
    main()
