"""Loader for modular Karnataka AgroGuide Crops, Diseases, Pests & IPM dataset."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any, Dict

DATA_PATH = Path(__file__).resolve().parents[1] / "data" / "karnataka_ipm.json"


def load_karnataka_ipm_dataset(data_path: Path = DATA_PATH) -> Dict[str, Any]:
    raw = json.loads(Path(data_path).read_text(encoding="utf-8"))
    zones = raw.get("zones", [])
    records = raw.get("ipm_records", [])
    sources = raw.get("live_data_sources", [])
    summary = dict(raw.get("summary", {}))

    diseases_count = sum(1 for r in records if str(r.get("problem_type", "")).lower() == "disease")
    pests_count = sum(1 for r in records if str(r.get("problem_type", "")).lower() == "pest")

    summary["metrics"] = {
        "zones_count": len(zones),
        "records_count": len(records),
        "diseases_count": diseases_count,
        "pests_count": pests_count,
    }

    return {
        "summary": summary,
        "zones": zones,
        "ipm_records": records,
        "live_data_sources": sources,
    }
