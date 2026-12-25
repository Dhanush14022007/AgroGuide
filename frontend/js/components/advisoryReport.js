/**
 * Structured Advisory Report & Print/Export Renderer Component.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function formatPlainTextExport(advisory, unitMode) {
  const s = advisory.input_summary;
  const t = advisory.triage;
  const p = advisory.targeted_pesticide;
  const soil = advisory.soil_analysis;

  const lines = [
    "================================================================",
    `AGROGUIDE ADVISORY REPORT #${advisory.report_id}`,
    `Generated: ${new Date(advisory.generated_at).toLocaleString()}`,
    "================================================================",
    `Crop: ${s.crop_name}${s.crop_variety ? ` — ${s.crop_variety}` : ""} (${s.growth_stage_label})`,
    `Observed Issue: ${s.issue_name} | Severity: ${s.severity.toUpperCase()}`,
    `Symptoms: ${s.symptoms}`,
    s.days_to_harvest !== null && s.days_to_harvest !== undefined
      ? `Days to Harvest: ${s.days_to_harvest} days`
      : "Days to Harvest: Not specified",
    "",
    `DECISION SUMMARY: ${t.headline}`,
    t.rationale,
    "",
    "--- PRIORITIZED ORGANIC & BIOLOGICAL ALTERNATIVES ---",
    ...advisory.organic_recommendations.map((o) =>
      [
        `${o.priority}. ${o.name} [${o.classification}]`,
        `   Dosage: ${unitMode === "tank" ? o.dosage_tank : o.dosage_metric}`,
        `   Method: ${o.method}`,
        `   Timing: ${o.frequency}`,
        `   Soil Compatibility: ${o.soil_compatibility_note}`,
      ].join("\n")
    ),
    "",
    "--- TARGETED PESTICIDE REFERENCE (THRESHOLD / LAST-RESORT) ---",
    `Warranted When: ${p.warranted_when}`,
    `Avoid When: ${p.avoid_when}`,
    `Reference Active Ingredient: ${p.active_ingredient}`,
    `Dosage: ${unitMode === "tank" ? p.dosage_tank : p.dosage_metric}`,
    `Pre-Harvest Interval (PHI): ${p.phi_days} days | Re-Entry Interval (REI): ${p.rei_hours} hours`,
    `Resistance Rotation: ${p.moa_group}`,
    `PPE Required: ${p.ppe}`,
    "",
    `--- SOIL HEALTH SCORE: ${soil.soil_health_score}/100 (${soil.soil_type_label}) ---`,
    ...soil.parameters.map((param) => `- ${param.label}: ${param.value} (${param.status}) — ${param.interpretation}`),
    "",
    "Immediate Soil Steps:",
    ...soil.roadmap.immediate.map((step) => `  * ${step}`),
    "Mid-Season Soil Steps:",
    ...soil.roadmap.mid_season.map((step) => `  * ${step}`),
    "Next Crop Cycle Transition:",
    ...soil.roadmap.next_cycle.map((step) => `  * ${step}`),
    "",
    `DISCLAIMER: ${advisory.disclaimer}`,
  ];
  return lines.join("\n");
}

export function renderAdvisoryReport(container, { advisory, unitMode, bilingual, loading, error }) {
  if (loading && !advisory) {
    container.innerHTML = `
      <div class="skeleton-card" aria-busy="true" aria-label="Generating advisory report">
        <div class="skeleton-line is-title"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line is-short"></div>
        <div style="height:1rem;"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line"></div>
      </div>
    `;
    return;
  }

  if (error) {
    container.innerHTML = `
      <div class="card">
        <div class="alert-item danger">
          <span class="alert-title">Could not generate advisory</span>
          <span>${escapeHtml(error)}</span>
        </div>
      </div>
    `;
    return;
  }

  if (!advisory) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>Ready for Your Field &amp; Soil Report</h3>
        <p>Select a crop, observed pest/symptom, and soil test inputs on the left—or click a <strong>Sample Soil Report</strong>—to generate a prioritized organic &amp; safe IPM advisory.</p>
      </div>
    `;
    return;
  }

  const s = advisory.input_summary;
  const t = advisory.triage;
  const p = advisory.targeted_pesticide;
  const soil = advisory.soil_analysis;

  const triageClass =
    t.status === "phi_restricted"
      ? "is-phi"
      : t.status === "threshold_ipm"
      ? "is-threshold"
      : "";

  const statusBadge =
    t.status === "phi_restricted"
      ? `<span class="status-badge badge-danger">PHI Chemical Hold</span>`
      : t.status === "organic_only"
      ? `<span class="status-badge badge-optimal">Organic-Only Safe</span>`
      : t.status === "organic_priority"
      ? `<span class="status-badge badge-optimal">Bio-IPM First</span>`
      : `<span class="status-badge badge-attention">Threshold IPM Guardrails</span>`;

  const baseCropTitle = bilingual ? `${s.crop_name} (${s.crop_local_name})` : s.crop_name;
  const cropTitle = s.crop_variety ? `${baseCropTitle} · ${s.crop_variety}` : baseCropTitle;
  const stageTitle = bilingual ? s.growth_stage_local : s.growth_stage_label;

  container.innerHTML = `
    <div class="report-stack" id="printable-advisory">
      <!-- Print-only header -->
      <div class="print-only-header">
        <h2>AgroGuide — Field IPM &amp; Organic Farming Advisory (#${escapeHtml(advisory.report_id)})</h2>
        <p>Generated: ${escapeHtml(new Date(advisory.generated_at).toLocaleString())} · Crop: ${escapeHtml(cropTitle)} · Stage: ${escapeHtml(stageTitle)}</p>
      </div>

      <!-- Triage & Action Header -->
      <section class="triage-banner ${triageClass}" aria-label="Advisory Decision Summary">
        <div class="report-toolbar">
          <div>
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.35rem;">
              ${statusBadge}
              <span class="status-badge badge-info">Report #${escapeHtml(advisory.report_id)}</span>
              <span class="status-badge badge-attention">Severity: ${escapeHtml(s.severity.toUpperCase())}</span>
            </div>
            <h2 style="font-size:1.28rem;margin-bottom:0.25rem;">${escapeHtml(t.headline)}</h2>
          </div>

          <div class="toolbar-actions">
            <button type="button" id="btn-print-report" class="btn-secondary">🖨️ Print / Save PDF</button>
            <button type="button" id="btn-download-txt" class="btn-secondary">⬇️ Export Summary</button>
          </div>
        </div>

        <p style="margin-top:0.5rem;">${escapeHtml(t.rationale)}</p>

        <div class="meta-grid">
          <div class="meta-cell">
            <strong>Crop &amp; Stage</strong>
            ${escapeHtml(cropTitle)} · ${escapeHtml(stageTitle)}
          </div>
          <div class="meta-cell">
            <strong>Observed Issue</strong>
            ${escapeHtml(s.issue_name)}
          </div>
          <div class="meta-cell">
            <strong>Economic Threshold (ETL)</strong>
            ${escapeHtml(t.etl_guidance)}
          </div>
        </div>

        ${
          t.warnings.length > 0
            ? `
          <div class="alert-list">
            ${t.warnings
              .map(
                (w) => `
              <div class="alert-item ${escapeHtml(w.type)}">
                <span class="alert-title">${escapeHtml(w.title)}</span>
                <span>${escapeHtml(w.detail)}</span>
              </div>
            `
              )
              .join("")}
          </div>
        `
            : ""
        }
      </section>

      <!-- Section A: Prioritized Organic-First Alternatives -->
      <section class="card" aria-label="Organic-First Recommendations">
        <div class="card-header">
          <div>
            <div class="section-kicker">Section A · Organic-First &amp; Biological Priority</div>
            <h3 class="card-title">Recommended Organic &amp; Bio-Pesticide Alternatives</h3>
          </div>
          <span class="status-badge badge-optimal">
            Showing ${unitMode === "tank" ? "15L Knapsack / Acre" : "Metric mL/L"}
          </span>
        </div>

        <div class="organic-grid">
          ${advisory.organic_recommendations
            .map(
              (item) => `
            <article class="organic-card">
              <div class="organic-head">
                <h4 style="margin:0;font-size:1.02rem;">${escapeHtml(item.name)}</h4>
                <span class="priority-tag">Priority #${item.priority} · ${escapeHtml(item.classification)}</span>
              </div>
              <p style="font-size:0.9rem;color:var(--ink-secondary);margin-bottom:0.4rem;">
                <strong>Expected Role:</strong> ${escapeHtml(item.role)}
              </p>
              <div class="meta-grid">
                <div class="meta-cell">
                  <strong>Dosage (${unitMode === "tank" ? "15L Tank / Acre" : "Metric"})</strong>
                  ${escapeHtml(unitMode === "tank" ? item.dosage_tank : item.dosage_metric)}
                </div>
                <div class="meta-cell">
                  <strong>Application Method</strong>
                  ${escapeHtml(item.method)}
                </div>
                <div class="meta-cell">
                  <strong>Frequency &amp; Timing</strong>
                  ${escapeHtml(item.frequency)}
                </div>
              </div>
              <div class="soil-compat-note">
                🌱 Soil Compatibility: ${escapeHtml(item.soil_compatibility_note)}
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      </section>

      <!-- Section B: Targeted Pesticide Advisory -->
      <section class="card" aria-label="Targeted Pesticide Advisory">
        <div class="card-header">
          <div>
            <div class="section-kicker">Section B · Threshold-Based Chemical Guidance (Last Resort)</div>
            <h3 class="card-title">Targeted Pesticide Safety &amp; Label Reference</h3>
          </div>
          ${
            p.status === "avoid_phi"
              ? `<span class="status-badge badge-danger">Blocked by PHI</span>`
              : p.status === "not_warranted"
              ? `<span class="status-badge badge-optimal">Hold — Not Needed Now</span>`
              : `<span class="status-badge badge-attention">Strict Threshold Only</span>`
          }
        </div>

        <div class="decision-split">
          <div class="split-box split-warranted">
            <strong>✅ When Warranted (Threshold Met):</strong>
            <p style="margin:0.25rem 0 0;">${escapeHtml(p.warranted_when)}</p>
          </div>
          <div class="split-box split-avoid">
            <strong>⛔ When to Avoid Spraying:</strong>
            <p style="margin:0.25rem 0 0;">${escapeHtml(p.avoid_when)}</p>
          </div>
        </div>

        <div class="chemical-box">
          <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:0.5rem;margin-bottom:0.65rem;">
            <div>
              <strong style="font-size:1rem;">${escapeHtml(p.active_ingredient)}</strong>
              <div style="font-size:0.84rem;color:var(--ink-secondary);">${escapeHtml(p.category)}</div>
            </div>
            <div style="display:flex;gap:0.45rem;align-items:center;flex-wrap:wrap;">
              <span class="status-badge badge-danger">PHI: ${p.phi_days} Days</span>
              <span class="status-badge badge-info">REI: ${p.rei_hours} Hours</span>
            </div>
          </div>

          <div class="meta-grid">
            <div class="meta-cell">
              <strong>Dosage (${unitMode === "tank" ? "15L Sprayer Tank" : "Metric Rate"})</strong>
              ${escapeHtml(unitMode === "tank" ? p.dosage_tank : p.dosage_metric)}
            </div>
            <div class="meta-cell">
              <strong>Target Pest / Disease Match</strong>
              ${escapeHtml(p.target_match)}
            </div>
            <div class="meta-cell">
              <strong>Resistance Rotation (IRAC/FRAC)</strong>
              ${escapeHtml(p.moa_group)}
            </div>
            <div class="meta-cell">
              <strong>Pollinator &amp; Water Safety</strong>
              ${escapeHtml(p.pollinator_risk)} · ${escapeHtml(p.environmental)}
            </div>
          </div>

          <div class="ppe-strip">
            <strong>🧤 Mandatory PPE &amp; Safe Handling:</strong> ${escapeHtml(p.ppe)} Never eat, drink, or spray against wind; triple-rinse empty containers away from drinking wells.
          </div>
        </div>
      </section>

      <!-- Section C: Soil Health & Organic Transition Roadmap -->
      <section class="card" aria-label="Soil Health and Organic Transition Roadmap">
        <div class="soil-header-row">
          <div>
            <div class="section-kicker">Section C · Soil Test Diagnostics &amp; Root-Cause Fix</div>
            <h3 class="card-title">Soil Health &amp; Organic Transition Roadmap</h3>
            <p style="font-size:0.88rem;color:var(--ink-secondary);margin:0;">
              ${escapeHtml(bilingual ? `${soil.soil_type_label} (${soil.soil_type_local})` : soil.soil_type_label)}
            </p>
          </div>
          <div class="score-pill">
            <div class="score-ring" aria-label="Soil health score ${soil.soil_health_score} out of 100">
              <svg width="58" height="58" viewBox="0 0 58 58">
                <circle cx="29" cy="29" r="24" fill="none" stroke="#E5EDE5" stroke-width="5"></circle>
                <circle
                  cx="29"
                  cy="29"
                  r="24"
                  fill="none"
                  stroke="${soil.soil_health_score >= 75 ? "#16A34A" : soil.soil_health_score >= 55 ? "#D97706" : "#DC2626"}"
                  stroke-width="5"
                  stroke-linecap="round"
                  stroke-dasharray="150.8"
                  stroke-dashoffset="${(150.8 * (1 - soil.soil_health_score / 100)).toFixed(1)}"
                ></circle>
              </svg>
              <span class="score-ring-val">${soil.soil_health_score}</span>
            </div>
            <div>
              <strong style="display:block;font-size:0.88rem;">Soil Health Score</strong>
              <span style="font-size:0.78rem;color:var(--ink-secondary);">
                ${soil.soil_health_score >= 75 ? "Strong microbial buffer" : soil.soil_health_score >= 55 ? "Needs organic matter boost" : "High stress — priority soil repair"}
              </span>
            </div>
          </div>
        </div>

        <div class="soil-param-grid">
          ${soil.parameters
            .map(
              (param) => `
            <div class="soil-param-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;margin-bottom:0.35rem;">
                <strong style="font-size:0.88rem;">${escapeHtml(param.label)}</strong>
                <span class="status-badge ${
                  param.status === "optimal"
                    ? "badge-optimal"
                    : param.status === "acidic" || param.status === "low"
                    ? "badge-danger"
                    : "badge-attention"
                }">${escapeHtml(param.status.toUpperCase())}</span>
              </div>
              <div style="font-size:1.05rem;font-weight:700;margin-bottom:0.25rem;">${escapeHtml(param.value)}</div>
              <div style="font-size:0.76rem;color:var(--ink-muted);margin-bottom:0.3rem;">${escapeHtml(param.reference)}</div>
              <div style="font-size:0.83rem;color:var(--ink-secondary);">${escapeHtml(param.interpretation)}</div>
            </div>
          `
            )
            .join("")}
        </div>

        <div class="alert-item info" style="margin-bottom:0.85rem;">
          <span class="alert-title">Why Soil Health Affects This Pest / Disease</span>
          <ul style="margin:0.25rem 0 0;padding-left:1.15rem;">
            ${soil.pest_susceptibility_links.map((link) => `<li>${escapeHtml(link)}</li>`).join("")}
          </ul>
        </div>

        <div class="roadmap-grid">
          <div class="roadmap-col">
            <h4>1. Immediate (0–14 Days)</h4>
            <ul>${soil.roadmap.immediate.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul>
          </div>
          <div class="roadmap-col">
            <h4>2. Mid-Season (15–45 Days)</h4>
            <ul>${soil.roadmap.mid_season.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul>
          </div>
          <div class="roadmap-col">
            <h4>3. Next Crop Cycle (Long-Term)</h4>
            <ul>${soil.roadmap.next_cycle.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}</ul>
          </div>
        </div>
      </section>

      <!-- Accuracy & Label Guardrail Banner -->
      <div class="disclaimer-box">
        <strong>⚠️ Agronomic Guardrail &amp; Label Verification:</strong> ${escapeHtml(advisory.disclaimer)}
      </div>
    </div>
  `;

  container.querySelector("#btn-print-report").addEventListener("click", () => {
    window.print();
  });

  container.querySelector("#btn-download-txt").addEventListener("click", () => {
    const content = formatPlainTextExport(advisory, unitMode);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `AgroGuide-Advisory-${advisory.report_id}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  });
}
