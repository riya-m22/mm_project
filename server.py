#!/usr/bin/env python3
"""Zero-dependency HTTP + JSON server for Mom Makhana Crunch Choice.

Serves:
  - Participant game link:       /  (index.html — game only, no insights UI)
  - Researcher dashboard link:   /insights.html
  - Telemetry API endpoints:     /api/sessions, /api/config
"""

from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import hashlib
import json
import os
import pathlib
import sys
import threading

ROOT_DIR = pathlib.Path(__file__).resolve().parent
DATA_DIR = ROOT_DIR / "data"
SESSIONS_FILE = DATA_DIR / "sessions.json"
CONFIG_FILE = DATA_DIR / "config.json"
LOCK = threading.Lock()


def ensure_storage():
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not SESSIONS_FILE.exists():
        SESSIONS_FILE.write_text("[]", encoding="utf-8")
    if not CONFIG_FILE.exists():
        CONFIG_FILE.write_text(json.dumps({"abMode": "auto"}), encoding="utf-8")


def read_sessions():
    ensure_storage()
    with LOCK:
        try:
            data = json.loads(SESSIONS_FILE.read_text(encoding="utf-8"))
            return data if isinstance(data, list) else []
        except Exception:
            return []


def upsert_session(session_obj):
    ensure_storage()
    sid = session_obj.get("sessionId")
    if not sid:
        return False
    with LOCK:
        try:
            sessions = json.loads(SESSIONS_FILE.read_text(encoding="utf-8"))
            if not isinstance(sessions, list):
                sessions = []
        except Exception:
            sessions = []

        idx = next((i for i, s in enumerate(sessions) if s.get("sessionId") == sid), -1)
        if idx >= 0:
            sessions[idx] = session_obj
        else:
            sessions.append(session_obj)

        SESSIONS_FILE.write_text(json.dumps(sessions[-1000:], indent=2), encoding="utf-8")
    return True


def clear_sessions():
    ensure_storage()
    with LOCK:
        SESSIONS_FILE.write_text("[]", encoding="utf-8")


def read_config():
    ensure_storage()
    with LOCK:
        try:
            cfg = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            return cfg if isinstance(cfg, dict) else {"abMode": "auto"}
        except Exception:
            return {"abMode": "auto"}


def write_config(cfg):
    ensure_storage()
    mode = cfg.get("abMode", "auto")
    if mode not in ("auto", "A", "B"):
        mode = "auto"
    clean = {"abMode": mode}
    with LOCK:
        CONFIG_FILE.write_text(json.dumps(clean), encoding="utf-8")
    return clean


class CampaignHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT_DIR), **kwargs)

    def _send_json(self, payload, status=200):
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self):
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 2_000_000:
            return None
        raw = self.rfile.read(length)
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            return None

    def do_GET(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/sessions":
            self._send_json({"sessions": read_sessions()})
            return
        if path == "/api/config":
            self._send_json(read_config())
            return
        # Prevent direct browsing of raw data directory via static handler
        if path.startswith("/data/") or path == "/data":
            self.send_error(403, "Forbidden")
            return
        super().do_GET()

    def do_POST(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/sessions":
            body = self._read_json_body()
            if not isinstance(body, dict) or not body.get("sessionId"):
                self._send_json({"error": "Invalid session payload"}, status=400)
                return
            client_ip = self.headers.get("X-Forwarded-For", "").split(",")[0].strip() or self.client_address[0]
            digest = hashlib.sha256(f"makhana-pgp42-anon:{client_ip}".encode("utf-8")).hexdigest()[:12]
            body["ipHash"] = f"ip_{digest}"
            ok = upsert_session(body)
            self._send_json({"ok": ok, "ipHash": body["ipHash"]})
            return
        if path == "/api/config":
            body = self._read_json_body()
            if not isinstance(body, dict):
                self._send_json({"error": "Invalid config payload"}, status=400)
                return
            clean = write_config(body)
            self._send_json(clean)
            return
        self.send_error(404, "Not found")

    def do_DELETE(self):
        path = self.path.split("?", 1)[0]
        if path == "/api/sessions":
            clear_sessions()
            self._send_json({"ok": True})
            return
        self.send_error(404, "Not found")


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
    ensure_storage()
    server = ThreadingHTTPServer(("0.0.0.0", port), CampaignHandler)
    print(f"Mom Makhana server running:")
    print(f"  Participant link:  http://localhost:{port}/")
    print(f"  Researcher link:   http://localhost:{port}/insights.html")
    sys.stdout.flush()
    server.serve_forever()
