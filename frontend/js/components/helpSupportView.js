/**
 * Help & Support View Component.
 */

export function renderHelpSupportView(container, { bilingual, liveSources, onNavigate }) {
  container.innerHTML = `
    <div class="journey-stack">
      <section class="card">
        <div class="section-kicker">${bilingual ? "ಸಹಾಯ ಕೇಂದ್ರ · Help & Support" : "Help & Support"}</div>
        <h2 class="card-title">${bilingual ? "AgroGuide ಬಳಸುವುದು ಹೇಗೆ? (How to Use AgroGuide)" : "How to Use AgroGuide"}</h2>
        <p style="color:var(--ink-secondary);">
          AgroGuide is designed to give you clear, organic-first farming advice without complicated menus.
        </p>

        <div class="help-steps-grid">
          <div class="help-step">
            <span class="step-num">1</span>
            <h3>Find a Crop &amp; Variety</h3>
            <p>Open <strong>Crops</strong> to pick your crop, select a variety, read simple soil care tips, and check common pests.</p>
          </div>
          <div class="help-step">
            <span class="step-num">2</span>
            <h3>Diagnose a Problem</h3>
            <p>Open <strong>Diagnose</strong> to pick your crop, add a photo or symptom, and enter optional soil test numbers for tailored advice.</p>
          </div>
          <div class="help-step">
            <span class="step-num">3</span>
            <h3>Follow Organic First</h3>
            <p>Try Neem, <em>Trichoderma</em>, traps, and soil improvements first. Use chemical sprays only when thresholds are crossed and PHI waiting days are safe.</p>
          </div>
          <div class="help-step">
            <span class="step-num">4</span>
            <h3>Save &amp; Print Offline</h3>
            <p>All generated advisories are saved under <strong>More → Saved Items</strong> so you can print or open them later without re-typing.</p>
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:0.65rem;margin-top:1.15rem;">
          <button type="button" class="btn-primary" style="width:auto;" data-help-go="diagnose">Start a Crop Check →</button>
          <button type="button" class="btn-secondary" data-help-go="crops">Browse Crops</button>
        </div>
      </section>

      <section class="card">
        <div class="section-kicker">Verify Locally Before Spraying</div>
        <h3 class="card-title">Official Agricultural Universities &amp; Portals</h3>
        <div class="ka-sources-grid">
          ${(liveSources || [])
            .map(
              (src) => `
            <a class="ka-source-card" href="${src.url}" target="_blank" rel="noopener noreferrer">
              <div class="ka-source-top">
                <strong>${src.institution}</strong>
                <span class="ka-source-link">${src.website} ↗</span>
              </div>
              <p>${src.data_available}</p>
            </a>
          `
            )
            .join("")}
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll("[data-help-go]").forEach((btn) => {
    btn.addEventListener("click", () => onNavigate(btn.dataset.helpGo));
  });
}
