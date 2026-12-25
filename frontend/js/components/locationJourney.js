/**
 * Guided Location Journey:
 * 1. Select district -> 2. Select taluk -> 3. View suitable crops -> 4. View relevant advisories.
 */

import { KARNATAKA_DISTRICTS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function zoneMatchesCrop(zoneCropsText, recCrop) {
  const z = zoneCropsText.toLowerCase();
  const c = recCrop.toLowerCase();
  if (c.includes("paddy")) return z.includes("paddy");
  if (c.includes("arecanut")) return z.includes("arecanut");
  if (c.includes("ragi")) return z.includes("ragi");
  if (c.includes("pigeonpea")) return z.includes("pigeonpea");
  if (c.includes("groundnut")) return z.includes("groundnut");
  if (c.includes("black pepper")) return z.includes("black pepper");
  if (c.includes("tomato") || c.includes("chilli")) return z.includes("tomato") || z.includes("chilli");
  return z.includes(c);
}

export function createInitialLocationState(farmProfile) {
  const dist = farmProfile?.district || "Shivamogga";
  const distObj = KARNATAKA_DISTRICTS.find((d) => d.district === dist) || KARNATAKA_DISTRICTS[0];
  return {
    step: 1,
    district: distObj.district,
    taluk: farmProfile?.taluk || distObj.taluks[0] || "",
  };
}

export function renderLocationJourney(container, { dataset, locState, bilingual, onChange, onDiagnose }) {
  const distObj = KARNATAKA_DISTRICTS.find((d) => d.district === locState.district) || KARNATAKA_DISTRICTS[0];
  const zoneObj = (dataset?.zones || []).find((z) => z.zone === distObj.zone);
  const matchingAdvisories = zoneObj
    ? (dataset?.ipm_records || []).filter((r) => zoneMatchesCrop(zoneObj.major_crops_varieties, r.crop))
    : [];

  const steps = [
    { num: 1, label: "1. District" },
    { num: 2, label: "2. Taluk" },
    { num: 3, label: "3. Suitable Crops" },
    { num: 4, label: "4. Local Advisories" },
  ];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">${bilingual ? "ಜಿಲ್ಲೆ ಮತ್ತು ತಾಲೂಕು ಮಾರ್ಗದರ್ಶಿ · Location Journey" : "Explore My Region · District & Taluk"}</span>
          <h1 class="page-title">${bilingual ? "ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ತಾಲೂಕಿನ ಬೆಳೆಗಳು" : "Find Crops & Advisories for Your Region"}</h1>
          <p class="page-subtitle">Pick your District and Taluk to see your Karnataka Agro-Climatic Zone and suited crops.</p>
        </div>
      </div>

      <div class="stepper-bar" role="tablist" aria-label="Location journey steps">
        ${steps
          .map(
            (st) => `
          <button
            type="button"
            class="stepper-item ${locState.step === st.num ? "is-active" : locState.step > st.num ? "is-done" : ""}"
            data-lj-step="${st.num}"
          >
            ${escapeHtml(st.label)}
          </button>
        `
          )
          .join("")}
      </div>

      ${
        locState.step === 1
          ? `
        <section class="card">
          <h2 class="card-title">Step 1: Select Your District (ಜಿಲ್ಲೆ)</h2>
          <div class="form-group" style="max-width:440px;margin-top:0.75rem;">
            <label class="field-label" for="lj-district-select">Karnataka District</label>
            <select id="lj-district-select" class="select-control">
              ${KARNATAKA_DISTRICTS.map(
                (d) =>
                  `<option value="${escapeHtml(d.district)}" ${d.district === distObj.district ? "selected" : ""}>${escapeHtml(
                    bilingual ? `${d.district} (${d.district_kn})` : d.district
                  )} — ${escapeHtml(d.zone)}</option>`
              ).join("")}
            </select>
          </div>
          <div class="journey-nav-row">
            <span></span>
            <button type="button" class="btn-primary" style="width:auto;" data-lj-next="2">Next: Select Taluk →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        locState.step === 2
          ? `
        <section class="card">
          <h2 class="card-title">Step 2: Select Your Taluk in ${escapeHtml(distObj.district)}</h2>
          <div class="chip-list" style="margin:0.85rem 0 1.25rem;">
            ${distObj.taluks
              .map(
                (t) => `
              <button type="button" class="chip-btn ${locState.taluk === t ? "is-active" : ""}" data-lj-taluk="${escapeHtml(t)}">
                ${escapeHtml(t)}
              </button>
            `
              )
              .join("")}
          </div>
          <div class="journey-nav-row">
            <button type="button" class="btn-secondary" data-lj-next="1">← Change District</button>
            <button type="button" class="btn-primary" style="width:auto;" data-lj-next="3">Next: View Suitable Crops →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        locState.step === 3
          ? `
        <section class="card">
          <h2 class="card-title">Step 3: Suitable Crops for ${escapeHtml(locState.taluk || distObj.district)}, ${escapeHtml(distObj.district)}</h2>
          ${
            zoneObj
              ? `
            <div class="meta-grid" style="margin:0.85rem 0 1.25rem;">
              <div class="meta-cell">
                <strong>Agro-Climatic Zone</strong>
                ${escapeHtml(zoneObj.zone)} — ${escapeHtml(zoneObj.zone_name)}
              </div>
              <div class="meta-cell">
                <strong>Recommended Crops &amp; Varieties</strong>
                ${escapeHtml(zoneObj.major_crops_varieties)}
              </div>
            </div>
          `
              : `<p>Zone details loading...</p>`
          }
          <div class="journey-nav-row">
            <button type="button" class="btn-secondary" data-lj-next="2">← Change Taluk</button>
            <button type="button" class="btn-primary" style="width:auto;" data-lj-next="4">Next: View Relevant Advisories →</button>
          </div>
        </section>
      `
          : ""
      }

      ${
        locState.step === 4
          ? `
        <section class="card">
          <div class="card-header">
            <div>
              <div class="section-kicker">${escapeHtml(distObj.district)} · ${escapeHtml(zoneObj?.zone_name || distObj.zone)}</div>
              <h2 class="card-title">Step 4: Relevant Pest &amp; Disease Advisories (${matchingAdvisories.length})</h2>
            </div>
            <button type="button" class="btn-primary" style="width:auto;" id="lj-open-diagnose">Start Crop Diagnosis →</button>
          </div>

          <div class="ka-ipm-list" style="margin-top:0;">
            ${matchingAdvisories
              .map(
                (rec) => `
              <article class="ka-ipm-card">
                <div class="ka-ipm-badges">
                  <span class="status-badge badge-optimal">${escapeHtml(rec.crop)}</span>
                  <span class="status-badge ${rec.problem_type === "Disease" ? "badge-info" : "badge-attention"}">${escapeHtml(rec.problem_type)}</span>
                  <span class="status-badge badge-attention">${escapeHtml(rec.verification_status)}</span>
                </div>
                <h3 style="font-size:1rem;margin-bottom:0.25rem;">${escapeHtml(rec.problem_name)}</h3>
                <p style="font-size:0.88rem;margin-bottom:0.3rem;"><strong>Suggested IPM:</strong> ${escapeHtml(rec.most_suggested_ipm)}</p>
                <p style="font-size:0.85rem;color:var(--ink-secondary);margin:0;"><strong>Organic Care:</strong> ${escapeHtml(rec.organic_control)}</p>
              </article>
            `
              )
              .join("")}
          </div>

          <div class="journey-nav-row" style="margin-top:1.15rem;">
            <button type="button" class="btn-secondary" data-lj-next="3">← Back to Suitable Crops</button>
            <button type="button" class="btn-secondary" data-lj-next="1">Pick Another District</button>
          </div>
        </section>
      `
          : ""
      }
    </div>
  `;

  container.querySelectorAll("[data-lj-step]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...locState, step: Number(btn.dataset.ljStep) }));
  });

  container.querySelector("#lj-district-select")?.addEventListener("change", (e) => {
    const nextDist = KARNATAKA_DISTRICTS.find((d) => d.district === e.target.value) || KARNATAKA_DISTRICTS[0];
    onChange({ ...locState, district: nextDist.district, taluk: nextDist.taluks[0] || "" });
  });

  container.querySelectorAll("[data-lj-taluk]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...locState, taluk: btn.dataset.ljTaluk }));
  });

  container.querySelectorAll("[data-lj-next]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...locState, step: Number(btn.dataset.ljNext) }));
  });

  container.querySelector("#lj-open-diagnose")?.addEventListener("click", onDiagnose);
}
