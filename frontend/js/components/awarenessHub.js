/**
 * Filterable Organic Farming & Sustainable IPM Awareness Hub Component.
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const CATEGORIES = [
  { id: "all", label: "All Guides" },
  { id: "ipm", label: "IPM & Thresholds" },
  { id: "microbiome", label: "Soil Microbiome" },
  { id: "composting", label: "Compost & Bio-Inputs" },
  { id: "pollinators_water", label: "Pollinators & Water" },
  { id: "transition", label: "Organic Transition" },
];

export function renderAwarenessHub(container, { articles, activeCategory, searchQuery, onFilterChange }) {
  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filtered = articles.filter((a) => {
    const matchesCategory = activeCategory === "all" || a.category === activeCategory;
    const matchesSearch =
      !normalizedQuery ||
      a.title.toLowerCase().includes(normalizedQuery) ||
      a.summary.toLowerCase().includes(normalizedQuery) ||
      a.plain_tip.toLowerCase().includes(normalizedQuery) ||
      a.steps.some((st) => st.toLowerCase().includes(normalizedQuery));
    return matchesCategory && matchesSearch;
  });

  container.innerHTML = `
    <section aria-label="Organic Farming Awareness Hub">
      <div class="hub-hero-banner">
        <div>
          <div class="section-kicker">Practical Field Education · Bio-IPM Library</div>
          <h2 class="card-title" style="font-size:1.45rem;">Organic Farming &amp; Sustainable IPM Awareness Hub</h2>
          <p style="color:var(--ink-secondary);margin-bottom:0.85rem;">
            Actionable guides on building disease-suppressive soils, preparing on-farm bio-inputs, protecting honeybees and farm wells,
            and transitioning step-by-step away from calendar spraying.
          </p>

          <div class="hub-controls">
            <div class="chip-list" role="group" aria-label="Filter awareness articles by topic">
              ${CATEGORIES.map(
                (cat) => `
                <button
                  type="button"
                  class="chip-btn ${activeCategory === cat.id ? "is-active" : ""}"
                  data-hub-category="${cat.id}"
                >
                  ${escapeHtml(cat.label)}
                </button>
              `
              ).join("")}
            </div>

            <div class="hub-search" style="width:100%;">
              <label class="sr-only" for="hub-search-input">Search organic farming guides</label>
              <input
                id="hub-search-input"
                type="search"
                class="input-control"
                placeholder="Search e.g. Neem, Trichoderma, bees, pH..."
                value="${escapeHtml(searchQuery)}"
              />
            </div>
          </div>
        </div>

        <div class="hub-hero-photo">
          <img src="./assets/organic-soil.jpg" alt="Farmer hands holding rich dark organic compost with healthy green crop seedlings" />
        </div>
      </div>

      ${
        filtered.length === 0
          ? `<div class="empty-state"><h3>No matching guides found</h3><p>Try clearing the search term or choosing "All Guides".</p></div>`
          : `
        <div class="articles-grid">
          ${filtered
            .map(
              (article) => `
            <article class="article-card">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;flex-wrap:wrap;">
                <span class="status-badge badge-optimal">${escapeHtml(article.category_label)}</span>
                <span style="font-size:0.78rem;color:var(--ink-muted);">${escapeHtml(article.read_time)} · ${escapeHtml(article.difficulty)}</span>
              </div>
              <h3 style="font-size:1.08rem;margin:0;">${escapeHtml(article.title)}</h3>
              <p style="font-size:0.9rem;color:var(--ink-secondary);margin:0;">${escapeHtml(article.summary)}</p>
              <div class="article-tip">
                <strong>Plain-Language Tip:</strong> ${escapeHtml(article.plain_tip)}
              </div>
              <div>
                <strong style="font-size:0.84rem;display:block;margin-bottom:0.35rem;">Field Action Steps:</strong>
                <ol class="article-steps">
                  ${article.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join("")}
                </ol>
              </div>
              <div style="margin-top:auto;padding-top:0.5rem;border-top:1px solid var(--border-subtle);font-size:0.76rem;color:var(--ink-muted);">
                Source Reference: ${escapeHtml(article.reference)}
              </div>
            </article>
          `
            )
            .join("")}
        </div>
      `
      }
    </section>
  `;

  container.querySelectorAll("[data-hub-category]").forEach((btn) => {
    btn.addEventListener("click", () => {
      onFilterChange({ category: btn.dataset.hubCategory, query: searchQuery });
    });
  });

  const searchEl = container.querySelector("#hub-search-input");
  searchEl.addEventListener("input", (e) => {
    onFilterChange({ category: activeCategory, query: e.target.value });
  });
}
