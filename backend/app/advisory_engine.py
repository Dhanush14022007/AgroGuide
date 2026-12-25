"""Smart Advisory & Organic Alternative Engine for AgroGuide."""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any, Dict, List, Optional
import uuid

from app.agronomy_data import (
    CROPS,
    DATA_DISCLAIMER,
    GROWTH_STAGES,
    ORGANIC_TOOLKIT,
    SOIL_TYPES,
    TARGETED_PESTICIDES,
)


def _infer_issue_type(text: str) -> str:
    lowered = text.lower()
    if any(k in lowered for k in ("wilt", "rot", "damping", "root", "collar", "fusarium")):
        return "fungal_soil"
    if any(k in lowered for k in ("bacterial", "ooze", "blb", "canker")):
        return "bacterial"
    if any(k in lowered for k in ("blight", "blast", "spot", "mildew", "anthracnose", "rust", "fung")):
        return "fungal_foliar"
    if any(k in lowered for k in ("whitefly", "curl", "virus", "mosaic")):
        return "viral_vector"
    if any(k in lowered for k in ("aphid", "thrip", "mite", "hopper", "jassid", "suck", "bug", "mealy")):
        return "insect_sucking"
    if any(k in lowered for k in ("beetle", "weevil", "palm")):
        return "borer_palm"
    return "borer"


def _evaluate_soil(soil: Dict[str, Any], crop: Dict[str, Any]) -> Dict[str, Any]:
    ph = float(soil.get("ph", 6.5))
    oc = float(soil.get("organic_carbon", 0.55))
    n_level = str(soil.get("nitrogen", "medium")).lower()
    p_level = str(soil.get("phosphorus", "medium")).lower()
    k_level = str(soil.get("potassium", "medium")).lower()
    drainage = str(soil.get("drainage", "well_drained")).lower()
    salinity = str(soil.get("salinity", "normal")).lower()
    soil_type = str(soil.get("soil_type", "loamy")).lower()
    notes = str(soil.get("notes", "")).strip()

    opt_min, opt_max = crop.get("optimal_ph", [6.0, 7.2])

    # Score calculation (0 - 100)
    score = 88
    parameters: List[Dict[str, Any]] = []
    pest_links: List[str] = []
    immediate_steps: List[str] = []
    mid_season_steps: List[str] = []
    next_cycle_steps: List[str] = []

    # 1. pH assessment
    if ph < 5.5:
        ph_status = "acidic"
        score -= 18 if ph < 5.0 else 12
        ph_note = f"Strongly acidic (pH {ph:.1f}); crop prefers {opt_min:.1f}–{opt_max:.1f}. Locks up Phosphorus and stresses beneficial soil bacteria."
        pest_links.append(
            "Acidic soil (pH < 5.5) suppresses root growth and slows beneficial Trichoderma/Rhizobium activity, increasing susceptibility to fungal wilt and blast."
        )
        immediate_steps.append(
            "Avoid acid-forming ammonium fertilizers; top-dress with well-decomposed compost or wood-ash/dolomite buffer near root zone."
        )
        next_cycle_steps.append(
            "Apply agricultural lime or dolomite (typically 250–500 kg/acre depending on buffer test) 3–4 weeks before sowing to raise pH toward 6.0."
        )
    elif ph > 7.8:
        ph_status = "alkaline"
        score -= 16 if ph > 8.3 else 10
        ph_note = f"Alkaline (pH {ph:.1f}); crop prefers {opt_min:.1f}–{opt_max:.1f}. Micronutrients (Zinc, Iron, Boron) become unavailable."
        pest_links.append(
            "Alkaline stress weakens leaf cuticle thickness and triggers micronutrient deficiency, making crops vulnerable to sap-sucking pests and leaf spots."
        )
        immediate_steps.append(
            "Apply enriched compost/vermicompost around root basins and spray chelated micronutrients (Zn/Fe) if leaves show interveinal yellowing."
        )
        next_cycle_steps.append(
            "Incorporate agricultural gypsum (if sodic) plus 3–5 tonnes/acre FYM and green manure (Dhaincha) before next planting."
        )
    elif ph < opt_min or ph > opt_max:
        ph_status = "suboptimal"
        score -= 5
        ph_note = f"Slightly outside ideal crop range ({opt_min:.1f}–{opt_max:.1f}), though manageable with organic buffering."
    else:
        ph_status = "optimal"
        ph_note = f"Within optimal range ({opt_min:.1f}–{opt_max:.1f}) for {crop['name']} nutrient uptake."

    parameters.append({
        "key": "ph",
        "label": "Soil pH",
        "value": f"{ph:.1f}",
        "status": ph_status,
        "reference": f"Optimal: {opt_min:.1f}–{opt_max:.1f}",
        "interpretation": ph_note,
    })

    # 2. Organic Carbon
    if oc < 0.50:
        oc_status = "low"
        score -= 18
        oc_note = f"Low Organic Carbon ({oc:.2f}%). Below ICAR 0.50% threshold; low microbial buffering and moisture retention."
        pest_links.append(
            "Low organic matter (< 0.5%) reduces beneficial soil predators and antagonistic fungi, letting soil pathogens dominate."
        )
        immediate_steps.append(
            "Drench root zone with Trichoderma-enriched compost tea or Jeevamrutha (200 L/acre) to jumpstart rhizosphere microbes."
        )
        mid_season_steps.append(
            "Apply 500–1000 kg/acre vermicompost + 100 kg neem cake as side-dressing and cover bare soil with organic mulch."
        )
        next_cycle_steps.append(
            "Build OC toward >0.75% by incorporating 3–5 tonnes/acre compost and growing a 45-day green manure crop (Sunhemp/Dhaincha)."
        )
    elif oc <= 0.75:
        oc_status = "medium"
        score -= 6
        oc_note = f"Medium Organic Carbon ({oc:.2f}%). Adequate baseline; continue compost and mulching to push above 0.75%."
        mid_season_steps.append("Maintain soil cover with crop residue mulch and apply compost tea or Panchagavya monthly.")
    else:
        oc_status = "optimal"
        score += 4
        oc_note = f"Healthy Organic Carbon ({oc:.2f}%). Supports active soil microbiome and disease suppression."

    parameters.append({
        "key": "organic_carbon",
        "label": "Organic Carbon (OC)",
        "value": f"{oc:.2f}%",
        "status": oc_status,
        "reference": "Low <0.50% | Med 0.50–0.75% | High >0.75%",
        "interpretation": oc_note,
    })

    # 3. NPK balance
    if n_level == "high":
        score -= 8
        pest_links.append(
            "High Nitrogen creates lush, soft, nitrogen-rich foliage that strongly attracts sap-sucking pests (aphids, whiteflies, BPH) and fungal blast."
        )
        immediate_steps.append("Pause all urea / synthetic nitrogen top-dressing immediately until pest/disease pressure subsides.")
    elif n_level == "low":
        score -= 7
        mid_season_steps.append(
            "Supplement Nitrogen organically using vermicompost, neem cake, and Azospirillum / Rhizobium bio-fertilizers instead of sudden urea spikes."
        )

    if p_level == "low":
        score -= 6
        mid_season_steps.append(
            "Apply Phosphate Solubilizing Bacteria (PSB @ 2 kg/acre with compost) to unlock bound soil phosphorus for stronger root immunity."
        )

    if k_level == "low":
        score -= 8
        pest_links.append(
            "Low Potassium weakens cell walls and stomatal regulation, lowering plant resistance against foliar blights and sucking insects."
        )
        immediate_steps.append(
            "Boost Potassium with Potash Mobilizing Bacteria (KMB) or wood ash / sulfate of potash (check organic certification rules)."
        )

    parameters.append({
        "key": "npk",
        "label": "NPK Balance",
        "value": f"N: {n_level.title()} · P: {p_level.title()} · K: {k_level.title()}",
        "status": "optimal" if (n_level == "medium" and k_level != "low") else "attention",
        "reference": "Balanced N-P-K prevents lush pest-prone growth",
        "interpretation": (
            "Excess N or deficient K lowers natural plant immunity; bio-fertilizers (PSB, KMB, Azospirillum) restore steady uptake."
        ),
    })

    # 4. Salinity & Drainage
    if salinity == "high_salinity":
        score -= 15
        pest_links.append(
            "High soil salinity causes osmotic root stress, mimicking drought and increasing secondary pest/wilt vulnerability."
        )
        immediate_steps.append("Irrigate lightly and frequently to push salts below root zone; apply humic-rich compost.")
        next_cycle_steps.append("Install field drainage channels, apply gypsum per soil test, and incorporate salt-tolerant Dhaincha.")
    elif salinity == "slightly_saline":
        score -= 7
        mid_season_steps.append("Add organic mulch and gypsum/compost blend to buffer root-zone salt accumulation.")

    if drainage == "waterlogged":
        score -= 12
        pest_links.append(
            "Poor drainage / waterlogging starves roots of oxygen and triggers Pythium, Phytophthora, Fusarium wilt, and Bacterial Leaf Blight."
        )
        immediate_steps.append(
            "Open shallow surface drainage furrows immediately; avoid over-irrigation and drench root collars with Trichoderma + Pseudomonas."
        )
    elif drainage == "drought_prone":
        score -= 6
        mid_season_steps.append("Apply 3–4 inch straw/leaf mulch around plant rows to conserve moisture and keep soil microbes alive.")

    parameters.append({
        "key": "moisture_salinity",
        "label": "Drainage & Salinity",
        "value": f"{drainage.replace('_', ' ').title()} · {salinity.replace('_', ' ').title()}",
        "status": "optimal" if (drainage == "well_drained" and salinity == "normal") else "attention",
        "reference": "Well-drained, non-saline root zone",
        "interpretation": "Good aeration and low salt stress keep roots active and suppress soil-borne fungi.",
    })

    soil_type_obj = next((s for s in SOIL_TYPES if s["id"] == soil_type), SOIL_TYPES[0])
    score = max(18, min(98, score))

    if not immediate_steps:
        immediate_steps.append("Continue field sanitation, morning scouting, and mulching to preserve current soil health.")
    if not mid_season_steps:
        mid_season_steps.append("Apply monthly bio-enhancer (Jeevamrutha or compost tea) after irrigation to maintain microbial diversity.")
    if not next_cycle_steps:
        next_cycle_steps.append("Practice crop rotation with legumes/pulses and incorporate crop residues rather than burning.")

    return {
        "soil_health_score": score,
        "soil_type_label": soil_type_obj["label"],
        "soil_type_local": soil_type_obj["local_label"],
        "notes": notes,
        "parameters": parameters,
        "pest_susceptibility_links": pest_links or [
            "Soil chemistry is broadly balanced—maintaining organic mulch and bio-inoculants will keep natural pest resistance high."
        ],
        "roadmap": {
            "immediate": immediate_steps,
            "mid_season": mid_season_steps,
            "next_cycle": next_cycle_steps,
        },
        "ph_value": ph,
        "oc_value": oc,
        "drainage": drainage,
        "salinity": salinity,
    }


def generate_advisory(payload: Dict[str, Any]) -> Dict[str, Any]:
    crop_id = str(payload.get("crop_id", "paddy"))
    crop = CROPS.get(crop_id, CROPS["custom"])
    custom_crop_name = str(payload.get("custom_crop_name") or "").strip()
    crop_display = custom_crop_name if (crop_id == "custom" and custom_crop_name) else crop["name"]
    crop_variety = str(payload.get("crop_variety") or "").strip()

    growth_stage_id = str(payload.get("growth_stage", "vegetative"))
    stage_obj = next((s for s in GROWTH_STAGES if s["id"] == growth_stage_id), GROWTH_STAGES[1])

    issue_id = str(payload.get("issue_id") or "")
    custom_issue_text = str(payload.get("custom_issue_text") or "").strip()
    matched_issue = next((i for i in crop["issues"] if i["id"] == issue_id), None)

    if matched_issue:
        issue_name = matched_issue["name"]
        issue_type = matched_issue["type"]
        symptoms_summary = custom_issue_text or matched_issue["symptoms"]
        etl_guidance = matched_issue["etl"]
    else:
        issue_name = custom_issue_text or "General Field Pest / Disease Observation"
        issue_type = _infer_issue_type(issue_name)
        symptoms_summary = custom_issue_text or "Farmer-observed crop stress symptoms."
        etl_guidance = "Verify Economic Threshold Level (ETL) on 20 random plants before chemical intervention."

    severity = str(payload.get("severity", "moderate")).lower()
    if severity not in ("low", "moderate", "high", "critical"):
        severity = "moderate"

    days_raw = payload.get("days_to_harvest")
    days_to_harvest: Optional[int] = None
    if days_raw not in (None, "", "null"):
        try:
            days_to_harvest = max(0, int(days_raw))
        except (TypeError, ValueError):
            days_to_harvest = None

    recent_pesticide = str(payload.get("recent_pesticide") or "").strip()
    pollinators_active = bool(payload.get("pollinators_active", False)) or growth_stage_id == "flowering"

    soil_eval = _evaluate_soil(payload.get("soil", {}), crop)

    # Prioritized Organic-First Recommendations
    base_organics = ORGANIC_TOOLKIT.get(issue_type, ORGANIC_TOOLKIT["borer"])
    organic_recommendations: List[Dict[str, Any]] = []
    for idx, item in enumerate(base_organics, start=1):
        soil_note = "Compatible with current soil profile."
        if "Trichoderma" in item["name"] or "Pseudomonas" in item["name"] or "Metarhizium" in item["name"]:
            if soil_eval["ph_value"] < 5.5:
                soil_note = (
                    "Your soil is acidic (pH < 5.5): mix bio-agent with well-buffered compost/vermicompost first to protect microbial survival."
                )
            elif soil_eval["oc_value"] < 0.50:
                soil_note = (
                    "Low Organic Carbon (< 0.50%): apply with 50–100 kg moist FYM/vermicompost so beneficial microbes have food to colonize roots."
                )
            elif soil_eval["drainage"] == "waterlogged":
                soil_note = (
                    "Poor drainage detected: open drainage channels before drenching so anaerobic waterlogging doesn't choke beneficial fungi."
                )
        organic_recommendations.append({
            "priority": idx,
            "name": item["name"],
            "classification": item["classification"],
            "method": item["method"],
            "dosage_metric": item["dosage_metric"],
            "dosage_tank": item["dosage_tank"],
            "frequency": item["frequency"],
            "role": item["role"],
            "soil_compatibility_note": soil_note,
        })

    # Targeted Pesticide Advisory & Safety Guardrails
    pesticide_ref = TARGETED_PESTICIDES.get(issue_type, TARGETED_PESTICIDES["borer"])
    phi_days = int(pesticide_ref["phi_days"])

    warnings: List[Dict[str, str]] = []
    phi_blocked = days_to_harvest is not None and days_to_harvest <= phi_days

    if phi_blocked:
        warnings.append({
            "type": "danger",
            "title": f"Pre-Harvest Interval (PHI) Guard Active ({days_to_harvest} days left vs {phi_days}-day PHI)",
            "detail": (
                f"Do NOT apply synthetic pesticides. With only {days_to_harvest} days remaining to harvest, chemical residue "
                f"exceeds safe limits. Use only zero-residue mechanical/biological options (pheromone traps, sticky cards, Bt, or wash-safe botanicals)."
            ),
        })

    if pollinators_active:
        warnings.append({
            "type": "warning",
            "title": "Pollinator & Flowering Window Protection",
            "detail": (
                "Crop is in flowering / active pollinator foraging stage. Avoid broad-spectrum insecticides during daytime (7 AM – 4 PM). "
                "Prefer neem/Bt/traps; if emergency threshold spray is unavoidable, apply strictly after sunset."
            ),
        })

    if severity == "low":
        warnings.append({
            "type": "info",
            "title": "Below Economic Threshold — Chemical Spray Not Warranted",
            "detail": (
                "Infestation severity is Low. Spraying synthetic chemicals now kills beneficial ladybird beetles, spiders, and parasitoids, "
                "causing secondary pest flare-ups. Start with the organic & trap measures below and re-scout in 4–5 days."
            ),
        })

    if recent_pesticide:
        warnings.append({
            "type": "warning",
            "title": "Resistance Management Rotation Check",
            "detail": (
                f"Recent spray recorded: '{recent_pesticide}'. Never repeat the same IRAC/FRAC chemical group consecutively. "
                f"Reference group for this issue: {pesticide_ref['moa_group']}."
            ),
        })

    if phi_blocked:
        triage_status = "phi_restricted"
        triage_headline = "Strict Organic / Mechanical Only — Pre-Harvest Chemical Restriction Active"
        triage_rationale = (
            f"Harvest is {days_to_harvest} days away, which is inside the {phi_days}-day safety waiting period (PHI). "
            "Synthetic chemical spraying is unsafe and blocked."
        )
        chemical_status = "avoid_phi"
    elif severity == "low":
        triage_status = "organic_only"
        triage_headline = "Organic-First & Monitoring Recommended — Synthetic Spray Avoided"
        triage_rationale = (
            "At Low severity, biological agents, botanicals, and traps resolve pressure while conserving natural predators and saving input cost."
        )
        chemical_status = "not_warranted"
    elif severity == "moderate":
        triage_status = "organic_priority"
        triage_headline = "Prioritize Bio-Pesticides & Traps; Hold Chemical Option Strictly for ETL"
        triage_rationale = (
            f"Begin immediately with the prioritized organic measures for {issue_name}. Escalate to the threshold chemical option "
            "only if pest counts cross the Economic Threshold Level (ETL) after 5–7 days."
        )
        chemical_status = "conditional_etl"
    else:
        triage_status = "threshold_ipm"
        triage_headline = "Threshold Intervention Advisory — Combine Bio-IPM With Safe Targeted Control"
        triage_rationale = (
            f"High/Critical pressure reported for {issue_name}. Pair immediate cultural/biological containment with strict label-verified "
            "targeted intervention (respecting PHI, PPE, and pollinator hours)."
        )
        chemical_status = "warranted_with_guardrails"

    return {
        "report_id": str(uuid.uuid4())[:8].upper(),
        "generated_at": datetime.now(timezone.utc).isoformat(),
        "input_summary": {
            "crop_id": crop_id,
            "crop_name": crop_display,
            "crop_variety": crop_variety,
            "crop_local_name": crop["local_name"],
            "scientific_name": crop["scientific_name"],
            "growth_stage_id": growth_stage_id,
            "growth_stage_label": stage_obj["label"],
            "growth_stage_local": stage_obj["local_label"],
            "issue_name": issue_name,
            "issue_type": issue_type,
            "symptoms": symptoms_summary,
            "severity": severity,
            "days_to_harvest": days_to_harvest,
            "recent_pesticide": recent_pesticide,
            "pollinators_active": pollinators_active,
        },
        "triage": {
            "status": triage_status,
            "headline": triage_headline,
            "rationale": triage_rationale,
            "chemical_status": chemical_status,
            "etl_guidance": etl_guidance,
            "warnings": warnings,
        },
        "organic_recommendations": organic_recommendations,
        "targeted_pesticide": {
            "status": chemical_status,
            "warranted_when": (
                f"Only when field scouting confirms ETL is crossed ({etl_guidance}) AND harvest is > {phi_days} days away."
            ),
            "avoid_when": (
                f"Avoid when severity is Low, within {phi_days} days of harvest (PHI), during daytime flowering/bee foraging, "
                "or immediately before heavy rain."
            ),
            "active_ingredient": pesticide_ref["active_ingredient"],
            "category": pesticide_ref["category"],
            "moa_group": pesticide_ref["moa_group"],
            "target_match": pesticide_ref["target_match"],
            "dosage_metric": pesticide_ref["dosage_metric"],
            "dosage_tank": pesticide_ref["dosage_tank"],
            "phi_days": phi_days,
            "rei_hours": pesticide_ref["rei_hours"],
            "pollinator_risk": pesticide_ref["pollinator_risk"],
            "ppe": pesticide_ref["ppe"],
            "environmental": pesticide_ref["environmental"],
        },
        "soil_analysis": soil_eval,
        "disclaimer": DATA_DISCLAIMER,
    }
