"""Lightweight SQLite persistence for AgroGuide saved advisory reports."""

from __future__ import annotations

from contextlib import closing, contextmanager
import json
from pathlib import Path
import sqlite3
from typing import Any, Dict, Iterator, List, Optional

BACKEND_DIR = Path(__file__).resolve().parents[1]
DEFAULT_DB_PATH = BACKEND_DIR / "agroguide.db"


class AdvisoryStore:
    def __init__(self, db_path: Path = DEFAULT_DB_PATH) -> None:
        self.db_path = Path(db_path)
        self.db_path.parent.mkdir(parents=True, exist_ok=True)
        self._init_db()

    @contextmanager
    def _connect(self) -> Iterator[sqlite3.Connection]:
        with closing(sqlite3.connect(str(self.db_path))) as conn:
            conn.row_factory = sqlite3.Row
            yield conn

    def _init_db(self) -> None:
        with self._connect() as conn:
            conn.execute(
                """
                CREATE TABLE IF NOT EXISTS saved_advisories (
                    id TEXT PRIMARY KEY,
                    created_at TEXT NOT NULL,
                    crop_name TEXT NOT NULL,
                    growth_stage TEXT NOT NULL,
                    issue_name TEXT NOT NULL,
                    severity TEXT NOT NULL,
                    soil_score INTEGER NOT NULL,
                    triage_status TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
                """
            )
            conn.commit()

    def save_advisory(self, advisory: Dict[str, Any]) -> Dict[str, Any]:
        report_id = advisory["report_id"]
        summary = advisory["input_summary"]
        soil = advisory["soil_analysis"]
        triage = advisory["triage"]
        with self._connect() as conn:
            conn.execute(
                """
                INSERT OR REPLACE INTO saved_advisories
                (id, created_at, crop_name, growth_stage, issue_name, severity, soil_score, triage_status, payload_json)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    report_id,
                    advisory["generated_at"],
                    summary["crop_name"],
                    summary["growth_stage_label"],
                    summary["issue_name"],
                    summary["severity"],
                    int(soil["soil_health_score"]),
                    triage["status"],
                    json.dumps(advisory),
                ),
            )
            conn.commit()
        return self.get_advisory(report_id) or advisory

    def list_advisories(self, limit: int = 25) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                """
                SELECT id, created_at, crop_name, growth_stage, issue_name, severity, soil_score, triage_status
                FROM saved_advisories
                ORDER BY created_at DESC
                LIMIT ?
                """,
                (limit,),
            ).fetchall()
        return [dict(row) for row in rows]

    def get_advisory(self, report_id: str) -> Optional[Dict[str, Any]]:
        with self._connect() as conn:
            row = conn.execute(
                "SELECT payload_json FROM saved_advisories WHERE id = ?",
                (report_id,),
            ).fetchone()
        if not row:
            return None
        return json.loads(row["payload_json"])

    def delete_advisory(self, report_id: str) -> bool:
        with self._connect() as conn:
            cur = conn.execute("DELETE FROM saved_advisories WHERE id = ?", (report_id,))
            conn.commit()
            return cur.rowcount > 0
