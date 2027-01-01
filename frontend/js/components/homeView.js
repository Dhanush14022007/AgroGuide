/**
 * Farmer-Focused Homepage Component.
 */

import { FARMER_STRINGS } from "../data/karnatakaLocations.js";

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

const ACTION_CARDS = [
  {
    id: "find-crop",
    icon: "🌱",
    title_en: "Find a Crop",
    title_kn: "ಬೆಳೆ ಹುಡುಕಿ (Find a Crop)",
    desc_en: "Choose a crop and variety, then view growing tips and common problems.",
    desc_kn: "ಬೆಳೆ ಮತ್ತು ತಳಿ ಆಯ್ಕೆಮಾಡಿ, ಬೇಸಾಯ ಮತ್ತು ರೋಗಗಳ ಮಾಹಿತಿ ನೋಡಿ.",
    action: "crops",
    tone: "green",
  },
  {
    id: "diagnose-crop",
    icon: "📷",
    title_en: "Diagnose Crop",
    title_kn: "ಬೆಳೆ ತಪಾಸಣೆ (Diagnose Crop)",
    desc_en: "Select your crop, add a leaf photo or symptom, and get safe next steps.",
    desc_kn: "ಬೆಳೆ ಆಯ್ಕೆಮಾಡಿ, ಫೋಟೋ ಅಥವಾ ಲಕ್ಷಣ ಸೇರಿಸಿ ಸುರಕ್ಷಿತ ಸಲಹೆ ಪಡೆಯಿರಿ.",
    action: "diagnose",
    tone: "emerald",
  },
  {
    id: "find-pest",
    icon: "🔍",
    title_en: "Find Pest or Disease",
    title_kn: "ಕೀಟ / ರೋಗ ಹುಡುಕಿ (Pest & Disease)",
    desc_en: "Search Karnataka crop problems, symptoms, and university-verified guides.",
    desc_kn: "ಕರ್ನಾಟಕದ ಬೆಳೆ ರೋಗಗಳು, ಕೀಟಗಳು ಮತ್ತು ಸಲಹೆಗಳನ್ನು ಹುಡುಕಿ.",
    action: "more:karnataka",
    tone: "amber",
  },
  {
    id: "find-treatment",
    icon: "🧪",
    title_en: "Find Treatment",
    title_kn: "ಚಿಕಿತ್ಸೆ ಹುಡುಕಿ (Organic & Safe Care)",
    desc_en: "Compare organic, biological, and verified safe chemical treatments step by step.",
    desc_kn: "ಸಾವಯವ, ಜೈವಿಕ ಮತ್ತು ಸುರಕ್ಷಿತ ರಾಸಾಯನಿಕ ಚಿಕಿತ್ಸೆಗಳನ್ನು ಹೋಲಿಸಿ.",
    action: "more:treatment",
    tone: "teal",
  },
  {
    id: "check-weather",
    icon: "🌦️",
    title_en: "Check Weather",
    title_kn: "ಹವಾಮಾನ ಮತ್ತು ಎಚ್ಚರಿಕೆ (Weather)",
    desc_en: "Check safe spray timing windows and official district weather advisories.",
    desc_kn: "ಸಿಂಪಡಣೆಗೆ ಸೂಕ್ತ ಸಮಯ ಮತ್ತು ಜಿಲ್ಲಾ ಹವಾಮಾನ ಎಚ್ಚರಿಕೆಗಳನ್ನು ನೋಡಿ.",
    action: "weather",
    tone: "blue",
  },
  {
    id: "explore-region",
    icon: "📍",
    title_en: "Explore My Region",
    title_kn: "ನನ್ನ ಪ್ರದೇಶ ನೋಡಿ (Explore Region)",
    desc_en: "Pick your district and taluk to see crops and advisories for your zone.",
    desc_kn: "ನಿಮ್ಮ ಜಿಲ್ಲೆ ಮತ್ತು ತಾಲೂಕು ಆಯ್ಕೆಮಾಡಿ ಸೂಕ್ತ ಬೆಳೆಗಳನ್ನು ತಿಳಿಯಿರಿ.",
    action: "more:location",
    tone: "soil",
  },
];

export function renderHomeView(container, { bilingual, farmProfile, savedCount, onAction }) {
  const strings = bilingual ? FARMER_STRINGS.kn : FARMER_STRINGS.en;
  const hasProfile = Boolean(farmProfile.district || farmProfile.mainCrops?.length);

  container.innerHTML = `
    <div class="home-wrap">
      <!-- Friendly Hero Greeting Card -->
      <section class="home-hero-card" aria-label="Welcome">
        <div class="home-hero-bg">
          <img src="./assets/hero-farmland.jpg" alt="Sunlit green farmland in Karnataka" />
          <div class="home-hero-scrim"></div>
        </div>
        <div class="home-hero-inner">
          <div class="home-welcome-pill">
            <span class="eyebrow-pulse" aria-hidden="true"></span>
            ${bilingual ? "ಸಾವಯವ-ಪ್ರಥಮ ಕೃಷಿ ಸಹಾಯಕ · Organic-First Assistant" : "Simple Farmer Assistant · Organic-First Care"}
          </div>
          <h1 class="home-heading">${escapeHtml(strings.welcome_heading)}</h1>
          <p class="home-question">${escapeHtml(strings.welcome_question)}</p>

          <div class="home-profile-strip">
            ${
              hasProfile
                ? `
              <div class="profile-summary-chip">
                <span>📍 <strong>${escapeHtml(farmProfile.district || "Karnataka")}${farmProfile.taluk ? ` · ${escapeHtml(farmProfile.taluk)}` : ""}</strong></span>
                ${
                  farmProfile.mainCrops?.length
                    ? `<span>· Crops: ${escapeHtml(farmProfile.mainCrops.join(", "))}</span>`
                    : ""
                }
                <button type="button" class="link-pill-btn" data-home-action="more:profile">Edit Farm Profile</button>
              </div>
            `
                : `
              <div class="profile-summary-chip">
                <span>Save your District, Taluk &amp; Crops once for quicker advice (optional, no login needed).</span>
                <button type="button" class="link-pill-btn" data-home-action="more:profile">Set My Farm Profile →</button>
              </div>
            `
            }
          </div>
        </div>
      </section>

      <!-- Six Large Action Cards -->
      <section aria-label="Quick Actions">
        <div class="action-cards-grid">
          ${ACTION_CARDS.map(
            (card) => `
            <button
              type="button"
              class="action-card tone-${card.tone}"
              data-home-action="${card.action}"
              id="action-${card.id}"
            >
              <div class="action-card-icon" aria-hidden="true">${card.icon}</div>
              <div class="action-card-body">
                <h2 class="action-card-title">${escapeHtml(bilingual ? card.title_kn : card.title_en)}</h2>
                <p class="action-card-desc">${escapeHtml(bilingual ? card.desc_kn : card.desc_en)}</p>
              </div>
              <span class="action-card-arrow" aria-hidden="true">→</span>
            </button>
          `
          ).join("")}
        </div>
      </section>

      <!-- Quick Saved Items / Organic Reminder Strip -->
      <section class="home-footer-strip" aria-label="Quick shortcuts">
        <div class="home-quick-box">
          <div>
            <strong>📋 ${bilingual ? "ಉಳಿಸಿದ ಸಲಹೆಗಳು (Saved Advisories)" : "Saved Farm Advisories"}: ${savedCount}</strong>
            <span>${bilingual ? "ನಿಮ್ಮ ಹಿಂದಿನ ತಪಾಸಣೆ ಮತ್ತು ಮಣ್ಣಿನ ವರದಿಗಳನ್ನು ಇಲ್ಲಿ ನೋಡಿ." : "Reopen your past diagnosis reports or print them for offline use."}</span>
          </div>
          <button type="button" class="btn-secondary" data-home-action="more:saved">View Saved Items</button>
        </div>
        <div class="home-quick-box">
          <div>
            <strong>🌿 ${bilingual ? "ಸಾವಯವ ಮಾರ್ಗದರ್ಶಿ (Organic Guides)" : "Organic Farming Guides"}</strong>
            <span>${bilingual ? "ಬೇವಿನ ಎಣ್ಣೆ, ಟ್ರೈಕೋಡರ್ಮಾ ಮತ್ತು ಜೇನುನೊಣ ರಕ್ಷಣೆ ತಿಳಿಯಿರಿ." : "Simple step-by-step guides for Neem sprays, Trichoderma, and bee safety."}</span>
          </div>
          <button type="button" class="btn-secondary" data-home-action="more:awareness">Read Organic Guides</button>
        </div>
      </section>
    </div>
  `;

  container.querySelectorAll("[data-home-action]").forEach((btn) => {
    btn.addEventListener("click", () => onAction(btn.dataset.homeAction));
  });
}
