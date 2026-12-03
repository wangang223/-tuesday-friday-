#!/usr/bin/env python3
"""Dependency-free web, WebSocket, and room server for Tuesday, Friday."""

from __future__ import annotations

import argparse
import base64
import hashlib
import json
import mimetypes
import os
import secrets
import socket
import socketserver
import struct
import threading
import time
from pathlib import Path
from urllib.parse import unquote, urlsplit


ROOT = Path(__file__).resolve().parent
ROOM_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
MAX_MESSAGE_BYTES = 1_000_000
MAX_MEMBERS = 8
TEAM_SIZE = 4
CHARACTER_NAMES = (
    "wpy",
    "ldl",
    "fxt",
    "fk",
    "wtr",
    "qty",
    "cyj",
    "wyz",
    "chr",
    "qym",
    "zhc",
    "lyc",
    "游客",
)


def json_bytes(value: object) -> bytes:
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def clean_character_name(value: object) -> str:
    candidate = str(value or "").strip()
    return candidate if candidate in CHARACTER_NAMES else ""


def sanitize_input(payload: dict) -> dict:
    def number(value: object, minimum: float, maximum: float, default: float = 0.0) -> float:
        try:
            parsed = float(value)
        except (TypeError, ValueError):
            return default
        if parsed != parsed:
            return default
        return max(minimum, min(maximum, parsed))

    def sequence(value: object) -> int:
        try:
            return max(0, min(2_147_483_647, int(value)))
        except (TypeError, ValueError, OverflowError):
            return 0

    return {
        "moveX": number(payload.get("moveX"), -1.0, 1.0),
        "moveZ": number(payload.get("moveZ"), -1.0, 1.0),
        "sprint": payload.get("sprint") is True,
        "shootSeq": sequence(payload.get("shootSeq")),
        "passSeq": sequence(payload.get("passSeq")),
        "shootPower": number(payload.get("shootPower"), 0.0, 1.0),
    }


def sanitize_command(command: object) -> object:
    if isinstance(command, str) and command in ("pause", "resume", "restart", "ready"):
        return command
    if not isinstance(command, dict):
        return None
    command_type = command.get("type")
    if command_type == "keeper-choice":
        choice = command.get("choice")
        return {
            "type": "keeper-choice",
            "choice": choice if isinstance(choice, bool) else None,
        }
    if command_type == "penalty-direction":
        direction = command.get("direction")
        if direction in ("left", "middle", "right"):
            return {
                "type": "penalty-direction",
                "direction": direction,
            }
    return None


class WebSocketConnection:
    def __init__(self, sock: socket.socket):
        self.sock = sock
        self.send_lock = threading.Lock()
        self.alive = True
        self.code: str | None = None
        self.member_id: int | None = None

    def send_frame(self, opcode: int, payload: bytes = b"") -> bool:
        if not self.alive:
            return False
        header = bytearray([0x80 | opcode])
        length = len(payload)
        if length < 126:
            header.append(length)
        elif length < 65536:
            header.append(126)
            header.extend(struct.pack("!H", length))
        else:
            header.append(127)
            header.extend(struct.pack("!Q", length))
        try:
            with self.send_lock:
                self.sock.sendall(header)
                self.sock.sendall(payload)
            return True
        except OSError:
            self.alive = False
            return False

    def send_json(self, message: dict) -> bool:
        return self.send_frame(0x1, json_bytes(message))

    def close(self, code: int = 1000, reason: str = "") -> None:
        if not self.alive:
            return
        payload = struct.pack("!H", code) + reason.encode("utf-8")[:120]
        self.send_frame(0x8, payload)
        self.alive = False
        try:
            self.sock.shutdown(socket.SHUT_RDWR)
        except OSError:
            pass

    def receive_frame(self) -> tuple[bool, int, bytes] | None:
        first = self._read_exact(2)
        if not first:
            return None
        fin = bool(first[0] & 0x80)
        opcode = first[0] & 0x0F
        masked = bool(first[1] & 0x80)
        length = first[1] & 0x7F

        if length == 126:
            extended = self._read_exact(2)
            if not extended:
                return None
            length = struct.unpack("!H", extended)[0]
        elif length == 127:
            extended = self._read_exact(8)
            if not extended:
                return None
            length = struct.unpack("!Q", extended)[0]

        if length > MAX_MESSAGE_BYTES:
            self.close(1009, "Message too large")
            return None

        mask = self._read_exact(4) if masked else None
        if masked and mask is None:
            return None
        payload = self._read_exact(length)
        if payload is None:
            return None
        if mask:
            payload = bytes(byte ^ mask[index % 4] for index, byte in enumerate(payload))
        return fin, opcode, payload

    def _read_exact(self, length: int) -> bytes | None:
        chunks = bytearray()
        while len(chunks) < length:
            try:
                chunk = self.sock.recv(length - len(chunks))
            except (ConnectionError, OSError):
                return None
            if not chunk:
                return None
            chunks.extend(chunk)
        return bytes(chunks)


class RoomManager:
    def __init__(self):
        self.lock = threading.RLock()
        self.rooms: dict[str, dict] = {}
        self.member_serial = 0
        self.room_serial = 0

    def create_room(self, connection: WebSocketConnection, raw_name: object) -> None:
        with self.lock:
            if connection.code:
                connection.send_json({"type": "error", "message": "你已经在一个房间中。", "fatal": False})
                return
            code = self._new_code()
            self.member_serial += 1
            member_id = self.member_serial
            name = self._available_name(raw_name)
            self.rooms[code] = {
                "code": code,
                "created": time.time(),
                "host_id": member_id,
                "members": {
                    member_id: {
                        "connection": connection,
                        "name": name,
                        "team": "home",
                        "slot": 0,
                        "ready": False,
                        "joined": time.time(),
                    }
                },
            }
            connection.code = code
            connection.member_id = member_id
            self._send_room(connection, self.rooms[code], "room")
            print(f"[room {code}] host {name} created")

    def join_room(self, connection: WebSocketConnection, raw_code: str, raw_name: object) -> None:
        code = "".join(char for char in str(raw_code).upper() if char.isalnum())[:6]
        error = None
        room = None
        member_id = None
        with self.lock:
            if connection.code:
                error = "你已经在一个房间中。"
            elif not code or code not in self.rooms:
                error = "没有找到这个房间，请检查房间号。"
            else:
                room = self.rooms[code]
                if len(room["members"]) >= MAX_MEMBERS:
                    error = "房间已满，8 个位置都有玩家了。"
                else:
                    team, slot = self._next_team_slot(room)
                    if team is None:
                        error = "房间队伍已满。"
                    else:
                        self.member_serial += 1
                        member_id = self.member_serial
                        name = self._available_name(raw_name, room)
                        room["members"][member_id] = {
                            "connection": connection,
                            "name": name,
                            "team": team,
                            "slot": slot,
                            "ready": False,
                            "joined": time.time(),
                        }
                        connection.code = code
                        connection.member_id = member_id
        if error:
            connection.send_json({"type": "error", "message": error, "fatal": False})
            return
        assert room is not None and member_id is not None
        self._send_room(connection, room, "room")
        self.broadcast_room(room, exclude=connection)
        member = room["members"][member_id]
        print(f"[room {code}] {member['name']} joined ({member['team']} {member['slot'] + 1})")

    def update_profile(self, connection: WebSocketConnection, message: dict) -> None:
        with self.lock:
            room, member = self._member(connection)
            if not room or not member:
                return
            if "name" in message:
                name = clean_character_name(message.get("name"))
                if not name:
                    connection.send_json({"type": "error", "message": "请选择名单中的角色名。", "fatal": False})
                    return
                if any(
                    other is not member and data["name"] == name
                    for other in room["members"].values()
                    for data in [other]
                ):
                    connection.send_json({"type": "error", "message": "这个角色已经被其他玩家选择。", "fatal": False})
                    return
                member["name"] = name
            if isinstance(message.get("ready"), bool):
                member["ready"] = message["ready"]
        self.broadcast_room(room)

    def forward_input(self, connection: WebSocketConnection, payload: dict) -> None:
        with self.lock:
            room = self.rooms.get(connection.code or "")
            host = room["members"].get(room["host_id"]) if room else None
            member_id = connection.member_id
        if not room or not host or member_id is None:
            return
        if member_id == room["host_id"]:
            return
        host_connection = host["connection"]
        if host_connection.alive:
            host_connection.send_json(
                {
                    "type": "peer-input",
                    "memberId": member_id,
                    "input": sanitize_input(payload),
                }
            )

    def forward_command(self, connection: WebSocketConnection, command: object) -> None:
        with self.lock:
            room = self.rooms.get(connection.code or "")
            host = room["members"].get(room["host_id"]) if room else None
            member_id = connection.member_id
        if not room or not host or member_id == room["host_id"]:
            return
        host_connection = host["connection"]
        if host_connection.alive:
            host_connection.send_json(
                {"type": "peer-command", "memberId": member_id, "command": command}
            )

    def broadcast_snapshot(self, connection: WebSocketConnection, snapshot: dict) -> None:
        with self.lock:
            room = self.rooms.get(connection.code or "")
            if not room or room["host_id"] != connection.member_id:
                return
            recipients = [
                member["connection"]
                for member_id, member in room["members"].items()
                if member_id != connection.member_id
            ]
        message = {"type": "snapshot", "snapshot": snapshot}
        for recipient in recipients:
            if recipient.alive:
                recipient.send_json(message)

    def disconnect(self, connection: WebSocketConnection) -> None:
        close_message = None
        notify_room = None
        removed_name = ""
        with self.lock:
            code = connection.code
            member_id = connection.member_id
            if not code or code not in self.rooms or member_id is None:
                return
            room = self.rooms[code]
            member = room["members"].get(member_id)
            if not member:
                return
            removed_name = member["name"]
            if room["host_id"] == member_id:
                recipients = [
                    data["connection"]
                    for other_id, data in room["members"].items()
                    if other_id != member_id
                ]
                del self.rooms[code]
                close_message = recipients
            else:
                del room["members"][member_id]
                notify_room = room
            connection.code = None
            connection.member_id = None
        if close_message is not None:
            for recipient in close_message:
                recipient.code = None
                recipient.member_id = None
                if recipient.alive:
                    recipient.send_json({"type": "room-closed"})
            print(f"[room {code}] host {removed_name} left; room closed")
        elif notify_room is not None:
            self.broadcast_room(notify_room)
            print(f"[room {code}] {removed_name} left")

    def broadcast_room(self, room: dict, exclude: WebSocketConnection | None = None) -> None:
        with self.lock:
            recipients = [
                member["connection"]
                for member in room["members"].values()
                if member["connection"] is not exclude
            ]
        for recipient in recipients:
            if recipient.alive:
                recipient.send_json(
                    {
                        "type": "room-update",
                        "room": self._room_state(room, recipient.member_id),
                    }
                )

    def _send_room(self, connection: WebSocketConnection, room: dict, message_type: str) -> None:
        state = self._room_state(room, connection.member_id)
        connection.send_json({"type": message_type, "room": state})

    def _room_state(self, room: dict, viewer_id: int | None = None) -> dict:
        members = []
        for member_id, data in sorted(room["members"].items(), key=lambda item: item[1]["joined"]):
            members.append(
                {
                    "id": member_id,
                    "name": data["name"],
                    "team": data["team"],
                    "slot": data["slot"],
                    "ready": data["ready"],
                    "host": member_id == room["host_id"],
                }
            )
        return {
            "code": room["code"],
            "hostId": room["host_id"],
            "selfId": viewer_id,
            "memberCount": len(members),
            "maxMembers": MAX_MEMBERS,
            "teamSize": TEAM_SIZE,
            "members": members,
        }

    def _member(self, connection: WebSocketConnection) -> tuple[dict | None, dict | None]:
        room = self.rooms.get(connection.code or "")
        if not room or connection.member_id is None:
            return None, None
        return room, room["members"].get(connection.member_id)

    def _next_team_slot(self, room: dict) -> tuple[str | None, int]:
        occupied = {"home": set(), "away": set()}
        for member in room["members"].values():
            occupied[member["team"]].add(member["slot"])
        home_count = len(occupied["home"])
        away_count = len(occupied["away"])
        if home_count < TEAM_SIZE and home_count <= away_count:
            team = "home"
        elif away_count < TEAM_SIZE:
            team = "away"
        else:
            return None, 0
        slot = next(index for index in range(TEAM_SIZE) if index not in occupied[team])
        return team, slot

    def _available_name(self, raw_name: object, room: dict | None = None) -> str:
        used = {member["name"] for member in room["members"].values()} if room else set()
        candidate = clean_character_name(raw_name)
        if candidate and candidate not in used:
            return candidate
        return next((name for name in CHARACTER_NAMES if name not in used), "游客")

    def _new_code(self) -> str:
        for _ in range(50):
            self.room_serial += 1
            code = "".join(secrets.choice(ROOM_ALPHABET) for _ in range(4))
            if code not in self.rooms:
                return code
        raise RuntimeError("Could not allocate a room code")


ROOMS = RoomManager()


class GameRequestHandler(socketserver.StreamRequestHandler):
    def handle(self) -> None:
        request_line = self.rfile.readline(8192)
        if not request_line:
            return
        try:
            method, target, _version = request_line.decode("iso-8859-1").strip().split(" ", 2)
        except ValueError:
            return

        headers: dict[str, str] = {}
        while True:
            line = self.rfile.readline(8192)
            if line in (b"\r\n", b"\n", b""):
                break
            key, _, value = line.decode("iso-8859-1").partition(":")
            headers[key.strip().lower()] = value.strip()

        path = unquote(urlsplit(target).path)
        if path == "/ws" and headers.get("upgrade", "").lower() == "websocket":
            self._handle_websocket(headers)
            return
        if method not in ("GET", "HEAD"):
            self._send_http(405, b"Method Not Allowed", "text/plain; charset=utf-8")
            return
        if path in ("/health", "/healthz"):
            self._send_http(200, b"ok", "text/plain; charset=utf-8")
            return
        self._serve_file(path, method == "HEAD")

    def _handle_websocket(self, headers: dict[str, str]) -> None:
        key = headers.get("sec-websocket-key")
        if not key:
            self._send_http(400, b"Missing WebSocket key", "text/plain; charset=utf-8")
            return
        accept = base64.b64encode(
            hashlib.sha1((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").encode("ascii")).digest()
        ).decode("ascii")
        response = (
            "HTTP/1.1 101 Switching Protocols\r\n"
            "Upgrade: websocket\r\n"
            "Connection: Upgrade\r\n"
            f"Sec-WebSocket-Accept: {accept}\r\n"
            "\r\n"
        )
        self.wfile.write(response.encode("ascii"))
        self.wfile.flush()
        self.connection.settimeout(45)

        client = WebSocketConnection(self.connection)
        fragmented_text = bytearray()
        fragmented_opcode: int | None = None
        try:
            while client.alive:
                try:
                    frame = client.receive_frame()
                except (socket.timeout, TimeoutError):
                    client.send_frame(0x9, b"ka")
                    continue
                if frame is None:
                    break
                fin, opcode, payload = frame
                if opcode == 0x8:
                    client.close(1000)
                    break
                if opcode == 0x9:
                    client.send_frame(0xA, payload)
                    continue
                if opcode == 0xA:
                    continue
                if opcode in (0x1, 0x2):
                    fragmented_opcode = opcode
                    fragmented_text = bytearray(payload)
                elif opcode == 0x0 and fragmented_opcode is not None:
                    fragmented_text.extend(payload)
                else:
                    continue

                if not fin:
                    continue
                complete = bytes(fragmented_text)
                complete_opcode = fragmented_opcode
                fragmented_text = bytearray()
                fragmented_opcode = None
                if complete_opcode != 0x1:
                    continue
                try:
                    message = json.loads(complete.decode("utf-8"))
                except (UnicodeDecodeError, json.JSONDecodeError):
                    client.send_json({"type": "error", "message": "消息格式无效。", "fatal": False})
                    continue
                self._handle_message(client, message)
        except OSError:
            pass
        finally:
            client.alive = False
            ROOMS.disconnect(client)

    def _handle_message(self, client: WebSocketConnection, message: dict) -> None:
        message_type = message.get("type")
        if message_type == "create":
            ROOMS.create_room(client, message.get("name"))
        elif message_type == "join":
            ROOMS.join_room(client, message.get("code", ""), message.get("name"))
        elif message_type == "profile":
            ROOMS.update_profile(client, message)
        elif message_type == "input":
            payload = message.get("input")
            if isinstance(payload, dict):
                ROOMS.forward_input(client, payload)
        elif message_type == "command":
            command = sanitize_command(message.get("command"))
            if command is not None:
                ROOMS.forward_command(client, command)
        elif message_type == "snapshot":
            payload = message.get("snapshot")
            if isinstance(payload, dict):
                ROOMS.broadcast_snapshot(client, payload)
        elif message_type == "leave":
            pass
        else:
            client.send_json({"type": "error", "message": "未知的联机操作。", "fatal": False})

    def _serve_file(self, path: str, head_only: bool) -> None:
        relative = path.lstrip("/") or "index.html"
        try:
            file_path = (ROOT / relative).resolve()
            file_path.relative_to(ROOT)
        except (ValueError, OSError):
            self._send_http(403, b"Forbidden", "text/plain; charset=utf-8")
            return
        if file_path.is_dir():
            file_path = file_path / "index.html"
        if not file_path.is_file():
            self._send_http(404, b"Not Found", "text/plain; charset=utf-8")
            return
        content_type = mimetypes.guess_type(file_path.name)[0] or "application/octet-stream"
        if content_type.startswith("text/") or content_type in (
            "application/javascript",
            "application/json",
        ):
            content_type += "; charset=utf-8"
        data = file_path.read_bytes()
        headers = [
            "HTTP/1.1 200 OK",
            f"Content-Type: {content_type}",
            f"Content-Length: {len(data)}",
            "Cache-Control: no-store",
            "X-Content-Type-Options: nosniff",
            "Connection: close",
            "",
            "",
        ]
        self.wfile.write("\r\n".join(headers).encode("ascii"))
        if not head_only:
            self.wfile.write(data)

    def _send_http(self, status: int, body: bytes, content_type: str) -> None:
        reason = {
            200: "OK",
            400: "Bad Request",
            403: "Forbidden",
            404: "Not Found",
            405: "Method Not Allowed",
        }.get(status, "Error")
        response = (
            f"HTTP/1.1 {status} {reason}\r\n"
            f"Content-Type: {content_type}\r\n"
            f"Content-Length: {len(body)}\r\n"
            "Cache-Control: no-store\r\n"
            "Connection: close\r\n\r\n"
        ).encode("ascii") + body
        self.wfile.write(response)


class FootballServer(socketserver.ThreadingTCPServer):
    allow_reuse_address = True
    daemon_threads = True


def local_addresses(port: int) -> list[str]:
    addresses: set[str] = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            address = info[4][0]
            if not address.startswith("127."):
                addresses.add(address)
    except socket.gaierror:
        pass
    try:
        probe = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        probe.connect(("8.8.8.8", 80))
        addresses.add(probe.getsockname()[0])
        probe.close()
    except OSError:
        pass
    return [f"http://{address}:{port}" for address in sorted(addresses)]


def main() -> None:
    parser = argparse.ArgumentParser(description="Run the Tuesday, Friday game server.")
    parser.add_argument("--port", type=int, default=int(os.environ.get("PORT", "8080")))
    parser.add_argument("--host", default="0.0.0.0")
    args = parser.parse_args()

    with FootballServer((args.host, args.port), GameRequestHandler) as server:
        print("Tuesday, Friday - 4v4 联机服务器")
        print(f"本机打开: http://127.0.0.1:{args.port}")
        for url in local_addresses(args.port):
            print(f"局域网打开: {url}")
        print("公网部署后将公开网址发给朋友即可跨网络联机。")
        print("按 Ctrl+C 停止服务器。")
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print("\n服务器已停止。")


if __name__ == "__main__":
    main()
