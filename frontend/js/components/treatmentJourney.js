/**
 * Guided Treatment Journey:
 * 1. Select crop problem -> 2. Compare organic & bio options -> 3. Check chemical options -> 4. View verified safety instructions.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function createInitialTreatmentState(dataset) {
  const first = dataset?.ipm_records?.[0];
  return {
    step: 1,
    recordId: first?.id || "ka-ipm-01",
    mode: "compare", // "compare" | "organic" | "chemical"
  };
}

export function renderTreatmentJourney(container, { dataset, treatmentState, bilingual, onChange, onOpenExplorer }) {
  const records = dataset?.ipm_records || [];
  if (records.length === 0) {
    container.innerHTML = `<div class="empty-state"><p>Loading treatment guide...</p></div>`;
    return;
  }

  const selected = records.find((r) => r.id === treatmentState.recordId) || records[0];
  const steps = [
    { num: 1, label: "1. Crop Problem" },
    { num: 2, label: "2. Organic Treatment" },
    { num: 3, label: "3. Chemical Check" },
    { num: 4, label: "4. Safety Rules" },
  ];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">${bilingual ? "ಹಂತ-ಹಂತದ ಚಿಕಿತ್ಸೆ · Treatment Journey" : "Treatment Journey · Organic-First Care"}</span>
          <h1 class="page-title">${
            treatmentState.mode === "organic"
              ? "Organic Treatment Options"
              : treatmentState.mode === "chemical"
              ? "Chemical Treatments & CIBRC Safety Check"
              : "Compare Crop Treatments Safely"
          }</h1>
          <p class="page-subtitle">Follow the 4 clear steps to compare organic solutions before checking chemical options.</p>
        </div>
        <button type="button" class="btn-secondary" id="tj-open-full">Open Full Pest &amp; Disease Table →</button>
      </div>

      <div class="stepper-bar" role="tablist" aria-label="Treatment journey steps">
        ${steps
          .map(
            (st) => `
          <button
            type="button"
            class="stepper-item ${treatmentState.step === st.num ? "is-active" : treatmentState.step > st.num ? "is-done" : ""}"
            data-tj-step="${st.num}"
          >
            ${escapeHtml(st.label)}
          </button>
        `
          )
          .join("")}
      </div>

      ${
        treatmentState.step === 1
          ? `
        <section class="card">
          <h2 class="card-title">Step 1: Select a Crop Problem</h2>
          <p style="color:var(--ink-secondary);margin-bottom:0.85rem;">Pick the crop and problem you want to treat:</p>
          <div class="tj-problem-grid">
            ${records
              .map(
                (r) => `
              <button type="button" class="crop-pick-card ${r.id === selected.id ? "is-selected" : ""}" data-tj-rec="${escapeHtml(r.id)}">
                <div style="display:flex;justify-content:space-between;gap:0.4rem;align-items:center;">
                  <strong>${escapeHtml(r.crop)}</strong>
                  <span class="status-badge ${r.problem_type === "Disease" ? "badge-info" : "badge-attention"}">${escapeHtml(r.problem_type)}</span>
                </div>
                <span>${escapeHtml(r.problem_name)}</span>
              </button>
            `
              )
              .join("")}
          </div>
          <div class="journey-nav-row" style="margin-top:1rem;">
            <span></span>
            <button type="button" class="btn-primary" style="width:auto;" data-tj-next="2">Next: Compare Organic Treatment →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        treatmentState.step === 2
          ? `
        <section class="card">
          <h2 class="card-title">Step 2: Organic &amp; IPM First — ${escapeHtml(selected.crop)} (${escapeHtml(selected.problem_name)})</h2>
          <div class="ka-ipm-primary" style="margin-top:0.85rem;">
            <div class="ka-ipm-primary-label">🌿 Most Suggested Primary Approach (IPM)</div>
            <p>${escapeHtml(selected.most_suggested_ipm)}</p>
          </div>
          <div class="ka-control-box is-organic">
            <span class="status-badge badge-optimal">Organic / Biological Treatment</span>
            <p>${escapeHtml(selected.organic_control)}</p>
          </div>
          <div class="journey-nav-row" style="margin-top:1.15rem;">
            <button type="button" class="btn-secondary" data-tj-next="1">← Change Problem</button>
            <button type="button" class="btn-primary" style="width:auto;" data-tj-next="3">Next: Check Chemical Option →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        treatmentState.step === 3
          ? `
        <section class="card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-bottom:0.85rem;">
            <h2 class="card-title" style="margin:0;">Step 3: Chemical Option (Only If Threshold Crossed)</h2>
            <span class="status-badge badge-attention">${escapeHtml(selected.verification_status)}</span>
          </div>
          <div class="ka-control-box is-chemical">
            <span class="status-badge badge-attention">⚠️ Chemical Control (Verify CIBRC)</span>
            <p>${escapeHtml(selected.chemical_control)}</p>
            <small class="ka-cibrc-reminder">
              Always check the latest CIBRC product label and local UAS/UAHS Package of Practices before buying or mixing chemicals.
            </small>
          </div>
          <div class="journey-nav-row" style="margin-top:1.15rem;">
            <button type="button" class="btn-secondary" data-tj-next="2">← Back to Organic Options</button>
            <button type="button" class="btn-primary" style="width:auto;" data-tj-next="4">Next: Verified Safety Instructions →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        treatmentState.step === 4
          ? `
        <section class="card">
          <h2 class="card-title">Step 4: Verified Safety Instructions</h2>
          <div class="tips-list-grid" style="margin-top:0.85rem;">
            <div class="tip-box">🧤 <strong>Protect Yourself:</strong> Wear gloves, mask, goggles, and full-sleeve clothes when mixing or spraying.</div>
            <div class="tip-box">⏳ <strong>Wait Before Harvest (PHI):</strong> Follow the safe waiting days printed on the bottle label before harvesting.</div>
            <div class="tip-box">🐝 <strong>Protect Bees:</strong> Do not spray insecticides during morning flowering hours; spray after 4:30 PM if essential.</div>
            <div class="tip-box">📋 <strong>Verify Locally:</strong> Status for this record is <strong>${escapeHtml(selected.verification_status)}</strong>. Confirm with your local KVK or Raitha Samparka Kendra.</div>
          </div>
          <div class="journey-nav-row" style="margin-top:1.15rem;">
            <button type="button" class="btn-secondary" data-tj-next="3">← Back to Chemical Check</button>
            <button type="button" class="btn-secondary" data-tj-next="1">Check Another Problem</button>
          </div>
        </section>
      `
          : ""
      }
    </div>
  `;

  container.querySelectorAll("[data-tj-step]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...treatmentState, step: Number(btn.dataset.tjStep) }));
  });
  container.querySelectorAll("[data-tj-rec]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...treatmentState, recordId: btn.dataset.tjRec, step: 2 }));
  });
  container.querySelectorAll("[data-tj-next]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...treatmentState, step: Number(btn.dataset.tjNext) }));
  });
  container.querySelector("#tj-open-full")?.addEventListener("click", onOpenExplorer);
}
