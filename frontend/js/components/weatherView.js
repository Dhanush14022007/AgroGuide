/**
 * Farmer-Friendly Weather & Alerts View.
 */

import { KARNATAKA_DISTRICTS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderWeatherView(container, { bilingual, farmProfile, selectedDistrict, karnatakaDataset, onDistrictChange, onOpenProfile }) {
  const activeDist = selectedDistrict || farmProfile.district || "Shivamogga";
  const distObj = KARNATAKA_DISTRICTS.find((d) => d.district === activeDist) || KARNATAKA_DISTRICTS[0];
  const zoneInfo = (karnatakaDataset?.zones || []).find((z) => z.zone === distObj.zone);
  const sources = karnatakaDataset?.live_data_sources || [];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">${bilingual ? "ಹವಾಮಾನ ಮತ್ತು ಸಿಂಪಡಣೆ ಎಚ್ಚರಿಕೆ · Weather & Alerts" : "Weather & Alerts · Spray Timing Guide"}</span>
          <h1 class="page-title">${bilingual ? "ಹವಾಮಾನ ಮತ್ತು ಸುರಕ್ಷಿತ ಸಿಂಪಡಣೆ ಮಾರ್ಗದರ್ಶಿ" : "Weather & Spray Timing Alerts"}</h1>
          <p class="page-subtitle">
            Check official district weather advisories and practical field rules before spraying organic or chemical inputs.
          </p>
        </div>
        <button type="button" class="btn-secondary" id="weather-edit-profile">
          📍 ${escapeHtml(farmProfile.district ? `My Farm: ${farmProfile.district}` : "Save My District")}
        </button>
      </div>

      <!-- Region Context Card -->
      <section class="card">
        <div class="form-row-2" style="align-items:end;">
          <div class="form-group" style="margin-bottom:0;">
            <label class="field-label" for="weather-district-select">Check Zone &amp; Advisories for District</label>
            <select id="weather-district-select" class="select-control">
              ${KARNATAKA_DISTRICTS.map(
                (d) =>
                  `<option value="${escapeHtml(d.district)}" ${d.district === distObj.district ? "selected" : ""}>${escapeHtml(
                    bilingual ? `${d.district} (${d.district_kn})` : d.district
                  )} — ${escapeHtml(d.zone)}</option>`
              ).join("")}
            </select>
          </div>
          <div class="meta-cell">
            <strong>Agro-Climatic Zone</strong>
            ${
              zoneInfo
                ? `${escapeHtml(zoneInfo.zone)}: ${escapeHtml(zoneInfo.zone_name)} (${escapeHtml(zoneInfo.major_crops_varieties)})`
                : escapeHtml(distObj.zone)
            }
          </div>
        </div>
      </section>

      <!-- Practical Spray & Weather Guardrails -->
      <section class="card">
        <div class="card-header">
          <div>
            <div class="section-kicker">Field Spray Timing Rules</div>
            <h2 class="card-title">When Is It Safe to Spray?</h2>
          </div>
        </div>

        <div class="weather-tips-grid">
          <div class="weather-tip-card is-good">
            <h3>🌤️ Best Spray Hours</h3>
            <p>Early morning (6:30–9:30 AM) for fungal preventive sprays, or late afternoon/evening (4:00–6:30 PM) for Neem, Bt, and bio-agents so sunlight doesn't degrade microbes.</p>
          </div>
          <div class="weather-tip-card is-warn">
            <h3>🌧️ Rain &amp; Monsoon Watch</h3>
            <p>Do not spray if rain is expected within 4–6 hours—spray washes off and pollutes streams. In Malnad/Coastal zones, complete pre-monsoon 1% Bordeaux / <em>Trichoderma</em> care before heavy rains.</p>
          </div>
          <div class="weather-tip-card is-warn">
            <h3>💨 Wind &amp; Midday Heat</h3>
            <p>Avoid spraying in strong wind (drift risk) or hot midday sun (leaf scorch from neem/oils and rapid droplet evaporation).</p>
          </div>
          <div class="weather-tip-card is-good">
            <h3>🐝 Bee &amp; Pollinator Safety</h3>
            <p>During flowering, honeybees actively forage from 7 AM to 3 PM. Keep sprays biological or apply strictly after sunset.</p>
          </div>
        </div>
      </section>

      <!-- Live Official Weather & Agromet Portals -->
      <section class="card">
        <div class="card-header">
          <div>
            <div class="section-kicker">Official Real-Time Portals</div>
            <h2 class="card-title">Check Live District Weather &amp; Pest Warnings</h2>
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
    </div>
  `;

  container.querySelector("#weather-district-select").addEventListener("change", (e) => {
    onDistrictChange(e.target.value);
  });

  container.querySelector("#weather-edit-profile").addEventListener("click", onOpenProfile);
}
