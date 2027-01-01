/**
 * Protected User Dashboard & Account Profile Management Component.
 */

import { updateAccountProfile } from "../authApi.js";
import { KARNATAKA_DISTRICTS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderUserDashboard(container, { dashboardData, currentUser, catalog, notice, error, onUpdateUser, onOpenVerify, onOpenSavedReport, onLogout, onGoHome }) {
  const user = dashboardData?.user || currentUser;
  if (!user) return;

  const recentAdvisories = dashboardData?.recent_advisories || [];
  const cropOptions = (catalog?.crops || []).filter((c) => c.id !== "custom");
  const selectedDistObj = KARNATAKA_DISTRICTS.find((d) => d.district === user.district);
  const taluks = selectedDistObj ? selectedDistObj.taluks : [];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">Protected Account · My AgroGuide Dashboard</span>
          <h1 class="page-title">Namaskara, ${escapeHtml(user.full_name)}!</h1>
          <p class="page-subtitle">Manage your verified contact details, farm preferences, and saved advisory reports.</p>
        </div>
        <div style="display:flex;gap:0.6rem;flex-wrap:wrap;">
          <button type="button" id="dash-go-home" class="btn-secondary">← Back to Home</button>
          <button type="button" id="dash-logout-btn" class="btn-secondary" style="border-color:#fecaca;color:#991b1b;">Logout</button>
        </div>
      </div>

      ${notice ? `<div class="alert-item info"><span class="alert-title">✅ Updated</span><span>${escapeHtml(notice)}</span></div>` : ""}
      ${error ? `<div class="alert-item danger"><span class="alert-title">Error</span><span>${escapeHtml(error)}</span></div>` : ""}

      <!-- Account Verification & Summary Strip -->
      <section class="card">
        <div class="dash-stats-grid">
          <div class="dash-stat-box">
            <strong>Account Provider</strong>
            <span>${escapeHtml(user.auth_provider || "local")} ${user.google_linked ? "(Google Linked)" : ""}</span>
          </div>
          <div class="dash-stat-box">
            <strong>Email Status</strong>
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-top:0.2rem;">
              <span class="status-badge ${user.email_verified ? "badge-optimal" : "badge-attention"}">
                ${user.email_verified ? "Email Verified ✓" : "Unverified"}
              </span>
              ${
                user.email && !user.email_verified
                  ? `<button type="button" class="link-pill-btn" data-dash-verify="email">Verify Email</button>`
                  : ""
              }
            </div>
          </div>
          <div class="dash-stat-box">
            <strong>Mobile / SMS Status</strong>
            <div style="display:flex;align-items:center;gap:0.5rem;flex-wrap:wrap;margin-top:0.2rem;">
              <span class="status-badge ${user.mobile_verified ? "badge-optimal" : "badge-attention"}">
                ${user.mobile_verified ? "SMS Verified ✓" : "Unverified"}
              </span>
              ${
                user.mobile_number && !user.mobile_verified
                  ? `<button type="button" class="link-pill-btn" data-dash-verify="sms">Verify SMS</button>`
                  : ""
              }
            </div>
          </div>
          <div class="dash-stat-box">
            <strong>Saved Reports</strong>
            <span>${recentAdvisories.length} advisory reports available</span>
          </div>
        </div>
      </section>

      <div class="studio-grid">
        <!-- Profile Management Form -->
        <section class="card">
          <div class="card-header">
            <div>
              <div class="section-kicker">Profile Management</div>
              <h2 class="card-title">Edit Account &amp; Farm Details</h2>
            </div>
          </div>

          <form id="dash-profile-form">
            <div class="form-group">
              <label class="field-label" for="dp-name">Full Name</label>
              <input id="dp-name" type="text" class="input-control" value="${escapeHtml(user.full_name)}" required />
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="dp-email">Email Address</label>
                <input id="dp-email" type="email" class="input-control" value="${escapeHtml(user.email || "")}" />
              </div>
              <div class="form-group">
                <label class="field-label" for="dp-mobile">Mobile Number</label>
                <input id="dp-mobile" type="tel" class="input-control" value="${escapeHtml(user.mobile_number || "")}" />
              </div>
            </div>
            <div class="form-row-2">
              <div class="form-group">
                <label class="field-label" for="dp-district">District</label>
                <select id="dp-district" class="select-control">
                  <option value="">-- Select District --</option>
                  ${KARNATAKA_DISTRICTS.map(
                    (d) =>
                      `<option value="${escapeHtml(d.district)}" ${user.district === d.district ? "selected" : ""}>${escapeHtml(d.district)}</option>`
                  ).join("")}
                </select>
              </div>
              <div class="form-group">
                <label class="field-label" for="dp-taluk">Taluk</label>
                <input id="dp-taluk" type="text" list="dp-taluk-list" class="input-control" value="${escapeHtml(user.taluk || "")}" placeholder="Enter or pick taluk" />
                <datalist id="dp-taluk-list">
                  ${taluks.map((t) => `<option value="${escapeHtml(t)}"></option>`).join("")}
                </datalist>
              </div>
            </div>

            <div class="form-group">
              <span class="field-label">Main Crops</span>
              <div class="chip-list">
                ${cropOptions
                  .map((c) => {
                    const active = (user.main_crops || []).includes(c.name);
                    return `<button type="button" class="chip-btn ${active ? "is-active" : ""}" data-dp-crop="${escapeHtml(c.name)}">${escapeHtml(c.name)}</button>`;
                  })
                  .join("")}
              </div>
            </div>

            <div class="form-group">
              <label class="field-label" for="dp-lang">Preferred Language</label>
              <select id="dp-lang" class="select-control">
                <option value="en" ${user.preferred_language !== "kn" ? "selected" : ""}>Plain English</option>
                <option value="kn" ${user.preferred_language === "kn" ? "selected" : ""}>English + ಕನ್ನಡ</option>
              </select>
            </div>

            <button type="submit" class="btn-primary">Save Profile Changes</button>
          </form>
        </section>

        <!-- Recent Advisories Summary -->
        <section class="card">
          <div class="card-header">
            <div>
              <div class="section-kicker">Your Farm Activity</div>
              <h2 class="card-title">Recent Advisory Reports</h2>
            </div>
          </div>

          ${
            recentAdvisories.length === 0
              ? `<div class="empty-state"><p>No saved advisories yet. Go to <strong>Diagnose</strong> to create your first crop &amp; soil advisory.</p></div>`
              : `
            <div class="saved-list" style="grid-template-columns:1fr;">
              ${recentAdvisories
                .slice(0, 5)
                .map(
                  (item) => `
                <div class="saved-card">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">
                    <strong>${escapeHtml(item.crop_name)} — ${escapeHtml(item.issue_name)}</strong>
                    <span class="status-badge badge-optimal">Soil ${item.soil_score}/100</span>
                  </div>
                  <span style="font-size:0.8rem;color:var(--ink-secondary);">${escapeHtml(item.growth_stage)} · ${escapeHtml(item.severity.toUpperCase())}</span>
                  <button type="button" class="btn-secondary" data-dash-open-report="${escapeHtml(item.id)}">Open Report →</button>
                </div>
              `
                )
                .join("")}
            </div>
          `
          }
        </section>
      </div>
    </div>
  `;

  let selectedCrops = [...(user.main_crops || [])];

  container.querySelectorAll("[data-dp-crop]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const name = btn.dataset.dpCrop;
      selectedCrops = selectedCrops.includes(name)
        ? selectedCrops.filter((c) => c !== name)
        : [...selectedCrops, name];
      btn.classList.toggle("is-active");
    });
  });

  container.querySelector("#dp-district")?.addEventListener("change", (e) => {
    const dObj = KARNATAKA_DISTRICTS.find((d) => d.district === e.target.value);
    const dl = container.querySelector("#dp-taluk-list");
    if (dl) {
      dl.innerHTML = (dObj?.taluks || []).map((t) => `<option value="${escapeHtml(t)}"></option>`).join("");
    }
  });

  container.querySelector("#dash-profile-form")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    try {
      const res = await updateAccountProfile({
        full_name: container.querySelector("#dp-name").value.trim(),
        email: container.querySelector("#dp-email").value.trim(),
        mobile_number: container.querySelector("#dp-mobile").value.trim(),
        district: container.querySelector("#dp-district").value,
        taluk: container.querySelector("#dp-taluk").value.trim(),
        preferred_language: container.querySelector("#dp-lang").value,
        main_crops: selectedCrops,
      });
      onUpdateUser(res.user, "Account and farm preferences saved.");
    } catch (err) {
      onUpdateUser(null, "", err.message);
    }
  });

  container.querySelectorAll("[data-dash-verify]").forEach((btn) => {
    btn.addEventListener("click", () => onOpenVerify(btn.dataset.dashVerify));
  });

  container.querySelectorAll("[data-dash-open-report]").forEach((btn) => {
    btn.addEventListener("click", () => onOpenSavedReport(btn.dataset.dashOpenReport));
  });

  container.querySelector("#dash-logout-btn")?.addEventListener("click", onLogout);
  container.querySelector("#dash-go-home")?.addEventListener("click", onGoHome);
}
