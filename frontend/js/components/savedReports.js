/**
 * Saved Advisory History Panel Component.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderSavedReports(container, { items, onOpenReport, onDeleteReport }) {
  if (!items || items.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <h3>No Saved Advisory Reports Yet</h3>
        <p>Every advisory you generate in the <strong>Crop &amp; Soil Advisory</strong> tab is saved here so you can reopen or print it later.</p>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <section aria-label="Saved Advisory Reports">
      <div class="card saved-header-card">
        <div>
          <div class="section-kicker">Offline-Ready History</div>
          <h2 class="card-title">Saved Crop &amp; Soil Advisories (${items.length})</h2>
          <p style="color:var(--ink-secondary);margin:0;">Reopen any previous report to inspect soil transition steps, dosages, or print a field sheet.</p>
        </div>
        <span class="status-badge badge-optimal">SQLite Local Archive</span>
      </div>

      <div class="saved-list">
        ${items
          .map(
            (item) => `
          <article class="saved-card">
            <div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;margin-bottom:0.4rem;">
                <span class="status-badge badge-info">#${escapeHtml(item.id)}</span>
                <span class="status-badge ${item.soil_score >= 70 ? "badge-optimal" : "badge-attention"}">Soil: ${item.soil_score}/100</span>
              </div>
              <h3 style="font-size:1.05rem;margin-bottom:0.25rem;">${escapeHtml(item.crop_name)} — ${escapeHtml(item.issue_name)}</h3>
              <p style="font-size:0.84rem;color:var(--ink-secondary);margin-bottom:0.25rem;">
                Stage: ${escapeHtml(item.growth_stage)} · Severity: <strong>${escapeHtml(item.severity.toUpperCase())}</strong>
              </p>
              <p style="font-size:0.78rem;color:var(--ink-muted);margin:0;">
                ${escapeHtml(new Date(item.created_at).toLocaleString())}
              </p>
            </div>
            <div style="display:flex;gap:0.5rem;">
              <button type="button" class="btn-secondary" style="flex:1;justify-content:center;" data-open-id="${escapeHtml(item.id)}">
                Open Report
              </button>
              <button type="button" class="btn-secondary" data-delete-id="${escapeHtml(item.id)}" aria-label="Delete report ${escapeHtml(item.id)}">
                🗑️
              </button>
            </div>
          </article>
        `
          )
          .join("")}
      </div>
    </section>
  `;

  container.querySelectorAll("[data-open-id]").forEach((btn) => {
    btn.addEventListener("click", () => onOpenReport(btn.dataset.openId));
  });

  container.querySelectorAll("[data-delete-id]").forEach((btn) => {
    btn.addEventListener("click", () => onDeleteReport(btn.dataset.deleteId));
  });
}
