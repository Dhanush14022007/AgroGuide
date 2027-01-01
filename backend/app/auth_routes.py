"""Modular HTTP route handler for AgroGuide authentication endpoints."""

from __future__ import annotations

from http import HTTPStatus
from http.cookies import SimpleCookie
import json
from typing import Any, Dict, Optional

from app.auth_store import AuthStore
from app.storage import AdvisoryStore


def extract_session_token(headers: Any) -> Optional[str]:
    auth_header = str(headers.get("Authorization") or "")
    if auth_header.lower().startswith("bearer "):
        token = auth_header[7:].strip()
        if token:
            return token
    cookie_header = headers.get("Cookie")
    if cookie_header:
        cookie = SimpleCookie()
        cookie.load(cookie_header)
        if "agroguide_session" in cookie:
            val = cookie["agroguide_session"].value.strip()
            if val:
                return val
    return None


def _send_json_with_cookie(
    handler: Any,
    status: int,
    data: Dict[str, Any],
    *,
    set_token: Optional[str] = None,
    clear_cookie: bool = False,
) -> None:
    body = json.dumps(data, ensure_ascii=False).encode("utf-8")
    handler.send_response(status)
    handler.send_header("Content-Type", "application/json; charset=utf-8")
    handler.send_header("Content-Length", str(len(body)))
    handler.send_header("Access-Control-Allow-Origin", "*")
    handler.send_header("Access-Control-Allow-Methods", "GET, POST, PUT, DELETE, OPTIONS")
    handler.send_header("Access-Control-Allow-Headers", "Content-Type, Authorization")
    if set_token:
        handler.send_header(
            "Set-Cookie",
            f"agroguide_session={set_token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400",
        )
    elif clear_cookie:
        handler.send_header(
            "Set-Cookie",
            "agroguide_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0",
        )
    handler.end_headers()
    handler.wfile.write(body)


def handle_auth_get(handler: Any, path: str, auth_store: AuthStore, advisory_store: AdvisoryStore) -> bool:
    if not path.startswith("/api/auth/"):
        return False

    if path == "/api/auth/config":
        _send_json_with_cookie(handler, HTTPStatus.OK, auth_store.get_auth_config())
        return True

    token = extract_session_token(handler.headers)
    user = auth_store.get_user_from_token(token)

    if path == "/api/auth/me":
        if not user:
            _send_json_with_cookie(handler, HTTPStatus.UNAUTHORIZED, {"error": "Authentication required."})
            return True
        _send_json_with_cookie(handler, HTTPStatus.OK, {"user": user})
        return True

    if path == "/api/auth/dashboard":
        if not user:
            _send_json_with_cookie(handler, HTTPStatus.UNAUTHORIZED, {"error": "Authentication required."})
            return True
        recent = advisory_store.list_advisories(limit=10)
        _send_json_with_cookie(
            handler,
            HTTPStatus.OK,
            {
                "user": user,
                "saved_advisories_count": len(recent),
                "recent_advisories": recent,
            },
        )
        return True

    _send_json_with_cookie(handler, HTTPStatus.NOT_FOUND, {"error": "Auth endpoint not found"})
    return True


def handle_auth_write(handler: Any, path: str, auth_store: AuthStore) -> bool:
    if not path.startswith("/api/auth/"):
        return False

    token = extract_session_token(handler.headers)
    actor_user = auth_store.get_user_from_token(token)

    if path == "/api/auth/logout":
        auth_store.revoke_session(token)
        _send_json_with_cookie(handler, HTTPStatus.OK, {"logged_out": True}, clear_cookie=True)
        return True

    try:
        payload = handler._read_json_body()
    except (ValueError, json.JSONDecodeError) as exc:
        _send_json_with_cookie(handler, HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        return True

    try:
        if path == "/api/auth/register":
            res = auth_store.register_user(payload)
            _send_json_with_cookie(handler, HTTPStatus.CREATED, res, set_token=res["token"])
            return True

        if path == "/api/auth/login":
            res = auth_store.login_with_password(payload)
            _send_json_with_cookie(handler, HTTPStatus.OK, res, set_token=res["token"])
            return True

        if path == "/api/auth/send-otp":
            res = auth_store.send_otp(payload, actor_user=actor_user)
            _send_json_with_cookie(handler, HTTPStatus.OK, res)
            return True

        if path == "/api/auth/verify-otp":
            res = auth_store.verify_otp(payload, actor_user=actor_user)
            _send_json_with_cookie(handler, HTTPStatus.OK, res, set_token=res["token"])
            return True

        if path == "/api/auth/google":
            res = auth_store.google_sign_in(payload)
            _send_json_with_cookie(handler, HTTPStatus.OK, res, set_token=res["token"])
            return True

        if path == "/api/auth/forgot-password":
            res = auth_store.forgot_password(payload)
            _send_json_with_cookie(handler, HTTPStatus.OK, res)
            return True

        if path == "/api/auth/reset-password":
            res = auth_store.reset_password(payload)
            _send_json_with_cookie(handler, HTTPStatus.OK, res, clear_cookie=True)
            return True

        if path == "/api/auth/profile":
            if not actor_user:
                _send_json_with_cookie(handler, HTTPStatus.UNAUTHORIZED, {"error": "Authentication required."})
                return True
            updated = auth_store.update_profile(actor_user["id"], payload)
            _send_json_with_cookie(handler, HTTPStatus.OK, {"user": updated})
            return True

        _send_json_with_cookie(handler, HTTPStatus.NOT_FOUND, {"error": "Auth endpoint not found"})
        return True
    except ValueError as exc:
        _send_json_with_cookie(handler, HTTPStatus.BAD_REQUEST, {"error": str(exc)})
        return True
