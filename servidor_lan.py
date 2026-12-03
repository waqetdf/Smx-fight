#!/usr/bin/env python3
"""Host SMX Fight Stars on a trusted local network using only Python."""

import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
from pathlib import Path
import secrets
import socket
from tempfile import TemporaryDirectory
from threading import Lock
from time import monotonic

from construir import build

MAX_BODY = 350_000
TIMEOUT = 45
ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


class Rooms:
    def __init__(self):
        self.rooms = {}
        self.lock = Lock()

    def request(self, action, body):
        with self.lock:
            now = monotonic()
            self.rooms = {code: room for code, room in self.rooms.items() if now - room["host_seen"] < TIMEOUT}
            if action == "create":
                if len(self.rooms) >= 24:
                    raise ValueError("Hay demasiadas salas activas.")
                while True:
                    code = "".join(secrets.choice(ALPHABET) for _ in range(6))
                    if code not in self.rooms:
                        break
                token = secrets.token_urlsafe(24)
                self.rooms[code] = {"host": token, "host_seen": now, "guest": None,
                                    "guest_seen": 0, "pick": None, "events": [], "held": [], "state": None}
                return {"code": code, "token": token}
            code = body.get("code")
            room = self.rooms.get(code) if isinstance(code, str) else None
            if not room:
                raise ValueError("La sala no existe o el anfitrión se ha desconectado.")
            if room["guest"] and now - room["guest_seen"] > TIMEOUT:
                room.update(guest=None, pick=None, events=[], held=[])
            if action == "join":
                if room["guest"]:
                    raise ValueError("La sala ya tiene dos jugadores.")
                room.update(guest=secrets.token_urlsafe(24), guest_seen=now, pick=None, events=[], held=[])
                return {"code": code, "token": room["guest"]}
            token = body.get("token")
            host = isinstance(token, str) and secrets.compare_digest(token, room["host"])
            guest = isinstance(token, str) and room["guest"] is not None and secrets.compare_digest(token, room["guest"])
            if not (host or guest):
                raise ValueError("La sesión de sala ha caducado.")
            if action == "leave":
                if host:
                    del self.rooms[code]
                else:
                    room.update(guest=None, pick=None, events=[], held=[])
                return {}
            if host:
                state = body.get("state")
                if state is not None and not isinstance(state, dict):
                    raise ValueError("Estado de partida inválido.")
                room.update(host_seen=now, state=state)
                events, room["events"] = room["events"], []
                connected = bool(room["guest"] and now-room["guest_seen"] < 3)
                return {"connected": connected, "pick": room["pick"] if connected else None,
                        "events": events if connected else [], "held": room["held"] if connected else []}
            room["guest_seen"] = now
            pick = body.get("pick")
            if pick is not None and (type(pick) is not int or not 0 <= pick < 200):
                raise ValueError("Selección de luchador inválida.")
            room["pick"] = pick
            events = body.get("events", [])
            if not isinstance(events, list) or len(events) > 64:
                raise ValueError("Controles de partida inválidos.")
            for event in events:
                if not (isinstance(event, list) and len(event) == 2 and
                        type(event[0]) is int and 0 <= event[0] < 12 and type(event[1]) is bool):
                    raise ValueError("Control de partida inválido.")
            held = body.get("held", [])
            if not isinstance(held, list) or len(held) > 12 or not all(type(key) is int and 0 <= key < 12 for key in held):
                raise ValueError("Estado de controles inválido.")
            room["held"] = held
            room["events"] = (room["events"]+events)[-128:]
            return {"connected": now-room["host_seen"] < 3, "state": room["state"]}


class LANServer(ThreadingHTTPServer):
    daemon_threads = True


class Handler(BaseHTTPRequestHandler):
    def send_payload(self, status, payload, media_type):
        self.send_response(status)
        self.send_header("Content-Type", media_type)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)

    def do_GET(self):
        if self.path not in ("/", "/index.html"):
            self.send_error(404)
            return
        self.send_payload(200, self.server.page, "text/html; charset=utf-8")

    def do_POST(self):
        action = self.path.rsplit("/", 1)[-1]
        if self.path != f"/lan/{action}" or action not in {"create", "join", "sync", "leave"}:
            self.send_error(404)
            return
        host = self.headers.get("Host", "")
        origin = self.headers.get("Origin")
        if (origin and origin != f"http://{host}") or self.headers.get_content_type() != "application/json":
            self.send_error(403)
            return
        try:
            length = int(self.headers.get("Content-Length", 0))
            if not 0 < length <= MAX_BODY:
                raise ValueError("Tamaño de mensaje inválido.")
            body = json.loads(self.rfile.read(length))
            if not isinstance(body, dict):
                raise ValueError("Mensaje inválido.")
            response = self.server.rooms.request(action, body)
            status = 200
        except (ValueError, UnicodeError) as error:
            status, response = 400, {"error": str(error)}
        self.send_payload(status, json.dumps(response, separators=(",", ":")).encode(),
                          "application/json; charset=utf-8")

    def log_message(self, fmt, *args):
        if self.command != "POST":
            super().log_message(fmt, *args)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--puerto", type=int, default=8765)
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args()
    with TemporaryDirectory() as work:
        page = Path(work) / "index.html"
        build(page, lan=True)
        with LANServer((args.host, args.puerto), Handler) as server:
            server.page = page.read_bytes()
            server.rooms = Rooms()
            addresses = {"127.0.0.1"}
            if args.host not in ("0.0.0.0", "127.0.0.1"):
                addresses.add(args.host)
            try:
                addresses.update(socket.gethostbyname_ex(socket.gethostname())[2])
            except OSError:
                pass
            if args.host == "0.0.0.0":
                with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as probe:
                    try:
                        probe.connect(("192.0.2.1", 9))
                        addresses.add(probe.getsockname()[0])
                    except OSError:
                        pass
            print("Abre el juego e introduce el mismo código de sala:", flush=True)
            for address in sorted(addresses):
                print(f"  http://{address}:{server.server_port}/", flush=True)
            try:
                server.serve_forever()
            except KeyboardInterrupt:
                pass


if __name__ == "__main__":
    main()
