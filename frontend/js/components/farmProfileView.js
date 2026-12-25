/**
 * Optional My Farm Profile Component (localStorage-backed, zero registration required).
 */

import { KARNATAKA_DISTRICTS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderFarmProfileView(container, { profile, catalog, bilingual, savedNotice, onSave, onClear }) {
  const selectedDistObj = KARNATAKA_DISTRICTS.find((d) => d.district === profile.district);
  const taluks = selectedDistObj ? selectedDistObj.taluks : [];
  const cropOptions = (catalog?.crops || []).filter((c) => c.id !== "custom");

  container.innerHTML = `
    <section class="card journey-card" aria-label="My Farm Profile">
      <div class="card-header">
        <div>
          <div class="section-kicker">${bilingual ? "ನನ್ನ ತೋಟದ ವಿವರ · Optional Personalization" : "Optional Personalization · No Sign-Up Required"}</div>
          <h2 class="card-title">${bilingual ? "ನನ್ನ ತೋಟದ ಪ್ರೊಫೈಲ್ (My Farm Profile)" : "My Farm Profile"}</h2>
          <p style="color:var(--ink-secondary);margin:0.25rem 0 0;">
            Save your district, taluk, and main crops on this device so AgroGuide shows relevant local crops and weather links automatically.
          </p>
        </div>
      </div>

      ${
        savedNotice
          ? `<div class="alert-item info" style="margin-bottom:1rem;"><span class="alert-title">✅ Profile Saved</span><span>Your farm preferences are active across Home, Crops, Weather, and Explore My Region.</span></div>`
          : ""
      }

      <form id="farm-profile-form">
        <div class="form-row-2">
          <div class="form-group">
            <label class="field-label" for="fp-district">District (ಜಿಲ್ಲೆ)</label>
            <select id="fp-district" class="select-control">
              <option value="">-- Select District (Optional) --</option>
              ${KARNATAKA_DISTRICTS.map(
                (d) =>
                  `<option value="${escapeHtml(d.district)}" ${profile.district === d.district ? "selected" : ""}>${escapeHtml(
                    bilingual ? `${d.district} (${d.district_kn})` : d.district
                  )}</option>`
              ).join("")}
            </select>
          </div>

          <div class="form-group">
            <label class="field-label" for="fp-taluk">Taluk (ತಾಲೂಕು)</label>
            <select id="fp-taluk" class="select-control" ${taluks.length === 0 ? "disabled" : ""}>
              <option value="">${taluks.length === 0 ? "Choose District First" : "-- Select Taluk --"}</option>
              ${taluks
                .map(
                  (t) => `<option value="${escapeHtml(t)}" ${profile.taluk === t ? "selected" : ""}>${escapeHtml(t)}</option>`
                )
                .join("")}
            </select>
          </div>
        </div>

        <div class="form-group">
          <span class="field-label">Main Crops Grown (ಮುಖ್ಯ ಬೆಳೆಗಳು — tap to select)</span>
          <div class="chip-list" role="group" aria-label="Select main crops">
            ${cropOptions
              .map((c) => {
                const active = (profile.mainCrops || []).includes(c.name);
                return `
                  <button
                    type="button"
                    class="chip-btn ${active ? "is-active" : ""}"
                    data-fp-crop="${escapeHtml(c.name)}"
                  >
                    ${escapeHtml(bilingual ? `${c.name} — ${c.local_name}` : c.name)}
                  </button>
                `;
              })
              .join("")}
          </div>
        </div>

        <div class="form-group">
          <span class="field-label">Preferred Language (ಭಾಷೆ)</span>
          <div class="segmented" style="grid-template-columns:1fr 1fr;max-width:420px;">
            <button type="button" class="seg-btn ${profile.preferredLanguage === "en" ? "is-active" : ""}" data-fp-lang="en">
              Plain English
            </button>
            <button type="button" class="seg-btn ${profile.preferredLanguage === "kn" ? "is-active" : ""}" data-fp-lang="kn">
              English + ಕನ್ನಡ
            </button>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:0.75rem;margin-top:1.25rem;">
          <button type="submit" class="btn-primary" style="width:auto;min-width:200px;">Save My Farm Profile</button>
          <button type="button" id="fp-clear-btn" class="btn-secondary">Clear Saved Profile</button>
        </div>
      </form>
    </section>
  `;

  let draft = { ...profile, mainCrops: [...(profile.mainCrops || [])] };

  container.querySelector("#fp-district").addEventListener("change", (e) => {
    draft.district = e.target.value;
    draft.taluk = "";
    renderFarmProfileView(container, {
      profile: draft,
      catalog,
      bilingual,
      savedNotice: false,
      onSave,
      onClear,
    });
  });

  container.querySelector("#fp-taluk").addEventListener("change", (e) => {
    draft.taluk = e.target.value;
  });

  container.querySelectorAll("[data-fp-crop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.fpCrop;
      if (draft.mainCrops.includes(name)) {
        draft.mainCrops = draft.mainCrops.filter((c) => c !== name);
      } else {
        draft.mainCrops = [...draft.mainCrops, name];
      }
      btn.classList.toggle("is-active");
    });
  });

  container.querySelectorAll("[data-fp-lang]").forEach((btn) => {
    btn.addEventListener("click", () => {
      draft.preferredLanguage = btn.dataset.fpLang;
      container.querySelectorAll("[data-fp-lang]").forEach((b) => {
        b.classList.toggle("is-active", b.dataset.fpLang === draft.preferredLanguage);
      });
    });
  });

  container.querySelector("#farm-profile-form").addEventListener("submit", (e) => {
    e.preventDefault();
    draft.taluk = container.querySelector("#fp-taluk").value;
    onSave(draft);
  });

  container.querySelector("#fp-clear-btn").addEventListener("click", () => {
    onClear();
  });
}
