/**
 * Guided Crop Journey:
 * Step 1: Select crop -> Step 2: Select variety -> Step 3: View cultivation guide -> Step 4: View diseases & pests.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getCultivationTips(crop) {
  const [phMin, phMax] = crop.optimal_ph || [6.0, 7.2];
  return [
    `Ideal Soil pH: ${phMin.toFixed(1)} to ${phMax.toFixed(1)} for healthy root nutrient uptake.`,
    "Organic Foundation: Mix well-decomposed farmyard manure or vermicompost with Trichoderma before planting or during basin enrichment.",
    "Water & Drainage: Avoid stagnant water around stems; keep soil evenly moist and mulch rows to protect helpful microbes.",
    "Crop Protection Habit: Check 15–20 plants every week before spraying anything—start with traps and Neem sprays first.",
  ];
}

function matchKarnatakaRecords(cropName, records) {
  const q = cropName.toLowerCase();
  return (records || []).filter((r) => {
    const rc = r.crop.toLowerCase();
    if (q.includes("paddy") && rc.includes("paddy")) return true;
    if (q.includes("arecanut") && rc.includes("arecanut")) return true;
    if ((q.includes("tomato") || q.includes("chilli")) && (rc.includes("tomato") || rc.includes("chilli"))) return true;
    if (q.includes("pulse") && rc.includes("pigeonpea")) return true;
    return rc.includes(q) || q.includes(rc);
  });
}

export function createInitialCropJourneyState(catalog) {
  const first = (catalog?.crops || [])[0];
  return {
    step: 1,
    cropId: first?.id || "paddy",
    variety: "",
  };
}

export function renderCropsJourney(container, { catalog, karnatakaDataset, journeyState, farmProfile, bilingual, onChange, onDiagnoseCrop }) {
  if (!catalog) return;

  const crops = catalog.crops.filter((c) => c.id !== "custom");
  const selectedCrop = crops.find((c) => c.id === journeyState.cropId) || crops[0];
  const varieties = selectedCrop.varieties || [];
  const savedMainCrops = farmProfile?.mainCrops || [];
  const kaMatches = matchKarnatakaRecords(selectedCrop.name, karnatakaDataset?.ipm_records || []);
  const steps = [
    { num: 1, label: bilingual ? "1. ಬೆಳೆ ಆಯ್ಕೆ (Crop)" : "1. Select Crop" },
    { num: 2, label: bilingual ? "2. ತಳಿ ಆಯ್ಕೆ (Variety)" : "2. Select Variety" },
    { num: 3, label: bilingual ? "3. ಬೇಸಾಯ ಮಾರ್ಗದರ್ಶಿ (Guide)" : "3. Cultivation Guide" },
    { num: 4, label: bilingual ? "4. ಕೀಟ ಮತ್ತು ರೋಗಗಳು (Pests)" : "4. Diseases & Pests" },
  ];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">${bilingual ? "ಹಂತ-ಹಂತದ ಬೆಳೆ ಮಾರ್ಗದರ್ಶಿ · Crop Journey" : "Guided Crop Journey · 4 Simple Steps"}</span>
          <h1 class="page-title">${bilingual ? "ಬೆಳೆ, ತಳಿ ಮತ್ತು ರೋಗಗಳ ಮಾಹಿತಿ (Crops)" : "Explore Crops, Varieties & Care"}</h1>
          <p class="page-subtitle">Follow the 4 quick steps below—no complicated tables.</p>
        </div>
      </div>

      <!-- Step Indicator -->
      <div class="stepper-bar" role="tablist" aria-label="Crop journey steps">
        ${steps
          .map(
            (st) => `
          <button
            type="button"
            class="stepper-item ${journeyState.step === st.num ? "is-active" : journeyState.step > st.num ? "is-done" : ""}"
            data-cj-step="${st.num}"
          >
            ${escapeHtml(st.label)}
          </button>
        `
          )
          .join("")}
      </div>

      <!-- Step 1: Select Crop -->
      ${
        journeyState.step === 1
          ? `
        <section class="card">
          <h2 class="card-title">Step 1: Which crop are you growing?</h2>
          <p style="color:var(--ink-secondary);margin-bottom:1rem;">Tap a crop card to continue. Your saved farm crops are marked with ★.</p>
          <div class="crop-pick-grid">
            ${crops
              .map((c) => {
                const isSaved = savedMainCrops.includes(c.name);
                const isSel = c.id === selectedCrop.id;
                return `
                  <button
                    type="button"
                    class="crop-pick-card ${isSel ? "is-selected" : ""}"
                    data-cj-crop="${escapeHtml(c.id)}"
                  >
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;">
                      <strong>${escapeHtml(bilingual ? `${c.name} — ${c.local_name}` : c.name)}</strong>
                      ${isSaved ? `<span class="status-badge badge-optimal">★ My Crop</span>` : ""}
                    </div>
                    <span>${escapeHtml(c.varieties?.length || 0)} varieties · ${escapeHtml(c.issues?.length || 0)} key problems</span>
                  </button>
                `;
              })
              .join("")}
          </div>
          <div class="journey-nav-row">
            <span></span>
            <button type="button" class="btn-primary" style="width:auto;" data-cj-next="2">Next: Select Variety →</button>
          </div>
        </section>
      `
          : ""
      }

      <!-- Step 2: Select Variety -->
      ${
        journeyState.step === 2
          ? `
        <section class="card">
          <h2 class="card-title">Step 2: Choose a variety for ${escapeHtml(selectedCrop.name)}</h2>
          <p style="color:var(--ink-secondary);margin-bottom:1rem;">Tap a popular variety (or keep Standard / Local Variety).</p>
          <div class="chip-list" style="margin-bottom:1.25rem;">
            <button type="button" class="chip-btn ${!journeyState.variety ? "is-active" : ""}" data-cj-variety="">
              Standard / Local Variety
            </button>
            ${varieties
              .map(
                (v) => `
              <button type="button" class="chip-btn ${journeyState.variety === v ? "is-active" : ""}" data-cj-variety="${escapeHtml(v)}">
                ${escapeHtml(v)}
              </button>
            `
              )
              .join("")}
          </div>
          <div class="meta-cell" style="margin-bottom:1rem;">
            <strong>Selected Crop &amp; Variety</strong>
            ${escapeHtml(selectedCrop.name)}${journeyState.variety ? ` · ${escapeHtml(journeyState.variety)}` : " · Standard / Local"}
            <div style="font-size:0.8rem;color:var(--ink-secondary);margin-top:0.2rem;">Scientific name: <em>${escapeHtml(selectedCrop.scientific_name)}</em></div>
          </div>
          <div class="journey-nav-row">
            <button type="button" class="btn-secondary" data-cj-next="1">← Back to Crops</button>
            <button type="button" class="btn-primary" style="width:auto;" data-cj-next="3">Next: View Cultivation Guide →</button>
          </div>
        </section>
      `
          : ""
      }

      <!-- Step 3: View Cultivation Guide -->
      ${
        journeyState.step === 3
          ? `
        <section class="card">
          <h2 class="card-title">Step 3: Cultivation &amp; Soil Care Guide — ${escapeHtml(selectedCrop.name)}</h2>
          <p style="color:var(--ink-secondary);margin-bottom:1rem;">
            Variety: <strong>${escapeHtml(journeyState.variety || "Standard / Local")}</strong>
          </p>
          <div class="tips-list-grid">
            ${getCultivationTips(selectedCrop)
              .map((tip) => `<div class="tip-box">🌱 ${escapeHtml(tip)}</div>`)
              .join("")}
          </div>
          <div class="journey-nav-row">
            <button type="button" class="btn-secondary" data-cj-next="2">← Change Variety</button>
            <button type="button" class="btn-primary" style="width:auto;" data-cj-next="4">Next: View Diseases &amp; Pests →</button>
          </div>
        </section>
      `
          : ""
      }

      <!-- Step 4: View Diseases & Pests -->
      ${
        journeyState.step === 4
          ? `
        <section class="card">
          <div class="card-header">
            <div>
              <div class="section-kicker">Step 4 · Crop Protection</div>
              <h2 class="card-title">Common Diseases &amp; Pests for ${escapeHtml(selectedCrop.name)}</h2>
            </div>
            <button type="button" class="btn-primary" style="width:auto;" id="cj-go-diagnose">
              Diagnose This Crop →
            </button>
          </div>

          <div class="crop-issues-grid">
            ${selectedCrop.issues
              .map(
                (issue) => `
              <article class="crop-issue-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.35rem;">
                  <h3 style="margin:0;font-size:1rem;">${escapeHtml(issue.name)}</h3>
                  <span class="status-badge badge-info">${escapeHtml(issue.type.replace("_", " "))}</span>
                </div>
                <p style="font-size:0.87rem;color:var(--ink-secondary);margin-bottom:0.4rem;"><strong>Signs to look for:</strong> ${escapeHtml(issue.symptoms)}</p>
                <p style="font-size:0.83rem;margin:0;"><strong>When to act:</strong> ${escapeHtml(issue.etl)}</p>
              </article>
            `
              )
              .join("")}
          </div>

          ${
            kaMatches.length > 0
              ? `
            <div style="margin-top:1.25rem;">
              <h3 style="font-size:1rem;margin-bottom:0.65rem;">Karnataka University / IPM Quick Notes</h3>
              <div class="ka-ipm-list" style="margin-top:0;">
                ${kaMatches
                  .map(
                    (rec) => `
                  <div class="ka-ipm-card">
                    <div class="ka-ipm-badges">
                      <span class="status-badge badge-optimal">${escapeHtml(rec.problem_name)}</span>
                      <span class="status-badge badge-attention">${escapeHtml(rec.verification_status)}</span>
                    </div>
                    <p style="font-size:0.88rem;margin-bottom:0.35rem;"><strong>Suggested IPM:</strong> ${escapeHtml(rec.most_suggested_ipm)}</p>
                    <p style="font-size:0.85rem;color:var(--ink-secondary);margin:0;"><strong>Organic Care:</strong> ${escapeHtml(rec.organic_control)}</p>
                  </div>
                `
                  )
                  .join("")}
              </div>
            </div>
          `
              : ""
          }

          <div class="journey-nav-row" style="margin-top:1.25rem;">
            <button type="button" class="btn-secondary" data-cj-next="3">← Back to Cultivation Guide</button>
            <button type="button" class="btn-secondary" data-cj-next="1">Check Another Crop</button>
          </div>
        </section>
      `
          : ""
      }
    </div>
  `;

  container.querySelectorAll("[data-cj-step]").forEach((btn) => {
    btn.addEventListener("click", () => onChange({ ...journeyState, step: Number(btn.dataset.cjStep) }));
  });

  container.querySelectorAll("[data-cj-crop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onChange({ step: 2, cropId: btn.dataset.cjCrop, variety: "" });
    });
  });

  container.querySelectorAll("[data-cj-variety]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onChange({ ...journeyState, variety: btn.dataset.cjVariety });
    });
  });

  container.querySelectorAll("[data-cj-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onChange({ ...journeyState, step: Number(btn.dataset.cjNext) });
    });
  });

  container.querySelector("#cj-go-diagnose")?.addEventListener("click", () => {
    onDiagnoseCrop(selectedCrop.id, journeyState.variety);
  });
}
