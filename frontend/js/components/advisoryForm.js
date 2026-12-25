/**
 * Interactive Crop & Soil Advisory Input Form Component.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getPhBadge(ph) {
  if (ph < 5.5) return { text: "Acidic (<5.5)", cls: "badge-danger" };
  if (ph > 7.8) return { text: "Alkaline (>7.8)", cls: "badge-attention" };
  return { text: "Near Neutral", cls: "badge-optimal" };
}

function getOcBadge(oc) {
  if (oc < 0.5) return { text: "Low (<0.50%)", cls: "badge-danger" };
  if (oc <= 0.75) return { text: "Medium (0.50–0.75%)", cls: "badge-attention" };
  return { text: "High (>0.75%)", cls: "badge-optimal" };
}

export function createInitialFormState(catalog) {
  const firstCrop = catalog.crops[0];
  return {
    selectedSampleId: null,
    crop_id: firstCrop.id,
    custom_crop_name: "",
    crop_variety: "",
    custom_variety_mode: false,
    growth_stage: "vegetative",
    issue_id: firstCrop.issues[0]?.id || "",
    custom_issue_text: "",
    severity: "moderate",
    days_to_harvest: "",
    recent_pesticide: "",
    pollinators_active: false,
    soil: {
      ph: 6.5,
      soil_type: "loamy",
      organic_carbon: 0.62,
      nitrogen: "medium",
      phosphorus: "medium",
      potassium: "medium",
      drainage: "well_drained",
      salinity: "normal",
      notes: "",
    },
  };
}

export function renderAdvisoryForm(container, { catalog, state, bilingual, loading, onStateChange, onLoadSample, onSubmit }) {
  const activeCrop = catalog.crops.find((c) => c.id === state.crop_id) || catalog.crops[0];
  const phBadge = getPhBadge(Number(state.soil.ph));
  const ocBadge = getOcBadge(Number(state.soil.organic_carbon));

  container.innerHTML = `
    <section class="card" aria-label="Crop and Soil Advisory Input Form">
      <div class="card-header">
        <div>
          <div class="section-kicker">Step 1 · Field &amp; Soil Inputs</div>
          <h2 class="card-title">Crop &amp; Soil Advisory Form</h2>
        </div>
        <button type="button" id="btn-reset-form" class="btn-secondary" title="Reset form to defaults">Reset</button>
      </div>

      <!-- Load Sample Soil Report Strip -->
      <div class="sample-box">
        <div class="sample-box-title">🧪 Load Sample Soil Report (One-Click Demo)</div>
        <div class="sample-buttons">
          ${catalog.sample_soil_reports
            .map(
              (s) => `
              <button
                type="button"
                class="btn-sample ${state.selectedSampleId === s.id ? "is-selected" : ""}"
                data-sample-id="${escapeHtml(s.id)}"
              >
                <span>
                  <span class="sample-name">${escapeHtml(s.name)}</span>
                  <span class="sample-meta">${escapeHtml(s.summary)}</span>
                </span>
                <span class="sample-pill">${escapeHtml(s.badge)}</span>
              </button>
            `
            )
            .join("")}
        </div>
      </div>

      <form id="advisory-form" novalidate>
        <!-- Crop Selection -->
        <div class="form-row-2">
          <div class="form-group">
            <label class="field-label" for="crop_id">Crop Type</label>
            <select id="crop_id" name="crop_id" class="select-control">
              ${catalog.crops
                .map((c) => {
                  const label = bilingual ? `${c.name} — ${c.local_name}` : c.name;
                  return `<option value="${escapeHtml(c.id)}" ${c.id === state.crop_id ? "selected" : ""}>${escapeHtml(label)}</option>`;
                })
                .join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="field-label" for="growth_stage">Growth Stage</label>
            <select id="growth_stage" name="growth_stage" class="select-control">
              ${catalog.growth_stages
                .map((g) => {
                  const label = bilingual ? g.local_label : g.label;
                  return `<option value="${escapeHtml(g.id)}" ${g.id === state.growth_stage ? "selected" : ""}>${escapeHtml(label)}</option>`;
                })
                .join("")}
            </select>
          </div>
        </div>

        ${
          state.crop_id === "custom"
            ? `
          <div class="form-row-2">
            <div class="form-group">
              <label class="field-label" for="custom_crop_name">Custom Crop Name</label>
              <input
                id="custom_crop_name"
                type="text"
                class="input-control"
                placeholder="e.g., Brinjal, Okra, Groundnut, Banana"
                value="${escapeHtml(state.custom_crop_name)}"
                required
              />
            </div>
            <div class="form-group">
              <label class="field-label" for="crop_variety_input">Crop Variety (Optional)</label>
              <input
                id="crop_variety_input"
                type="text"
                class="input-control"
                placeholder="e.g., Local, Hybrid"
                value="${escapeHtml(state.crop_variety)}"
              />
            </div>
          </div>
        `
            : `
          <div class="form-group">
            <label class="field-label" for="crop_variety">Crop Variety (Optional)</label>
            <select id="crop_variety" name="crop_variety" class="select-control">
              <option value="" ${!state.custom_variety_mode && !state.crop_variety ? "selected" : ""}>Standard / Unspecified Variety</option>
              ${(activeCrop.varieties || [])
                .map(
                  (v) =>
                    `<option value="${escapeHtml(v)}" ${!state.custom_variety_mode && state.crop_variety === v ? "selected" : ""}>${escapeHtml(v)}</option>`
                )
                .join("")}
              <option value="__other__" ${state.custom_variety_mode ? "selected" : ""}>+ Other / Enter Variety Name</option>
            </select>
            ${
              state.custom_variety_mode
                ? `
              <input
                id="crop_variety_input"
                type="text"
                class="input-control"
                style="margin-top:0.5rem;"
                placeholder="Enter variety name..."
                value="${escapeHtml(state.crop_variety)}"
              />
            `
                : ""
            }
          </div>
        `
        }

        <!-- Observed Issue / Quick-Select Pests & Symptoms -->
        <div class="form-group">
          <span class="field-label">Observed Pest, Disease, or Symptom (Quick-Select)</span>
          <div class="chip-list" role="group" aria-label="Common crop pests and diseases">
            ${activeCrop.issues
              .map(
                (issue) => `
              <button
                type="button"
                class="chip-btn ${state.issue_id === issue.id ? "is-active" : ""}"
                data-issue-id="${escapeHtml(issue.id)}"
              >
                ${escapeHtml(issue.name)}
              </button>
            `
              )
              .join("")}
            <button
              type="button"
              class="chip-btn ${state.issue_id === "__custom__" ? "is-active" : ""}"
              data-issue-id="__custom__"
            >
              + Other / Describe Symptom
            </button>
          </div>
          <label class="sr-only" for="custom_issue_text">Observed symptoms or notes</label>
          <textarea
            id="custom_issue_text"
            class="textarea-control"
            placeholder="Optional: describe leaf spots, curling, insects seen, or affected plant part..."
          >${escapeHtml(state.custom_issue_text)}</textarea>
          ${
            activeCrop.issues.find((i) => i.id === state.issue_id)
              ? `<span class="field-hint">Typical sign: ${escapeHtml(
                  activeCrop.issues.find((i) => i.id === state.issue_id).symptoms
                )}</span>`
              : ""
          }
        </div>

        <!-- Severity Level -->
        <div class="form-group">
          <span class="field-label">Infestation Severity Level</span>
          <div class="segmented segmented-4" role="group" aria-label="Severity level">
            ${["low", "moderate", "high", "critical"]
              .map(
                (lvl) => `
              <button
                type="button"
                class="seg-btn ${state.severity === lvl ? "is-active" : ""}"
                data-severity="${lvl}"
                data-value="${lvl}"
              >
                ${lvl.charAt(0).toUpperCase() + lvl.slice(1)}
              </button>
            `
              )
              .join("")}
          </div>
          <span class="field-hint">Low (&lt;10% plants) · Moderate (10–30%) · High (&gt;30%) · Critical (Outbreak)</span>
        </div>

        <!-- Safety & Rotation Context -->
        <div class="form-row-2">
          <div class="form-group">
            <label class="field-label" for="days_to_harvest">Days to Expected Harvest</label>
            <input
              id="days_to_harvest"
              type="number"
              min="0"
              max="365"
              class="input-control"
              placeholder="e.g., 14 (optional)"
              value="${escapeHtml(state.days_to_harvest)}"
            />
            <span class="field-hint">Used for Pre-Harvest Interval (PHI) safety check.</span>
          </div>

          <div class="form-group">
            <label class="field-label" for="recent_pesticide">Recent Spray (Last 15 Days)</label>
            <input
              id="recent_pesticide"
              type="text"
              class="input-control"
              placeholder="e.g., Imidacloprid, Neem, None"
              value="${escapeHtml(state.recent_pesticide)}"
            />
            <span class="field-hint">Checks resistance rotation groups.</span>
          </div>
        </div>

        <label class="checkbox-row">
          <input id="pollinators_active" type="checkbox" ${state.pollinators_active || state.growth_stage === "flowering" ? "checked" : ""} />
          <span><strong>Bees / Pollinators Active</strong> (or field near hives / flowering stage)</span>
        </label>

        <!-- Soil Test Report Parameters -->
        <fieldset class="form-fieldset">
          <legend>🪨 Soil Test Report Parameters</legend>

          <div class="form-group">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.35rem;">
              <label class="field-label" for="soil_ph" style="margin:0;">Soil pH (Acidity / Alkalinity)</label>
              <span class="status-badge ${phBadge.cls}" id="ph-live-badge">${phBadge.text}</span>
            </div>
            <div class="ph-slider-wrap">
              <input id="soil_ph_range" type="range" min="3.5" max="9.5" step="0.1" value="${escapeHtml(state.soil.ph)}" aria-label="Soil pH slider" />
              <input id="soil_ph" type="number" min="3.5" max="9.5" step="0.1" class="input-control ph-number-input" value="${escapeHtml(state.soil.ph)}" />
            </div>
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="field-label" for="soil_type">Soil Type</label>
              <select id="soil_type" class="select-control">
                ${catalog.soil_types
                  .map((st) => {
                    const label = bilingual ? `${st.label} (${st.local_label})` : st.label;
                    return `<option value="${escapeHtml(st.id)}" ${st.id === state.soil.soil_type ? "selected" : ""}>${escapeHtml(label)}</option>`;
                  })
                  .join("")}
              </select>
            </div>

            <div class="form-group">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.35rem;">
                <label class="field-label" for="organic_carbon" style="margin:0;">Organic Carbon %</label>
                <span class="status-badge ${ocBadge.cls}" id="oc-live-badge">${ocBadge.text}</span>
              </div>
              <input
                id="organic_carbon"
                type="number"
                min="0.05"
                max="4.0"
                step="0.01"
                class="input-control"
                value="${escapeHtml(state.soil.organic_carbon)}"
              />
            </div>
          </div>

          <!-- NPK Levels -->
          <div class="form-row-3">
            ${[
              { key: "nitrogen", label: "Nitrogen (N)" },
              { key: "phosphorus", label: "Phosphorus (P)" },
              { key: "potassium", label: "Potassium (K)" },
            ]
              .map(
                (nut) => `
              <div class="form-group">
                <span class="field-label">${nut.label}</span>
                <div class="segmented" role="group" aria-label="${nut.label}">
                  ${["low", "medium", "high"]
                    .map(
                      (lvl) => `
                    <button
                      type="button"
                      class="seg-btn ${state.soil[nut.key] === lvl ? "is-active" : ""}"
                      data-npk-key="${nut.key}"
                      data-npk-val="${lvl}"
                    >
                      ${lvl.charAt(0).toUpperCase()}
                    </button>
                  `
                    )
                    .join("")}
                </div>
              </div>
            `
              )
              .join("")}
          </div>

          <div class="form-row-2">
            <div class="form-group">
              <label class="field-label" for="drainage">Moisture &amp; Drainage</label>
              <select id="drainage" class="select-control">
                <option value="well_drained" ${state.soil.drainage === "well_drained" ? "selected" : ""}>Well-Drained (Optimal)</option>
                <option value="waterlogged" ${state.soil.drainage === "waterlogged" ? "selected" : ""}>Waterlogged / Poor Drainage</option>
                <option value="drought_prone" ${state.soil.drainage === "drought_prone" ? "selected" : ""}>Dry / Rapidly Draining</option>
              </select>
            </div>

            <div class="form-group">
              <label class="field-label" for="salinity">Soil Salinity / EC</label>
              <select id="salinity" class="select-control">
                <option value="normal" ${state.soil.salinity === "normal" ? "selected" : ""}>Normal (&lt;1 dS/m)</option>
                <option value="slightly_saline" ${state.soil.salinity === "slightly_saline" ? "selected" : ""}>Slightly Saline (1–2 dS/m)</option>
                <option value="high_salinity" ${state.soil.salinity === "high_salinity" ? "selected" : ""}>High Salinity (&gt;2 dS/m)</option>
              </select>
            </div>
          </div>

          <div class="form-group" style="margin-bottom:0;">
            <label class="field-label" for="soil_notes">Optional Soil / Field Notes</label>
            <input
              id="soil_notes"
              type="text"
              class="input-control"
              placeholder="e.g., crusting surface, hardpan, recent compost applied"
              value="${escapeHtml(state.soil.notes)}"
            />
          </div>
        </fieldset>

        <button type="submit" id="btn-generate-advisory" class="btn-primary" ${loading ? "disabled" : ""}>
          ${loading ? "Generating Soil &amp; IPM Advisory..." : "🌿 Generate Organic &amp; Safe Advisory"}
        </button>
      </form>
    </section>
  `;

  // Bind Sample Loaders
  container.querySelectorAll("[data-sample-id]").forEach((btn) => {
    btn.addEventListener("click", () => onLoadSample(btn.dataset.sampleId));
  });

  // Reset
  container.querySelector("#btn-reset-form").addEventListener("click", () => {
    onStateChange(createInitialFormState(catalog), { reRender: true });
  });

  // Crop select
  container.querySelector("#crop_id").addEventListener("change", (e) => {
    const cropId = e.target.value;
    const nextCrop = catalog.crops.find((c) => c.id === cropId) || catalog.crops[0];
    onStateChange(
      {
        ...state,
        selectedSampleId: null,
        crop_id: cropId,
        crop_variety: "",
        custom_variety_mode: false,
        issue_id: nextCrop.issues[0]?.id || "__custom__",
      },
      { reRender: true }
    );
  });

  const varietySelect = container.querySelector("#crop_variety");
  if (varietySelect) {
    varietySelect.addEventListener("change", (e) => {
      if (e.target.value === "__other__") {
        onStateChange(
          { ...state, custom_variety_mode: true, crop_variety: "" },
          { reRender: true }
        );
      } else {
        onStateChange(
          { ...state, custom_variety_mode: false, crop_variety: e.target.value },
          { reRender: false }
        );
      }
    });
  }

  const varietyInput = container.querySelector("#crop_variety_input");
  if (varietyInput) {
    varietyInput.addEventListener("input", (e) => {
      onStateChange({ ...state, crop_variety: e.target.value }, { reRender: false });
    });
  }

  // Growth stage
  container.querySelector("#growth_stage").addEventListener("change", (e) => {
    onStateChange(
      {
        ...state,
        growth_stage: e.target.value,
        pollinators_active: e.target.value === "flowering" ? true : state.pollinators_active,
      },
      { reRender: true }
    );
  });

  const customCropInput = container.querySelector("#custom_crop_name");
  if (customCropInput) {
    customCropInput.addEventListener("input", (e) => {
      onStateChange({ ...state, custom_crop_name: e.target.value }, { reRender: false });
    });
  }

  // Quick-select issue chips
  container.querySelectorAll("[data-issue-id]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onStateChange({ ...state, issue_id: btn.dataset.issueId }, { reRender: true });
    });
  });

  container.querySelector("#custom_issue_text").addEventListener("input", (e) => {
    onStateChange({ ...state, custom_issue_text: e.target.value }, { reRender: false });
  });

  // Severity segmented buttons
  container.querySelectorAll("[data-severity]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onStateChange({ ...state, severity: btn.dataset.severity }, { reRender: true });
    });
  });

  container.querySelector("#days_to_harvest").addEventListener("input", (e) => {
    onStateChange({ ...state, days_to_harvest: e.target.value }, { reRender: false });
  });

  container.querySelector("#recent_pesticide").addEventListener("input", (e) => {
    onStateChange({ ...state, recent_pesticide: e.target.value }, { reRender: false });
  });

  container.querySelector("#pollinators_active").addEventListener("change", (e) => {
    onStateChange({ ...state, pollinators_active: e.target.checked }, { reRender: false });
  });

  // Soil pH sync (without full re-render on drag!)
  const phRange = container.querySelector("#soil_ph_range");
  const phInput = container.querySelector("#soil_ph");
  const phBadgeEl = container.querySelector("#ph-live-badge");
  const syncPh = (raw) => {
    const val = Math.min(9.5, Math.max(3.5, parseFloat(raw) || 6.5));
    phRange.value = val;
    phInput.value = val;
    const b = getPhBadge(val);
    phBadgeEl.className = `status-badge ${b.cls}`;
    phBadgeEl.textContent = b.text;
    onStateChange({ ...state, selectedSampleId: null, soil: { ...state.soil, ph: val } }, { reRender: false });
  };
  phRange.addEventListener("input", (e) => syncPh(e.target.value));
  phInput.addEventListener("input", (e) => syncPh(e.target.value));

  // Soil OC live badge
  const ocInput = container.querySelector("#organic_carbon");
  const ocBadgeEl = container.querySelector("#oc-live-badge");
  ocInput.addEventListener("input", (e) => {
    const val = Math.max(0.05, parseFloat(e.target.value) || 0.5);
    const b = getOcBadge(val);
    ocBadgeEl.className = `status-badge ${b.cls}`;
    ocBadgeEl.textContent = b.text;
    onStateChange({ ...state, selectedSampleId: null, soil: { ...state.soil, organic_carbon: val } }, { reRender: false });
  });

  container.querySelector("#soil_type").addEventListener("change", (e) => {
    onStateChange({ ...state, soil: { ...state.soil, soil_type: e.target.value } }, { reRender: false });
  });

  container.querySelectorAll("[data-npk-key]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.npkKey;
      const v = btn.dataset.npkVal;
      onStateChange({ ...state, soil: { ...state.soil, [k]: v } }, { reRender: true });
    });
  });

  container.querySelector("#drainage").addEventListener("change", (e) => {
    onStateChange({ ...state, soil: { ...state.soil, drainage: e.target.value } }, { reRender: false });
  });

  container.querySelector("#salinity").addEventListener("change", (e) => {
    onStateChange({ ...state, soil: { ...state.soil, salinity: e.target.value } }, { reRender: false });
  });

  container.querySelector("#soil_notes").addEventListener("input", (e) => {
    onStateChange({ ...state, soil: { ...state.soil, notes: e.target.value } }, { reRender: false });
  });

  container.querySelector("#advisory-form").addEventListener("submit", (e) => {
    e.preventDefault();
    onSubmit();
  });
}
