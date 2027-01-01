"""Utility to re-import Karnataka_AgroGuide_Crops_Diseases_IPM.xlsx into backend/data/karnataka_ipm.json.

Uses Python standard library only (zipfile + xml.etree.ElementTree), so updated
Excel workbooks can be imported cleanly with zero external dependencies:
    python backend/scripts/import_karnataka_excel.py path/to/Karnataka_AgroGuide_Crops_Diseases_IPM.xlsx
"""

from __future__ import annotations

import json
from pathlib import Path
import re
import sys
import xml.etree.ElementTree as ET
import zipfile

NS_MAIN = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}
DEFAULT_OUT = Path(__file__).resolve().parents[1] / "data" / "karnataka_ipm.json"


def _col_index(cell_ref: str) -> int:
    letters = "".join(ch for ch in cell_ref if ch.isalpha())
    idx = 0
    for ch in letters:
        idx = idx * 26 + (ord(ch.upper()) - ord("A") + 1)
    return idx - 1


def _read_shared_strings(zf: zipfile.ZipFile) -> list[str]:
    if "xl/sharedStrings.xml" not in zf.namelist():
        return []
    root = ET.fromstring(zf.read("xl/sharedStrings.xml"))
    strings = []
    for si in root.findall("x:si", NS_MAIN):
        parts = [t.text or "" for t in si.findall(".//x:t", NS_MAIN)]
        strings.append("".join(parts))
    return strings


def _read_sheet_rows(zf: zipfile.ZipFile, sheet_path: str, shared: list[str]) -> list[list[str]]:
    root = ET.fromstring(zf.read(sheet_path))
    rows: list[list[str]] = []
    for row_el in root.findall(".//x:sheetData/x:row", NS_MAIN):
        cells: dict[int, str] = {}
        max_col = -1
        for c in row_el.findall("x:c", NS_MAIN):
            ref = c.attrib.get("r", "")
            col = _col_index(ref) if ref else (max_col + 1)
            max_col = max(max_col, col)
            ctype = c.attrib.get("t", "")
            v_el = c.find("x:v", NS_MAIN)
            if ctype == "s" and v_el is not None and v_el.text is not None:
                cells[col] = shared[int(v_el.text)]
            elif ctype == "inlineStr":
                cells[col] = "".join(t.text or "" for t in c.findall(".//x:t", NS_MAIN))
            elif v_el is not None and v_el.text is not None:
                cells[col] = v_el.text
        if max_col >= 0:
            rows.append([cells.get(i, "").strip() for i in range(max_col + 1)])
    return rows


def parse_xlsx(xlsx_path: Path) -> dict:
    with zipfile.ZipFile(xlsx_path, "r") as zf:
        shared = _read_shared_strings(zf)
        wb = ET.fromstring(zf.read("xl/workbook.xml"))
        rels = ET.fromstring(zf.read("xl/_rels/workbook.xml.rels"))
        rel_map = {r.attrib["Id"]: r.attrib["Target"] for r in rels}

        sheets_by_name: dict[str, list[list[str]]] = {}
        for sh in wb.findall(".//x:sheets/x:sheet", NS_MAIN):
            name = sh.attrib["name"]
            rid = sh.attrib["{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id"]
            target = rel_map[rid].lstrip("/")
            if not target.startswith("xl/"):
                target = f"xl/{target}"
            sheets_by_name[name] = _read_sheet_rows(zf, target, shared)

    summary_rows = sheets_by_name.get("Summary", [])
    flat_summary = [cell for r in summary_rows for cell in r if cell]
    publishing_note = next((c for c in flat_summary if "Website Publishing Note" in c), "")

    zones_rows = sheets_by_name.get("Agro-Climatic Zones", [])[1:]
    zones = [
        {
            "zone": r[0],
            "zone_name": r[1],
            "districts_taluks": r[2],
            "major_crops_varieties": r[3],
        }
        for r in zones_rows
        if len(r) >= 4 and r[0]
    ]

    ipm_rows = sheets_by_name.get("Disease_Pest_IPM", [])[1:]
    ipm_records = [
        {
            "id": f"ka-ipm-{idx:02d}",
            "crop": r[0],
            "key_varieties": r[1],
            "problem_name": r[2],
            "problem_type": r[3],
            "organic_control": r[4],
            "chemical_control": r[5],
            "most_suggested_ipm": r[6],
            "verification_status": r[7],
        }
        for idx, r in enumerate(ipm_rows, start=1)
        if len(r) >= 8 and r[0]
    ]

    source_rows = sheets_by_name.get("Live_Data_Sources", [])[1:]
    live_data_sources = []
    for r in source_rows:
        if len(r) >= 3 and r[0]:
            site = re.sub(r"^https?://", "", r[1].strip())
            live_data_sources.append({
                "institution": r[0],
                "website": site,
                "url": f"https://{site}",
                "data_available": r[2],
            })

    return {
        "summary": {
            "title": "Karnataka AgroGuide — Crops, Diseases, Pests & IPM Database",
            "subtitle": "Structured reference for website import | Verify chemical dosages with current CIBRC labels & local UAS/UAHS Package of Practices.",
            "publishing_note": publishing_note,
        },
        "zones": zones,
        "ipm_records": ipm_records,
        "live_data_sources": live_data_sources,
    }


if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python import_karnataka_excel.py <path-to-xlsx>")
        sys.exit(1)
    parsed = parse_xlsx(Path(sys.argv[1]))
    DEFAULT_OUT.write_text(json.dumps(parsed, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"Imported {len(parsed['zones'])} zones and {len(parsed['ipm_records'])} IPM records -> {DEFAULT_OUT}")
