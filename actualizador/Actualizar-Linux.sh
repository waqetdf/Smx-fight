#!/usr/bin/env bash

carpeta=$(cd -- "$(dirname -- "$0")" && pwd -P) || exit 1
juego="$carpeta/smx-fight-stars.html"
etiqueta="$carpeta/.smx-etag"
origen='https://raw.githubusercontent.com/waqetdf/Smx-fight/main/smx-fight-stars.html'

es_juego() {
    [[ -s "$1" ]] &&
        head -c 8192 -- "$1" | grep -iq '^<!doctype html>' &&
        head -c 8192 -- "$1" | grep -q '<title>SMX Fight Stars' &&
        tail -c 1024 -- "$1" | grep -iq '^</html>[[:space:]]*$'
}

actualizar() (
    for requisito in curl flock; do
        if ! command -v "$requisito" >/dev/null 2>&1; then
            printf 'Para comprobar las actualizaciones, instala %s.\n' "$requisito" >&2
            return 1
        fi
    done
    exec 9>"$carpeta/.smx-linux-lock" || return 1
    flock -w 125 9 || return 1

    temporal=$(mktemp -d -- "$carpeta/.smx-update.XXXXXX") || return 1
    trap 'rm -rf -- "$temporal"' EXIT
    trap 'exit 1' HUP INT TERM

    opciones=()
    if es_juego "$juego" && [[ -s "$etiqueta" ]]; then
        opciones+=(--etag-compare "$etiqueta")
    fi
    estado=$(curl -q --silent --show-error --fail --location --compressed \
        --proto '=https' --proto-redir '=https' --connect-timeout 5 --max-time 120 \
        --speed-time 12 --speed-limit 1024 --etag-save "$temporal/etag" \
        "${opciones[@]}" --output "$temporal/juego.html" --write-out '%{http_code}' \
        "$origen") || return 1

    case "$estado" in
        304)
            if ! es_juego "$juego"; then return 1; fi
            printf 'El juego ya está actualizado.\n'
            ;;
        200)
            if ! es_juego "$temporal/juego.html"; then
                printf 'GitHub no devolvió un archivo completo del juego.\n' >&2
                return 1
            fi
            rm -f -- "$etiqueta" || return 1
            mv -fT -- "$temporal/juego.html" "$juego" || return 1
            if [[ -s "$temporal/etag" ]]; then
                mv -fT -- "$temporal/etag" "$etiqueta"
            fi
            printf 'Se ha descargado la versión de GitHub.\n'
            ;;
        *) return 1 ;;
    esac
)

printf 'Buscando actualizaciones de SMX Fight Stars…\n'
if ! actualizar; then
    if ! es_juego "$juego"; then
        printf 'La primera descarga requiere una conexión con GitHub.\n' >&2
        exit 1
    fi
    printf 'Abriendo la última versión guardada.\n'
fi

if ! xdg-open "$juego"; then
    printf 'Abre este archivo con tu navegador: %s\n' "$juego" >&2
    exit 1
fi
