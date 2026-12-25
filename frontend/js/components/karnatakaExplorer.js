/**
 * Karnataka Crop Diseases, Pests & IPM Explorer Component.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function getVerificationBadgeClass(status) {
  const lower = String(status || "").toLowerCase();
  if (lower.includes("standard")) return "badge-optimal";
  if (lower.includes("advisory")) return "badge-info";
  return "badge-attention";
}

function zoneMatchesCrop(zoneText, ipmCropName) {
  const z = zoneText.toLowerCase();
  const c = ipmCropName.toLowerCase();
  if (c.includes("paddy")) return z.includes("paddy");
  if (c.includes("arecanut")) return z.includes("arecanut");
  if (c.includes("ragi")) return z.includes("ragi");
  if (c.includes("pigeonpea")) return z.includes("pigeonpea");
  if (c.includes("groundnut")) return z.includes("groundnut");
  if (c.includes("black pepper")) return z.includes("black pepper");
  if (c.includes("tomato") || c.includes("chilli")) return z.includes("tomato") || z.includes("chilli");
  return z.includes(c);
}

export function createInitialKarnatakaState() {
  return {
    selectedZone: "all",
    zoneSearch: "",
    activeZoneCropFilter: null, // zone object or null
    ipmSearch: "",
    cropFilter: "all",
    problemType: "all", // "all" | "Disease" | "Pest"
    verificationFilter: "all",
  };
}

export function renderKarnatakaExplorer(container, { dataset, filterState, onFilterChange }) {
  if (!dataset) {
    container.innerHTML = `
      <div class="skeleton-card" aria-busy="true">
        <div class="skeleton-line is-title"></div>
        <div class="skeleton-line"></div>
        <div class="skeleton-line is-short"></div>
      </div>
    `;
    return;
  }

  const { summary, zones, ipm_records: records, live_data_sources: sources } = dataset;
  const metrics = summary.metrics || {
    zones_count: zones.length,
    records_count: records.length,
    diseases_count: records.filter((r) => r.problem_type === "Disease").length,
    pests_count: records.filter((r) => r.problem_type === "Pest").length,
  };

  const uniqueCrops = Array.from(new Set(records.map((r) => r.crop)));
  const uniqueStatuses = Array.from(new Set(records.map((r) => r.verification_status)));

  // Filter Zones
  const zoneQ = filterState.zoneSearch.trim().toLowerCase();
  const filteredZones = zones.filter((z) => {
    const matchesSelect = filterState.selectedZone === "all" || z.zone === filterState.selectedZone;
    const matchesText =
      !zoneQ ||
      z.zone.toLowerCase().includes(zoneQ) ||
      z.zone_name.toLowerCase().includes(zoneQ) ||
      z.districts_taluks.toLowerCase().includes(zoneQ) ||
      z.major_crops_varieties.toLowerCase().includes(zoneQ);
    return matchesSelect && matchesText;
  });

  // Filter IPM Records
  const ipmQ = filterState.ipmSearch.trim().toLowerCase();
  const activeZoneObj = filterState.activeZoneCropFilter
    ? zones.find((z) => z.zone === filterState.activeZoneCropFilter)
    : null;

  const filteredRecords = records.filter((rec) => {
    const matchesCrop = filterState.cropFilter === "all" || rec.crop === filterState.cropFilter;
    const matchesType = filterState.problemType === "all" || rec.problem_type === filterState.problemType;
    const matchesStatus =
      filterState.verificationFilter === "all" || rec.verification_status === filterState.verificationFilter;
    const matchesZone = !activeZoneObj || zoneMatchesCrop(activeZoneObj.major_crops_varieties, rec.crop);
    const matchesSearch =
      !ipmQ ||
      rec.crop.toLowerCase().includes(ipmQ) ||
      rec.key_varieties.toLowerCase().includes(ipmQ) ||
      rec.problem_name.toLowerCase().includes(ipmQ) ||
      rec.organic_control.toLowerCase().includes(ipmQ) ||
      rec.chemical_control.toLowerCase().includes(ipmQ) ||
      rec.most_suggested_ipm.toLowerCase().includes(ipmQ);
    return matchesCrop && matchesType && matchesStatus && matchesZone && matchesSearch;
  });

  const activeElId = document.activeElement?.id || null;
  const selectionStart =
    activeElId === "ka-zone-search" || activeElId === "ka-ipm-search"
      ? document.activeElement.selectionStart
      : null;

  container.innerHTML = `
    <section class="ka-explorer" aria-label="Karnataka Pest, Disease and IPM Explorer">
      <!-- Header & Summary Metrics -->
      <div class="card ka-header-card">
        <div class="ka-header-top">
          <div>
            <div class="section-kicker">Karnataka NARP Zones · UAS / UAHS Reference</div>
            <h2 class="card-title" style="font-size:1.5rem;">${escapeHtml(summary.title)}</h2>
            <p style="color:var(--ink-secondary);margin:0;">${escapeHtml(summary.subtitle)}</p>
          </div>

          <div class="ka-metrics-grid">
            <div class="ka-metric-pill">
              <strong>${metrics.zones_count}</strong>
              <span>Agro-Climatic Zones</span>
            </div>
            <div class="ka-metric-pill">
              <strong>${metrics.records_count}</strong>
              <span>IPM Records</span>
            </div>
            <div class="ka-metric-pill">
              <strong>${metrics.diseases_count}</strong>
              <span>Diseases</span>
            </div>
            <div class="ka-metric-pill">
              <strong>${metrics.pests_count}</strong>
              <span>Pests</span>
            </div>
          </div>
        </div>

        <div class="ka-cibrc-banner" role="note">
          <strong>⚠️ CIBRC &amp; UAS/UAHS Verification Notice:</strong>
          <span>${escapeHtml(summary.publishing_note)}</span>
        </div>
      </div>

      <!-- 1. Agro-Climatic Zones & District/Taluk Explorer -->
      <section class="card" aria-label="Karnataka Agro-Climatic Zones">
        <div class="card-header">
          <div>
            <div class="section-kicker">Step 1 · Regional Crop Suitability</div>
            <h3 class="card-title">Filter by Agro-Climatic Zone / District / Taluk</h3>
          </div>
          ${
            activeZoneObj
              ? `<button type="button" id="ka-clear-zone-filter" class="btn-secondary">Showing ${escapeHtml(activeZoneObj.zone)} Crops ✕</button>`
              : `<span class="status-badge badge-optimal">All 10 NARP Zones</span>`
          }
        </div>

        <div class="ka-zone-controls">
          <div>
            <label class="field-label" for="ka-zone-select">Select NARP Zone</label>
            <select id="ka-zone-select" class="select-control">
              <option value="all" ${filterState.selectedZone === "all" ? "selected" : ""}>All 10 Agro-Climatic Zones</option>
              ${zones
                .map(
                  (z) =>
                    `<option value="${escapeHtml(z.zone)}" ${filterState.selectedZone === z.zone ? "selected" : ""}>${escapeHtml(z.zone)} — ${escapeHtml(z.zone_name)}</option>`
                )
                .join("")}
            </select>
          </div>
          <div>
            <label class="field-label" for="ka-zone-search">Search District, Taluk, or Crop</label>
            <input
              id="ka-zone-search"
              type="search"
              class="input-control"
              placeholder="e.g., Sagara, Shivamogga, Bidar, Udupi, Ragi..."
              value="${escapeHtml(filterState.zoneSearch)}"
            />
          </div>
        </div>

        <div class="ka-zones-grid">
          ${
            filteredZones.length === 0
              ? `<div class="empty-state" style="grid-column:1/-1;"><p>No Karnataka zones matched your district/taluk filter.</p></div>`
              : filteredZones
                  .map(
                    (z) => `
                  <article class="ka-zone-card ${filterState.activeZoneCropFilter === z.zone ? "is-selected" : ""}">
                    <div class="ka-zone-head">
                      <span class="status-badge badge-optimal">${escapeHtml(z.zone)}</span>
                      <button type="button" class="ka-zone-filter-btn" data-zone-filter="${escapeHtml(z.zone)}">
                        ${filterState.activeZoneCropFilter === z.zone ? "Filtering IPM ✓" : "Filter IPM Records →"}
                      </button>
                    </div>
                    <h4>${escapeHtml(z.zone_name)}</h4>
                    <p class="ka-zone-meta"><strong>Districts / Taluks:</strong> ${escapeHtml(z.districts_taluks)}</p>
                    <p class="ka-zone-meta"><strong>Major Crops &amp; Varieties:</strong> ${escapeHtml(z.major_crops_varieties)}</p>
                  </article>
                `
                  )
                  .join("")
          }
        </div>
      </section>

      <!-- 2. Disease & Pest IPM Search & Side-by-Side Cards -->
      <section class="card" aria-label="Disease and Pest IPM Explorer">
        <div class="card-header">
          <div>
            <div class="section-kicker">Step 2 · Side-by-Side IPM &amp; Verification Explorer</div>
            <h3 class="card-title">Crop Diseases, Pests &amp; Integrated Management (${filteredRecords.length} of ${records.length})</h3>
          </div>
          <button type="button" id="ka-reset-filters" class="btn-secondary">Reset Filters</button>
        </div>

        <div class="ka-ipm-filters">
          <div>
            <label class="field-label" for="ka-ipm-search">Search Crop, Variety, Disease, or Pest</label>
            <input
              id="ka-ipm-search"
              type="search"
              class="input-control"
              placeholder="e.g., Koleroga, BPH, GPU-101, Arecanut, Pod Borer..."
              value="${escapeHtml(filterState.ipmSearch)}"
            />
          </div>
          <div>
            <label class="field-label" for="ka-crop-filter">Filter by Crop</label>
            <select id="ka-crop-filter" class="select-control">
              <option value="all" ${filterState.cropFilter === "all" ? "selected" : ""}>All Crops (${records.length})</option>
              ${uniqueCrops
                .map(
                  (c) =>
                    `<option value="${escapeHtml(c)}" ${filterState.cropFilter === c ? "selected" : ""}>${escapeHtml(c)}</option>`
                )
                .join("")}
            </select>
          </div>
          <div>
            <span class="field-label">Problem Type</span>
            <div class="segmented" role="group" aria-label="Filter by problem type">
              ${["all", "Disease", "Pest"]
                .map(
                  (pt) => `
                <button
                  type="button"
                  class="seg-btn ${filterState.problemType === pt ? "is-active" : ""}"
                  data-problem-type="${pt}"
                >
                  ${pt === "all" ? "All" : pt}
                </button>
              `
                )
                .join("")}
            </div>
          </div>
        </div>

        <div class="ka-status-row">
          <span class="field-label" style="margin:0;">Verification Status:</span>
          <div class="chip-list" style="margin:0;" role="group" aria-label="Filter by verification status">
            <button type="button" class="chip-btn ${filterState.verificationFilter === "all" ? "is-active" : ""}" data-verif-filter="all">
              All Statuses
            </button>
            ${uniqueStatuses
              .map(
                (st) => `
              <button
                type="button"
                class="chip-btn ${filterState.verificationFilter === st ? "is-active" : ""}"
                data-verif-filter="${escapeHtml(st)}"
              >
                ${escapeHtml(st)}
              </button>
            `
              )
              .join("")}
          </div>
        </div>

        ${
          filteredRecords.length === 0
            ? `<div class="empty-state" style="margin-top:1rem;"><h3>No IPM Records Matched</h3><p>Try clearing the zone crop filter, problem type, or search keywords.</p></div>`
            : `
          <div class="ka-ipm-list">
            ${filteredRecords
              .map(
                (rec) => `
              <article class="ka-ipm-card">
                <div class="ka-ipm-card-head">
                  <div>
                    <div class="ka-ipm-badges">
                      <span class="status-badge badge-optimal">${escapeHtml(rec.crop)}</span>
                      <span class="status-badge ${rec.problem_type === "Disease" ? "badge-info" : "badge-attention"}">${escapeHtml(rec.problem_type)}</span>
                      <span class="status-badge ${getVerificationBadgeClass(rec.verification_status)}">${escapeHtml(rec.verification_status)}</span>
                    </div>
                    <h4 class="ka-problem-title">${escapeHtml(rec.problem_name)}</h4>
                    <p class="ka-varieties-line"><strong>Key Varieties:</strong> ${escapeHtml(rec.key_varieties)}</p>
                  </div>
                </div>

                <!-- Most Suggested Way (IPM) Highlighted First -->
                <div class="ka-ipm-primary">
                  <div class="ka-ipm-primary-label">🌿 Most Suggested IPM Way (Primary Approach)</div>
                  <p>${escapeHtml(rec.most_suggested_ipm)}</p>
                </div>

                <!-- Side-by-Side Organic vs Chemical Controls -->
                <div class="ka-compare-grid">
                  <div class="ka-control-box is-organic">
                    <div class="ka-control-head">
                      <span class="status-badge badge-optimal">Organic / Biological Control</span>
                    </div>
                    <p>${escapeHtml(rec.organic_control)}</p>
                  </div>

                  <div class="ka-control-box is-chemical">
                    <div class="ka-control-head">
                      <span class="status-badge badge-attention">⚠️ Chemical Control (Verify CIBRC)</span>
                    </div>
                    <p>${escapeHtml(rec.chemical_control)}</p>
                    <small class="ka-cibrc-reminder">
                      Verify current CIBRC label claims &amp; local UAS/UAHS Package of Practices before field application.
                    </small>
                  </div>
                </div>
              </article>
            `
              )
              .join("")}
          </div>
        `
        }
      </section>

      <!-- 3. Official Live Data Sources Footer -->
      <section class="card" aria-label="Official Karnataka and National Live Data Sources">
        <div class="card-header">
          <div>
            <div class="section-kicker">Official Portals &amp; Weather Advisories</div>
            <h3 class="card-title">Live Data Sources (UAS / UAHS / LRI / CIBRC / IMD)</h3>
          </div>
        </div>
        <div class="ka-sources-grid">
          ${sources
            .map(
              (src) => `
            <a class="ka-source-card" href="${escapeHtml(src.url)}" target="_blank" rel="noopener noreferrer">
              <div class="ka-source-top">
                <strong>${escapeHtml(src.institution)}</strong>
                <span class="ka-source-link">${escapeHtml(src.website)} ↗</span>
              </div>
              <p>${escapeHtml(src.data_available)}</p>
            </a>
          `
            )
            .join("")}
        </div>
      </section>
    </section>
  `;

  // Bind Events
  container.querySelector("#ka-zone-select")?.addEventListener("change", (e) => {
    onFilterChange({ ...filterState, selectedZone: e.target.value });
  });

  container.querySelector("#ka-zone-search")?.addEventListener("input", (e) => {
    onFilterChange({ ...filterState, zoneSearch: e.target.value });
  });

  container.querySelectorAll("[data-zone-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const z = btn.dataset.zoneFilter;
      onFilterChange({
        ...filterState,
        activeZoneCropFilter: filterState.activeZoneCropFilter === z ? null : z,
      });
    });
  });

  container.querySelector("#ka-clear-zone-filter")?.addEventListener("click", () => {
    onFilterChange({ ...filterState, activeZoneCropFilter: null });
  });

  container.querySelector("#ka-ipm-search")?.addEventListener("input", (e) => {
    onFilterChange({ ...filterState, ipmSearch: e.target.value });
  });

  container.querySelector("#ka-crop-filter")?.addEventListener("change", (e) => {
    onFilterChange({ ...filterState, cropFilter: e.target.value });
  });

  container.querySelectorAll("[data-problem-type]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onFilterChange({ ...filterState, problemType: btn.dataset.problemType });
    });
  });

  container.querySelectorAll("[data-verif-filter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onFilterChange({ ...filterState, verificationFilter: btn.dataset.verifFilter });
    });
  });

  container.querySelector("#ka-reset-filters")?.addEventListener("click", () => {
    onFilterChange(createInitialKarnatakaState());
  });

  if (activeElId === "ka-zone-search" || activeElId === "ka-ipm-search") {
    const restored = container.querySelector(`#${activeElId}`);
    if (restored) {
      restored.focus();
      if (selectionStart !== null) {
        restored.setSelectionRange(selectionStart, selectionStart);
      }
    }
  }
}
