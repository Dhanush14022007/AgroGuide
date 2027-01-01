"""Automated tests for AgroGuide multi-method authentication system & protected routes."""

from __future__ import annotations

from contextlib import closing
from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sqlite3
import sys
import tempfile
import threading
import unittest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.auth_store import AuthStore  # noqa: E402
from app.storage import AdvisoryStore  # noqa: E402
import server as server_module  # noqa: E402


class TestAuthStoreAndRoutes(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp_dir = tempfile.TemporaryDirectory()
        self.db_path = Path(self.tmp_dir.name) / "auth_test.db"
        self.advisory_store = AdvisoryStore(self.db_path)
        self.auth_store = AuthStore(self.db_path)

    def tearDown(self) -> None:
        self.tmp_dir.cleanup()

    def test_existing_advisory_table_preserved_alongside_auth_tables(self) -> None:
        with closing(sqlite3.connect(str(self.db_path))) as conn:
            tables = {
                row[0]
                for row in conn.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
            }
        self.assertIn("saved_advisories", tables)
        self.assertIn("auth_users", tables)
        self.assertIn("auth_sessions", tables)
        self.assertIn("auth_verification_codes", tables)
        self.assertIn("auth_password_resets", tables)

    def test_register_email_sms_verify_login_reset_and_logout(self) -> None:
        reg = self.auth_store.register_user({
            "full_name": "Ramesh Gowda",
            "email": "ramesh@farm.test",
            "mobile_number": "9876543210",
            "password": "StrongPassword123",
            "district": "Shivamogga",
            "taluk": "Sagara",
            "main_crops": ["Arecanut", "Paddy / Rice"],
        })
        token = reg["token"]
        self.assertFalse(reg["user"]["email_verified"])
        self.assertFalse(reg["user"]["mobile_verified"])

        # Verify Email OTP
        email_code = reg["dev_codes"]["email_verification_code"]
        ver_email = self.auth_store.verify_otp(
            {"channel": "email", "purpose": "verify_email", "target": "ramesh@farm.test", "code": email_code},
            actor_user=reg["user"],
        )
        self.assertTrue(ver_email["user"]["email_verified"])

        # Verify SMS OTP
        sms_code = reg["dev_codes"]["sms_verification_code"]
        ver_sms = self.auth_store.verify_otp(
            {"channel": "sms", "purpose": "verify_sms", "target": "+919876543210", "code": sms_code},
            actor_user=reg["user"],
        )
        self.assertTrue(ver_sms["user"]["mobile_verified"])

        # Forgot Password & Reset Password
        forgot = self.auth_store.forgot_password({"identifier": "ramesh@farm.test"})
        self.assertIn("dev_reset_code", forgot)
        self.auth_store.reset_password({
            "identifier": "ramesh@farm.test",
            "reset_code": forgot["dev_reset_code"],
            "new_password": "NewSafePassword456",
        })

        # Old token must be revoked after password reset
        self.assertIsNone(self.auth_store.get_user_from_token(token))

        # Login with new password works
        logged_in = self.auth_store.login_with_password({
            "identifier": "ramesh@farm.test",
            "password": "NewSafePassword456",
        })
        self.assertEqual(logged_in["user"]["district"], "Shivamogga")

        # Logout revokes session
        self.assertTrue(self.auth_store.revoke_session(logged_in["token"]))
        self.assertIsNone(self.auth_store.get_user_from_token(logged_in["token"]))

    def test_mobile_otp_login_and_google_signin(self) -> None:
        sent = self.auth_store.send_otp({"channel": "sms", "purpose": "mobile_login", "target": "9123456789"})
        res = self.auth_store.verify_otp({
            "channel": "sms",
            "purpose": "mobile_login",
            "target": "9123456789",
            "code": sent["dev_code"],
            "full_name": "Kavitha Devi",
        })
        self.assertTrue(res["user"]["mobile_verified"])
        self.assertEqual(res["user"]["full_name"], "Kavitha Devi")

        g_res = self.auth_store.google_sign_in({
            "email": "kavitha.google@farm.test",
            "full_name": "Kavitha Google",
        })
        self.assertTrue(g_res["user"]["email_verified"])
        self.assertTrue(g_res["user"]["google_linked"])

    def test_protected_http_routes_and_profile_update(self) -> None:
        orig_store = server_module.store
        orig_auth = server_module.auth_store
        server_module.store = self.advisory_store
        server_module.auth_store = self.auth_store

        http_srv = ThreadingHTTPServer(("127.0.0.1", 0), server_module.AgroGuideHandler)
        port = http_srv.server_address[1]
        thread = threading.Thread(target=http_srv.serve_forever, daemon=True)
        thread.start()
        try:
            conn = HTTPConnection("127.0.0.1", port, timeout=5)

            # Unauthenticated access to protected routes must return 401
            conn.request("GET", "/api/auth/me")
            self.assertEqual(conn.getresponse().status, 401)
            conn.request("GET", "/api/auth/dashboard")
            self.assertEqual(conn.getresponse().status, 401)

            # Register via HTTP
            reg_body = json.dumps({
                "full_name": "Suresh Patil",
                "email": "suresh@farm.test",
                "password": "Password123!",
            })
            conn.request("POST", "/api/auth/register", body=reg_body, headers={"Content-Type": "application/json"})
            reg_resp = conn.getresponse()
            self.assertEqual(reg_resp.status, 201)
            token = json.loads(reg_resp.read().decode("utf-8"))["token"]

            # Protected dashboard succeeds with Bearer token
            conn.request("GET", "/api/auth/dashboard", headers={"Authorization": f"Bearer {token}"})
            dash_resp = conn.getresponse()
            self.assertEqual(dash_resp.status, 200)
            dash_data = json.loads(dash_resp.read().decode("utf-8"))
            self.assertEqual(dash_data["user"]["email"], "suresh@farm.test")

            # Profile update via PUT
            upd_body = json.dumps({
                "full_name": "Suresh Patil",
                "email": "suresh@farm.test",
                "district": "Belagavi",
                "taluk": "Athani",
                "preferred_language": "kn",
                "main_crops": ["Cotton", "Maize / Corn"],
            })
            conn.request(
                "PUT",
                "/api/auth/profile",
                body=upd_body,
                headers={"Content-Type": "application/json", "Authorization": f"Bearer {token}"},
            )
            upd_resp = conn.getresponse()
            self.assertEqual(upd_resp.status, 200)
            self.assertEqual(json.loads(upd_resp.read().decode("utf-8"))["user"]["district"], "Belagavi")

            # Logout via POST
            conn.request("POST", "/api/auth/logout", body="{}", headers={"Authorization": f"Bearer {token}"})
            self.assertEqual(conn.getresponse().status, 200)

            # Protected route fails after logout
            conn.request("GET", "/api/auth/me", headers={"Authorization": f"Bearer {token}"})
            self.assertEqual(conn.getresponse().status, 401)
            conn.close()
        finally:
            http_srv.shutdown()
            http_srv.server_close()
            server_module.store = orig_store
            server_module.auth_store = orig_auth


if __name__ == "__main__":
    unittest.main()
