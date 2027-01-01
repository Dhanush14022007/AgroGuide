"""AgroGuide HTTP Server serving the advisory REST API and frontend web app."""

from __future__ import annotations

from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import sys
from typing import Any, Dict
from urllib.parse import unquote, urlparse

BACKEND_DIR = Path(__file__).resolve().parent
ROOT_DIR = BACKEND_DIR.parent
FRONTEND_DIR = ROOT_DIR / "frontend"

if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.advisory_engine import generate_advisory  # noqa: E402
from app.agronomy_data import (  # noqa: E402
    AWARENESS_ARTICLES,
    CROPS,
    DATA_DISCLAIMER,
    GROWTH_STAGES,
    SAMPLE_SOIL_REPORTS,
    SOIL_TYPES,
)
from app.auth_routes import handle_auth_get, handle_auth_write  # noqa: E402
from app.auth_store import AuthStore  # noqa: E402
from app.karnataka_ipm import load_karnataka_ipm_dataset  # noqa: E402
from app.storage import AdvisoryStore  # noqa: E402

mimetypes.add_type("application/javascript", ".js")
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("image/svg+xml", ".svg")

store = AdvisoryStore()
auth_store = AuthStore()


class AgroGuideHandler(BaseHTTPRequestHandler):
    server_version = "AgroGuide/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        sys.stdout.write(f"[{self.log_date_time_string()}] {format % args}\n")

    def _send_json(self, status: int, data: Dict[str, Any]) -> None:
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> Dict[str, Any]:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > 1_000_000:
            raise ValueError("Invalid request body size.")
        raw = self.rfile.read(length)
        data = json.loads(raw.decode("utf-8"))
        if not isinstance(data, dict):
            raise ValueError("JSON payload must be an object.")
        return data

    def _serve_static(self, rel_path: str) -> None:
        cleaned = unquote(rel_path.lstrip("/"))
        if not cleaned or cleaned == "/":
            cleaned = "index.html"
        target = (FRONTEND_DIR / cleaned).resolve()
        if not str(target).startswith(str(FRONTEND_DIR.resolve())):
            self._send_json(HTTPStatus.FORBIDDEN, {"error": "Forbidden path"})
            return
        if not target.exists() or target.is_dir():
            target = FRONTEND_DIR / "index.html"
        if not target.exists():
            self._send_json(HTTPStatus.NOT_FOUND, {"error": "Frontend build not found"})
            return

        content_type, _ = mimetypes.guess_type(str(target))
        if target.suffix == ".js":
            content_type = "application/javascript; charset=utf-8"
        elif target.suffix == ".css":
            content_type = "text/css; charset=utf-8"
        elif target.suffix == ".html":
            content_type = "text/html; charset=utf-8"
        elif not content_type:
            content_type = "application/octet-stream"

        data = target.read_bytes()
        self.send_response(HTTPStatus.OK)
        self.send_header("Content-Type", content_type)
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self) -> None:
        self.send_response(HTTPStatus.NO_CONTENT)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
        self.end_headers()

    def do_GET(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if handle_auth_get(self, path, auth_store, store):
            return

        if path == "/api/health":
            self._send_json(HTTPStatus.OK, {"status": "ok", "service": "AgroGuide"})
            return

        if path == "/api/catalog":
            self._send_json(
                HTTPStatus.OK,
                {
                    "crops": list(CROPS.values()),
                    "growth_stages": GROWTH_STAGES,
                    "soil_types": SOIL_TYPES,
                    "sample_soil_reports": SAMPLE_SOIL_REPORTS,
                    "awareness_articles": AWARENESS_ARTICLES,
                    "disclaimer": DATA_DISCLAIMER,
                },
            )
            return

        if path == "/api/karnataka-ipm":
            self._send_json(HTTPStatus.OK, load_karnataka_ipm_dataset())
            return

        if path == "/api/advisories":
            self._send_json(HTTPStatus.OK, {"items": store.list_advisories()})
            return

        if path.startswith("/api/advisories/"):
            report_id = path.split("/api/advisories/", 1)[1].strip("/")
            item = store.get_advisory(report_id)
            if not item:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Advisory report not found"})
                return
            self._send_json(HTTPStatus.OK, item)
            return

        self._serve_static(path)

    def do_POST(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path

        if handle_auth_write(self, path, auth_store):
            return

        if path == "/api/advisory/generate":
            try:
                payload = self._read_json_body()
                advisory = generate_advisory(payload)
                if payload.get("save_to_history", True):
                    store.save_advisory(advisory)
                self._send_json(HTTPStatus.OK, advisory)
            except (ValueError, json.JSONDecodeError) as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return

        if path == "/api/advisories":
            try:
                payload = self._read_json_body()
                if "report_id" not in payload:
                    raise ValueError("Missing report_id")
                saved = store.save_advisory(payload)
                self._send_json(HTTPStatus.CREATED, saved)
            except (ValueError, json.JSONDecodeError) as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"error": str(exc)})
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})

    def do_PUT(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if handle_auth_write(self, path, auth_store):
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})

    def do_DELETE(self) -> None:
        parsed = urlparse(self.path)
        path = parsed.path
        if path.startswith("/api/advisories/"):
            report_id = path.split("/api/advisories/", 1)[1].strip("/")
            deleted = store.delete_advisory(report_id)
            if not deleted:
                self._send_json(HTTPStatus.NOT_FOUND, {"error": "Advisory report not found"})
                return
            self._send_json(HTTPStatus.OK, {"deleted": True, "id": report_id})
            return
        self._send_json(HTTPStatus.NOT_FOUND, {"error": "Endpoint not found"})


def run_server(host: str = "127.0.0.1", port: int = 8000) -> None:
    server = ThreadingHTTPServer((host, port), AgroGuideHandler)
    print(f"AgroGuide server running at http://{host}:{port}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nShutting down AgroGuide server...")
    finally:
        server.server_close()


if __name__ == "__main__":
    host = os.environ.get("AGROGUIDE_HOST", "127.0.0.1")
    port = int(os.environ.get("AGROGUIDE_PORT", "8000"))
    run_server(host=host, port=port)
