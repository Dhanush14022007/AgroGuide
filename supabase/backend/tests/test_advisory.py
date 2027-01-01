"""Automated tests for AgroGuide advisory engine, storage, and HTTP API."""

from __future__ import annotations

from http.client import HTTPConnection
from http.server import ThreadingHTTPServer
import json
from pathlib import Path
import sys
import tempfile
import threading
import unittest

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.advisory_engine import generate_advisory  # noqa: E402
from app.agronomy_data import SAMPLE_SOIL_REPORTS  # noqa: E402
from app.storage import AdvisoryStore  # noqa: E402
from server import AgroGuideHandler  # noqa: E402


class TestAdvisoryEngine(unittest.TestCase):
    def test_low_severity_avoids_synthetic_spray(self) -> None:
        report = generate_advisory({
            "crop_id": "tomato",
            "growth_stage": "flowering",
            "issue_id": "tomato_fruit_borer",
            "severity": "low",
            "days_to_harvest": 20,
            "soil": {"ph": 6.6, "soil_type": "loamy", "organic_carbon": 0.8},
        })
        self.assertEqual(report["triage"]["status"], "organic_only")
        self.assertEqual(report["targeted_pesticide"]["status"], "not_warranted")
        warning_titles = " ".join(w["title"] for w in report["triage"]["warnings"])
        self.assertIn("Pollinator", warning_titles)
        self.assertIn("Below Economic Threshold", warning_titles)

    def test_phi_guard_blocks_near_harvest_chemical(self) -> None:
        report = generate_advisory({
            "crop_id": "chilli",
            "growth_stage": "fruiting_harvest",
            "issue_id": "chilli_thrips_mites",
            "severity": "high",
            "days_to_harvest": 3,
            "soil": {"ph": 6.4, "soil_type": "loamy", "organic_carbon": 0.65},
        })
        self.assertEqual(report["triage"]["status"], "phi_restricted")
        self.assertEqual(report["targeted_pesticide"]["status"], "avoid_phi")

    def test_acidic_low_oc_sample_generates_lime_and_microbe_notes(self) -> None:
        sample = next(s for s in SAMPLE_SOIL_REPORTS if s["id"] == "acidic_low_oc")
        report = generate_advisory(sample)
        soil = report["soil_analysis"]
        self.assertLess(soil["soil_health_score"], 70)
        roadmap_text = " ".join(
            soil["roadmap"]["immediate"] + soil["roadmap"]["mid_season"] + soil["roadmap"]["next_cycle"]
        ).lower()
        self.assertIn("lime", roadmap_text)
        self.assertIn("vermicompost", roadmap_text)
        compat_notes = " ".join(o["soil_compatibility_note"] for o in report["organic_recommendations"]).lower()
        self.assertIn("acidic", compat_notes)

    def test_custom_crop_and_custom_wilt_issue_inference(self) -> None:
        report = generate_advisory({
            "crop_id": "custom",
            "custom_crop_name": "Brinjal",
            "growth_stage": "vegetative",
            "issue_id": "",
            "custom_issue_text": "Bacterial and Fusarium wilt near root collar",
            "severity": "high",
            "recent_pesticide": "Copper Oxychloride",
            "soil": {
                "ph": 8.2,
                "soil_type": "black",
                "organic_carbon": 0.3,
                "nitrogen": "high",
                "phosphorus": "medium",
                "potassium": "low",
                "drainage": "waterlogged",
                "salinity": "high_salinity",
            },
        })
        self.assertEqual(report["input_summary"]["crop_name"], "Brinjal")
        self.assertEqual(report["input_summary"]["issue_type"], "fungal_soil")
        links = " ".join(report["soil_analysis"]["pest_susceptibility_links"]).lower()
        self.assertIn("nitrogen", links)
        self.assertIn("salinity", links)
        self.assertIn("waterlogging", links)

    def test_arecanut_crop_and_variety(self) -> None:
        report = generate_advisory({
            "crop_id": "arecanut",
            "crop_variety": "Mangala (VTL-3)",
            "growth_stage": "vegetative",
            "issue_id": "arecanut_koleroga",
            "severity": "moderate",
            "soil": {"ph": 5.3, "soil_type": "red_laterite", "organic_carbon": 0.45},
        })
        self.assertEqual(report["input_summary"]["crop_name"], "Arecanut")
        self.assertEqual(report["input_summary"]["crop_variety"], "Mangala (VTL-3)")
        self.assertEqual(report["input_summary"]["issue_type"], "fungal_foliar")
        self.assertGreaterEqual(len(report["organic_recommendations"]), 2)


class TestStorageAndHttpApi(unittest.TestCase):
    def test_sqlite_store_crud(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            store = AdvisoryStore(Path(tmp) / "test.db")
            advisory = generate_advisory({"crop_id": "maize", "issue_id": "maize_faw", "severity": "moderate"})
            store.save_advisory(advisory)
            items = store.list_advisories()
            self.assertEqual(len(items), 1)
            self.assertEqual(items[0]["id"], advisory["report_id"])
            fetched = store.get_advisory(advisory["report_id"])
            self.assertIsNotNone(fetched)
            self.assertTrue(store.delete_advisory(advisory["report_id"]))
            self.assertIsNone(store.get_advisory(advisory["report_id"]))

    def test_http_server_endpoints_and_static_assets(self) -> None:
        server = ThreadingHTTPServer(("127.0.0.1", 0), AgroGuideHandler)
        port = server.server_address[1]
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            conn = HTTPConnection("127.0.0.1", port, timeout=5)
            conn.request("GET", "/api/health")
            resp = conn.getresponse()
            self.assertEqual(resp.status, 200)
            self.assertEqual(json.loads(resp.read().decode("utf-8"))["status"], "ok")

            conn.request("GET", "/api/catalog")
            resp = conn.getresponse()
            self.assertEqual(resp.status, 200)
            catalog = json.loads(resp.read().decode("utf-8"))
            self.assertGreaterEqual(len(catalog["crops"]), 8)
            self.assertEqual(len(catalog["sample_soil_reports"]), 3)
            self.assertGreaterEqual(len(catalog["awareness_articles"]), 6)

            conn.request("GET", "/api/karnataka-ipm")
            resp = conn.getresponse()
            self.assertEqual(resp.status, 200)
            ka_data = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(len(ka_data["zones"]), 10)
            self.assertEqual(len(ka_data["ipm_records"]), 14)
            self.assertEqual(ka_data["summary"]["metrics"]["diseases_count"], 8)
            self.assertEqual(ka_data["summary"]["metrics"]["pests_count"], 6)
            self.assertEqual(len(ka_data["live_data_sources"]), 5)

            conn.request("GET", "/")
            resp = conn.getresponse()
            self.assertEqual(resp.status, 200)
            html = resp.read().decode("utf-8")
            self.assertIn("AgroGuide", html)

            payload = json.dumps({
                "crop_id": "paddy",
                "growth_stage": "vegetative",
                "issue_id": "paddy_bph",
                "severity": "high",
                "save_to_history": False,
                "soil": {"ph": 6.2, "soil_type": "clay", "organic_carbon": 0.55},
            })
            conn.request("POST", "/api/advisory/generate", body=payload, headers={"Content-Type": "application/json"})
            resp = conn.getresponse()
            self.assertEqual(resp.status, 200)
            data = json.loads(resp.read().decode("utf-8"))
            self.assertEqual(data["triage"]["status"], "threshold_ipm")
            self.assertGreaterEqual(len(data["organic_recommendations"]), 2)
            conn.close()
        finally:
            server.shutdown()
            server.server_close()


if __name__ == "__main__":
    unittest.main()
