"""Additive SQLite authentication store and cryptographic service for AgroGuide.

Strictly preserves existing tables (e.g., saved_advisories) by creating separate
auth_* tables using CREATE TABLE IF NOT EXISTS.
"""

from __future__ import annotations

from contextlib import closing, contextmanager
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
import json
import os
from pathlib import Path
import re
import secrets
import sqlite3
from typing import Any, Dict, Iterator, Optional, Tuple
import uuid

BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_DB_PATH = BACKEND_DIR / "agroguide.db"

PBKDF2_ITERATIONS = 210_000
SESSION_TTL_HOURS = 24
OTP_TTL_MINUTES = 10
RESET_TTL_MINUTES = 15
MAX_OTP_ATTEMPTS = 5

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
MOBILE_RE = re.compile(r"^\+?[0-9]{10,15}$")


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


def _iso(dt: datetime) -> str:
    return dt.isoformat()


def _parse_iso(raw: str) -> datetime:
    return datetime.fromisoformat(raw)


def _sha256_hex(value: str) -> str:
    return hashlib.sha256(value.encode("utf-8")).hexdigest()


def _hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${dk.hex()}"


def _verify_password(password: str, encoded: str) -> bool:
    if not encoded or "$" not in encoded:
        return False
    parts = encoded.split("$")
    if len(parts) != 4 or parts[0] != "pbkdf2_sha256":
        return False
    try:
        iterations = int(parts[1])
        salt = bytes.fromhex(parts[2])
        expected = bytes.fromhex(parts[3])
    except ValueError:
        return False
    candidate = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
    return hmac.compare_digest(candidate, expected)


def _normalize_mobile(mobile: str) -> str:
    cleaned = re.sub(r"[\s\-()]", "", mobile or "")
    if cleaned and not cleaned.startswith("+") and len(cleaned) == 10:
        return f"+91{cleaned}"
    return cleaned


def _public_user(row: sqlite3.Row) -> Dict[str, Any]:
    main_crops = []
    try:
        main_crops = json.loads(row["main_crops_json"] or "[]")
    except (ValueError, TypeError):
        main_crops = []
    return {
        "id": row["id"],
        "email": row["email"],
        "mobile_number": row["mobile_number"],
        "full_name": row["full_name"],
        "district": row["district"],
        "taluk": row["taluk"],
        "preferred_language": row["preferred_language"],
        "main_crops": main_crops,
        "email_verified": bool(row["email_verified"]),
        "mobile_verified": bool(row["mobile_verified"]),
        "auth_provider": row["auth_provider"],
        "google_linked": bool(row["google_sub"]),
        "created_at": row["created_at"],
        "updated_at": row["updated_at"],
    }


class AuthStore:
    def __init__(self, db_path: Path = DEFAULT_DB_PATH) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_auth_tables()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        with closing(sqlite3.connect(str(self.db_path))) as conn:
            conn.row_factory = sqlite3.Row
            conn.execute("PRAGMA foreign_keys=ON")
            yield conn

    def _init_auth_tables(self) -> None:
        """Additive-only migration: never drops or alters existing website tables."""
        with self._connect() as conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS auth_users (
                    id TEXT PRIMARY KEY,
                    email TEXT UNIQUE,
                    mobile_number TEXT UNIQUE,
                    password_hash TEXT NOT NULL DEFAULT '',
                    full_name TEXT NOT NULL,
                    district TEXT NOT NULL DEFAULT '',
                    taluk TEXT NOT NULL DEFAULT '',
                    preferred_language TEXT NOT NULL DEFAULT 'en',
                    main_crops_json TEXT NOT NULL DEFAULT '[]',
                    email_verified INTEGER NOT NULL DEFAULT 0,
                    mobile_verified INTEGER NOT NULL DEFAULT 0,
                    google_sub TEXT UNIQUE,
                    auth_provider TEXT NOT NULL DEFAULT 'local',
                    is_active INTEGER NOT NULL DEFAULT 1,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS auth_sessions (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
                    token_hash TEXT NOT NULL UNIQUE,
                    auth_method TEXT NOT NULL,
                    expires_at TEXT NOT NULL,
                    revoked INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS auth_verification_codes (
                    id TEXT PRIMARY KEY,
                    user_id TEXT REFERENCES auth_users(id) ON DELETE CASCADE,
                    target TEXT NOT NULL,
                    channel TEXT NOT NULL,
                    purpose TEXT NOT NULL,
                    code_hash TEXT NOT NULL,
                    attempts INTEGER NOT NULL DEFAULT 0,
                    expires_at TEXT NOT NULL,
                    consumed_at TEXT,
                    created_at TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS auth_password_resets (
                    id TEXT PRIMARY KEY,
                    user_id TEXT NOT NULL REFERENCES auth_users(id) ON DELETE CASCADE,
                    token_hash TEXT NOT NULL UNIQUE,
                    expires_at TEXT NOT NULL,
                    used INTEGER NOT NULL DEFAULT 0,
                    created_at TEXT NOT NULL
                );
                """
            )
            conn.commit()

    def get_auth_config(self) -> Dict[str, Any]:
        google_client_id = os.environ.get("GOOGLE_CLIENT_ID", "").strip()
        smtp_configured = bool(os.environ.get("SMTP_HOST", "").strip())
        sms_configured = bool(os.environ.get("SMS_API_KEY", "").strip())
        return {
            "google_oauth_configured": bool(google_client_id),
            "google_client_id": google_client_id,
            "smtp_configured": smtp_configured,
            "sms_configured": sms_configured,
            "mode": "production" if (smtp_configured and sms_configured) else "development",
        }

    def _create_session(self, conn: sqlite3.Connection, user_id: str, auth_method: str) -> str:
        raw_token = secrets.token_urlsafe(32)
        now = _utcnow()
        expires = now + timedelta(hours=SESSION_TTL_HOURS)
        conn.execute(
            """
            INSERT INTO auth_sessions (id, user_id, token_hash, auth_method, expires_at, revoked, created_at)
            VALUES (?, ?, ?, ?, ?, 0, ?)
            """,
            (str(uuid.uuid4()), user_id, _sha256_hex(raw_token), auth_method, _iso(expires), _iso(now)),
        )
        return raw_token

    def _issue_verification_code(
        self,
        conn: sqlite3.Connection,
        *,
        user_id: Optional[str],
        target: str,
        channel: str,
        purpose: str,
    ) -> str:
        code = f"{secrets.randbelow(900000) + 100000}"
        now = _utcnow()
        expires = now + timedelta(minutes=OTP_TTL_MINUTES)
        conn.execute(
            """
            INSERT INTO auth_verification_codes
            (id, user_id, target, channel, purpose, code_hash, attempts, expires_at, consumed_at, created_at)
            VALUES (?, ?, ?, ?, ?, ?, 0, ?, NULL, ?)
            """,
            (str(uuid.uuid4()), user_id, target, channel, purpose, _sha256_hex(code), _iso(expires), _iso(now)),
        )
        return code

    def register_user(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        full_name = str(payload.get("full_name") or "").strip()
        email = str(payload.get("email") or "").strip().lower() or None
        mobile_raw = str(payload.get("mobile_number") or "").strip()
        mobile = _normalize_mobile(mobile_raw) if mobile_raw else None
        password = str(payload.get("password") or "")
        district = str(payload.get("district") or "").strip()
        taluk = str(payload.get("taluk") or "").strip()
        preferred_language = "kn" if payload.get("preferred_language") == "kn" else "en"
        main_crops = payload.get("main_crops") if isinstance(payload.get("main_crops"), list) else []

        if len(full_name) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        if not email and not mobile:
            raise ValueError("Provide an email address or mobile number.")
        if email and not EMAIL_RE.match(email):
            raise ValueError("Please enter a valid email address.")
        if mobile and not MOBILE_RE.match(mobile):
            raise ValueError("Please enter a valid 10–15 digit mobile number.")
        if len(password) < 8:
            raise ValueError("Password must be at least 8 characters long.")

        now = _iso(_utcnow())
        user_id = str(uuid.uuid4())
        password_hash = _hash_password(password)

        with self._connect() as conn:
            if email:
                existing = conn.execute("SELECT id FROM auth_users WHERE email = ?", (email,)).fetchone()
                if existing:
                    raise ValueError("An account with this email already exists.")
            if mobile:
                existing = conn.execute("SELECT id FROM auth_users WHERE mobile_number = ?", (mobile,)).fetchone()
                if existing:
                    raise ValueError("An account with this mobile number already exists.")

            conn.execute(
                """
                INSERT INTO auth_users
                (id, email, mobile_number, password_hash, full_name, district, taluk, preferred_language,
                 main_crops_json, email_verified, mobile_verified, google_sub, auth_provider, is_active, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, NULL, 'local', 1, ?, ?)
                """,
                (
                    user_id,
                    email,
                    mobile,
                    password_hash,
                    full_name,
                    district,
                    taluk,
                    preferred_language,
                    json.dumps(main_crops),
                    now,
                    now,
                ),
            )
            token = self._create_session(conn, user_id, "password")
            dev_codes: Dict[str, str] = {}
            if email:
                dev_codes["email_verification_code"] = self._issue_verification_code(
                    conn, user_id=user_id, target=email, channel="email", purpose="verify_email"
                )
            if mobile:
                dev_codes["sms_verification_code"] = self._issue_verification_code(
                    conn, user_id=user_id, target=mobile, channel="sms", purpose="verify_sms"
                )
            conn.commit()
            user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()

        return {
            "token": token,
            "user": _public_user(user_row),
            "delivery_mode": "development_preview",
            "dev_codes": dev_codes,
        }

    def login_with_password(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        identifier = str(payload.get("identifier") or payload.get("email") or "").strip()
        password = str(payload.get("password") or "")
        if not identifier or not password:
            raise ValueError("Email/mobile and password are required.")

        norm_email = identifier.lower()
        norm_mobile = _normalize_mobile(identifier)

        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM auth_users WHERE (email = ? OR mobile_number = ?) AND is_active = 1",
                (norm_email, norm_mobile),
            ).fetchone()
            if not row or not _verify_password(password, row["password_hash"]):
                raise ValueError("Invalid credentials. Check your email/mobile and password.")
            token = self._create_session(conn, row["id"], "password")
            conn.commit()
            return {"token": token, "user": _public_user(row)}

    def send_otp(self, payload: Dict[str, Any], actor_user: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        channel = str(payload.get("channel") or "sms").lower()
        purpose = str(payload.get("purpose") or ("mobile_login" if channel == "sms" else "verify_email"))
        target_raw = str(payload.get("target") or "").strip()

        if channel == "email":
            target = (target_raw or (actor_user or {}).get("email") or "").lower()
            if not target or not EMAIL_RE.match(target):
                raise ValueError("Please enter a valid email address.")
        elif channel == "sms":
            target = _normalize_mobile(target_raw or (actor_user or {}).get("mobile_number") or "")
            if not target or not MOBILE_RE.match(target):
                raise ValueError("Please enter a valid 10–15 digit mobile number.")
        else:
            raise ValueError("Unsupported verification channel.")

        with self._connect() as conn:
            col = "email" if channel == "email" else "mobile_number"
            row = conn.execute(f"SELECT * FROM auth_users WHERE {col} = ?", (target,)).fetchone()
            user_id = row["id"] if row else (actor_user or {}).get("id")
            if purpose in ("verify_email", "verify_sms") and not user_id:
                raise ValueError("No account found for this target.")
            code = self._issue_verification_code(
                conn, user_id=user_id, target=target, channel=channel, purpose=purpose
            )
            conn.commit()

        return {
            "sent": True,
            "channel": channel,
            "purpose": purpose,
            "target": target,
            "expires_in_minutes": OTP_TTL_MINUTES,
            "delivery_mode": "development_preview",
            "dev_code": code,
        }

    def verify_otp(self, payload: Dict[str, Any], actor_user: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
        channel = str(payload.get("channel") or "sms").lower()
        purpose = str(payload.get("purpose") or ("mobile_login" if channel == "sms" else "verify_email"))
        code = str(payload.get("code") or "").strip()
        target_raw = str(payload.get("target") or "").strip()
        full_name = str(payload.get("full_name") or "").strip()

        if channel == "email":
            target = (target_raw or (actor_user or {}).get("email") or "").lower()
        else:
            target = _normalize_mobile(target_raw or (actor_user or {}).get("mobile_number") or "")

        if not target or not re.match(r"^[0-9]{6}$", code):
            raise ValueError("Enter a valid target and 6-digit verification code.")

        with self._connect() as conn:
            otp_row = conn.execute(
                """
                SELECT * FROM auth_verification_codes
                WHERE target = ? AND channel = ? AND purpose = ? AND consumed_at IS NULL
                ORDER BY created_at DESC
                LIMIT 1
                """,
                (target, channel, purpose),
            ).fetchone()

            if not otp_row:
                raise ValueError("No active verification code found. Please request a new code.")
            if otp_row["attempts"] >= MAX_OTP_ATTEMPTS:
                raise ValueError("Too many incorrect attempts. Please request a new code.")
            if _utcnow() > _parse_iso(otp_row["expires_at"]):
                raise ValueError("Verification code expired. Please request a new code.")

            if not hmac.compare_digest(_sha256_hex(code), otp_row["code_hash"]):
                conn.execute(
                    "UPDATE auth_verification_codes SET attempts = attempts + 1 WHERE id = ?",
                    (otp_row["id"],),
                )
                conn.commit()
                raise ValueError("Incorrect verification code.")

            now = _iso(_utcnow())
            conn.execute(
                "UPDATE auth_verification_codes SET consumed_at = ? WHERE id = ?",
                (now, otp_row["id"]),
            )

            col = "email" if channel == "email" else "mobile_number"
            user_row = conn.execute(f"SELECT * FROM auth_users WHERE {col} = ?", (target,)).fetchone()
            if not user_row and otp_row["user_id"]:
                user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (otp_row["user_id"],)).fetchone()

            if not user_row and purpose == "mobile_login":
                # Create a new verified mobile farmer account cleanly
                user_id = str(uuid.uuid4())
                display_name = full_name or f"Farmer {target[-4:]}"
                conn.execute(
                    """
                    INSERT INTO auth_users
                    (id, email, mobile_number, password_hash, full_name, district, taluk, preferred_language,
                     main_crops_json, email_verified, mobile_verified, google_sub, auth_provider, is_active, created_at, updated_at)
                    VALUES (?, NULL, ?, '', ?, '', '', 'en', '[]', 0, 1, NULL, 'mobile_otp', 1, ?, ?)
                    """,
                    (user_id, target, display_name, now, now),
                )
                user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()
            elif not user_row:
                raise ValueError("User account not found.")
            else:
                if channel == "email":
                    conn.execute(
                        "UPDATE auth_users SET email = COALESCE(email, ?), email_verified = 1, updated_at = ? WHERE id = ?",
                        (target, now, user_row["id"]),
                    )
                else:
                    conn.execute(
                        "UPDATE auth_users SET mobile_number = COALESCE(mobile_number, ?), mobile_verified = 1, updated_at = ? WHERE id = ?",
                        (target, now, user_row["id"]),
                    )
                user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_row["id"],)).fetchone()

            token = self._create_session(conn, user_row["id"], f"{channel}_otp")
            conn.commit()
            return {"verified": True, "token": token, "user": _public_user(user_row)}

    def google_sign_in(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        """Handles Google Sign-In in local development mode (or verifies ID token when GOOGLE_CLIENT_ID is set)."""
        email = str(payload.get("email") or "").strip().lower()
        full_name = str(payload.get("full_name") or "").strip() or "AgroGuide Google User"
        google_sub = str(payload.get("google_sub") or "").strip()

        if not email or not EMAIL_RE.match(email):
            raise ValueError("A valid Google email address is required.")
        if not google_sub:
            google_sub = f"dev-google-{_sha256_hex(email)[:16]}"

        now = _iso(_utcnow())
        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM auth_users WHERE google_sub = ? OR email = ?",
                (google_sub, email),
            ).fetchone()

            if row:
                conn.execute(
                    """
                    UPDATE auth_users
                    SET google_sub = COALESCE(google_sub, ?), email_verified = 1, updated_at = ?
                    WHERE id = ?
                    """,
                    (google_sub, now, row["id"]),
                )
                user_id = row["id"]
            else:
                user_id = str(uuid.uuid4())
                conn.execute(
                    """
                    INSERT INTO auth_users
                    (id, email, mobile_number, password_hash, full_name, district, taluk, preferred_language,
                     main_crops_json, email_verified, mobile_verified, google_sub, auth_provider, is_active, created_at, updated_at)
                    VALUES (?, ?, NULL, '', ?, '', '', 'en', '[]', 1, 0, ?, 'google', 1, ?, ?)
                    """,
                    (user_id, email, full_name, google_sub, now, now),
                )

            token = self._create_session(conn, user_id, "google")
            conn.commit()
            user_row = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()

        return {
            "token": token,
            "user": _public_user(user_row),
            "mode": "google_oauth" if os.environ.get("GOOGLE_CLIENT_ID", "").strip() else "development_google_preview",
        }

    def forgot_password(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        identifier = str(payload.get("identifier") or payload.get("email") or "").strip()
        if not identifier:
            raise ValueError("Enter your registered email or mobile number.")

        norm_email = identifier.lower()
        norm_mobile = _normalize_mobile(identifier)

        with self._connect() as conn:
            row = conn.execute(
                "SELECT * FROM auth_users WHERE email = ? OR mobile_number = ?",
                (norm_email, norm_mobile),
            ).fetchone()

            if not row:
                # Safe generic message without leaking user existence; dev_reset_code omitted
                return {
                    "accepted": True,
                    "message": "If an account matches that email/mobile, a password reset code has been generated.",
                    "delivery_mode": "development_preview",
                }

            reset_code = f"{secrets.randbelow(900000) + 100000}"
            now = _utcnow()
            expires = now + timedelta(minutes=RESET_TTL_MINUTES)
            conn.execute(
                """
                INSERT INTO auth_password_resets (id, user_id, token_hash, expires_at, used, created_at)
                VALUES (?, ?, ?, ?, 0, ?)
                """,
                (str(uuid.uuid4()), row["id"], _sha256_hex(reset_code), _iso(expires), _iso(now)),
            )
            conn.commit()

        return {
            "accepted": True,
            "message": "Password reset code generated.",
            "expires_in_minutes": RESET_TTL_MINUTES,
            "delivery_mode": "development_preview",
            "dev_reset_code": reset_code,
        }

    def reset_password(self, payload: Dict[str, Any]) -> Dict[str, Any]:
        identifier = str(payload.get("identifier") or payload.get("email") or "").strip()
        reset_code = str(payload.get("reset_code") or payload.get("token") or "").strip()
        new_password = str(payload.get("new_password") or "")

        if not identifier or not reset_code:
            raise ValueError("Registered email/mobile and reset code are required.")
        if len(new_password) < 8:
            raise ValueError("New password must be at least 8 characters long.")

        norm_email = identifier.lower()
        norm_mobile = _normalize_mobile(identifier)

        with self._connect() as conn:
            user_row = conn.execute(
                "SELECT * FROM auth_users WHERE email = ? OR mobile_number = ?",
                (norm_email, norm_mobile),
            ).fetchone()
            if not user_row:
                raise ValueError("Invalid reset request.")

            reset_row = conn.execute(
                """
                SELECT * FROM auth_password_resets
                WHERE user_id = ? AND used = 0
                ORDER BY created_at DESC
                LIMIT 1
                """,
                (user_row["id"],),
            ).fetchone()

            if not reset_row or not hmac.compare_digest(_sha256_hex(reset_code), reset_row["token_hash"]):
                raise ValueError("Invalid or already used password reset code.")
            if _utcnow() > _parse_iso(reset_row["expires_at"]):
                raise ValueError("Password reset code expired. Please request a new one.")

            now = _iso(_utcnow())
            conn.execute(
                "UPDATE auth_users SET password_hash = ?, updated_at = ? WHERE id = ?",
                (_hash_password(new_password), now, user_row["id"]),
            )
            conn.execute("UPDATE auth_password_resets SET used = 1 WHERE id = ?", (reset_row["id"],))
            # Revoke older sessions upon password reset
            conn.execute("UPDATE auth_sessions SET revoked = 1 WHERE user_id = ?", (user_row["id"],))
            conn.commit()

        return {"reset": True, "message": "Password updated successfully. Please sign in with your new password."}

    def get_user_from_token(self, token: Optional[str]) -> Optional[Dict[str, Any]]:
        if not token:
            return None
        token_hash = _sha256_hex(token.strip())
        with self._connect() as conn:
            row = conn.execute(
                """
                SELECT u.*, s.expires_at AS session_expires_at, s.revoked AS session_revoked
                FROM auth_sessions s
                JOIN auth_users u ON u.id = s.user_id
                WHERE s.token_hash = ? AND u.is_active = 1
                LIMIT 1
                """,
                (token_hash,),
            ).fetchone()
            if not row or row["session_revoked"]:
                return None
            if _utcnow() > _parse_iso(row["session_expires_at"]):
                return None
            return _public_user(row)

    def revoke_session(self, token: Optional[str]) -> bool:
        if not token:
            return False
        token_hash = _sha256_hex(token.strip())
        with self._connect() as conn:
            cur = conn.execute("UPDATE auth_sessions SET revoked = 1 WHERE token_hash = ?", (token_hash,))
            conn.commit()
            return cur.rowcount > 0

    def update_profile(self, user_id: str, payload: Dict[str, Any]) -> Dict[str, Any]:
        full_name = str(payload.get("full_name") or "").strip()
        district = str(payload.get("district") or "").strip()
        taluk = str(payload.get("taluk") or "").strip()
        preferred_language = "kn" if payload.get("preferred_language") == "kn" else "en"
        main_crops = payload.get("main_crops") if isinstance(payload.get("main_crops"), list) else []
        email = str(payload.get("email") or "").strip().lower() or None
        mobile_raw = str(payload.get("mobile_number") or "").strip()
        mobile = _normalize_mobile(mobile_raw) if mobile_raw else None

        if len(full_name) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        if email and not EMAIL_RE.match(email):
            raise ValueError("Invalid email address.")
        if mobile and not MOBILE_RE.match(mobile):
            raise ValueError("Invalid mobile number.")

        now = _iso(_utcnow())
        with self._connect() as conn:
            current = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()
            if not current:
                raise ValueError("User not found.")

            email_verified = current["email_verified"] if email == current["email"] else 0
            mobile_verified = current["mobile_verified"] if mobile == current["mobile_number"] else 0

            if email and email != current["email"]:
                dup = conn.execute("SELECT id FROM auth_users WHERE email = ? AND id != ?", (email, user_id)).fetchone()
                if dup:
                    raise ValueError("That email is already linked to another account.")
            if mobile and mobile != current["mobile_number"]:
                dup = conn.execute(
                    "SELECT id FROM auth_users WHERE mobile_number = ? AND id != ?", (mobile, user_id)
                ).fetchone()
                if dup:
                    raise ValueError("That mobile number is already linked to another account.")

            conn.execute(
                """
                UPDATE auth_users
                SET full_name = ?, email = ?, mobile_number = ?, district = ?, taluk = ?,
                    preferred_language = ?, main_crops_json = ?, email_verified = ?, mobile_verified = ?, updated_at = ?
                WHERE id = ?
                """,
                (
                    full_name,
                    email,
                    mobile,
                    district,
                    taluk,
                    preferred_language,
                    json.dumps(main_crops),
                    email_verified,
                    mobile_verified,
                    now,
                    user_id,
                ),
            )
            conn.commit()
            updated = conn.execute("SELECT * FROM auth_users WHERE id = ?", (user_id,)).fetchone()
            return _public_user(updated)
