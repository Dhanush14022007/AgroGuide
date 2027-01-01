/**
 * Organized "More" Menu Component (grouped into clear farmer-friendly sections).
 */

function escapeHtml(text) {
  return String(text ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderMoreMenu(container, { bilingual, savedCount, farmProfile, currentUser, onSelectItem }) {
  const groups = [
    {
      title: bilingual ? "ಬೆಳೆ ರಕ್ಷಣೆ ಮತ್ತು ಚಿಕಿತ್ಸೆ · Crop Protection & Treatments" : "Crop Protection & Treatments",
      items: [
        {
          id: "karnataka",
          icon: "🔍",
          title: "Pest and Disease Guide",
          desc: "Search Karnataka diseases, pests, and university IPM notes.",
        },
        {
          id: "organic-solutions",
          icon: "🌿",
          title: "Organic Solutions",
          desc: "Organic treatments, Neem/NSKE, Trichoderma, and bee-safe farming guides.",
        },
        {
          id: "chemical-treatments",
          icon: "🧪",
          title: "Chemical Treatments",
          desc: "Compare threshold chemical options and CIBRC safety rules.",
        },
        {
          id: "advisories",
          icon: "📋",
          title: "Agricultural Advisories",
          desc: "Full Soil Test & Crop IPM Advisory generator.",
        },
      ],
    },
    {
      title: bilingual ? "ನನ್ನ ಪ್ರದೇಶ ಮತ್ತು ಬೆಳೆಗಳು · My Farm & Region" : "My Farm & Region",
      items: [
        {
          id: "location",
          icon: "📍",
          title: "District and Taluk Explorer",
          desc: "Pick your district and taluk to see suited crops and local advisories.",
        },
        {
          id: "cultivation-guides",
          icon: "📘",
          title: "Cultivation Guides",
          desc: "Step-by-step soil health, compost, and crop care guides.",
        },
        {
          id: "crop-varieties",
          icon: "🌾",
          title: "Crop Varieties",
          desc: "Browse recommended varieties for Paddy, Arecanut, Ragi, and more.",
        },
      ],
    },
    {
      title: bilingual ? "ವೈಯಕ್ತಿಕ ಮತ್ತು ಸಹಾಯ · Personal & Help" : "Personal & Help",
      items: [
        {
          id: "dashboard",
          icon: "📊",
          title: currentUser ? `User Dashboard (${currentUser.full_name})` : "User Dashboard (Login Required)",
          desc: currentUser
            ? "View your account summary, verification status, and profile settings."
            : "Sign in to access your protected farmer dashboard and account profile.",
        },
        ...(currentUser
          ? [
              {
                id: "logout",
                icon: "🚪",
                title: "Logout",
                desc: "Sign out securely and clear your active session.",
              },
            ]
          : [
              {
                id: "login",
                icon: "🔐",
                title: "Login / Register",
                desc: "Sign in with Email/Password, Mobile OTP, or Google.",
              },
            ]),
        {
          id: "saved",
          icon: "💾",
          title: `Saved Items (${savedCount})`,
          desc: "Open or print your saved crop diagnosis and soil reports.",
        },
        {
          id: "profile",
          icon: "👤",
          title: "My Farm Profile",
          desc: farmProfile?.district
            ? `Saved: ${farmProfile.district}${farmProfile.taluk ? ` · ${farmProfile.taluk}` : ""}`
            : "Save your district, taluk, crops, and language (optional).",
        },
        {
          id: "help",
          icon: "❓",
          title: "Help and Support",
          desc: "Simple instructions and official UAS, UAHS, KVK & IMD links.",
        },
      ],
    },
  ];

  container.innerHTML = `
    <div class="journey-stack">
      <div class="page-head-bar">
        <div>
          <span class="section-kicker">${bilingual ? "ಎಲ್ಲಾ ಸೇವೆಗಳು · More Options" : "All Tools & Guides"}</span>
          <h1 class="page-title">${bilingual ? "ಇನ್ನಷ್ಟು ಆಯ್ಕೆಗಳು (More)" : "More Farming Tools & Guides"}</h1>
          <p class="page-subtitle">Organized into clear groups so you can find any guide quickly.</p>
        </div>
      </div>

      <div class="more-groups-stack">
        ${groups
          .map(
            (grp) => `
          <section class="card" aria-label="${escapeHtml(grp.title)}">
            <h2 class="more-group-title">${escapeHtml(grp.title)}</h2>
            <div class="more-items-grid">
              ${grp.items
                .map(
                  (item) => `
                <button type="button" class="more-item-card" data-more-item="${escapeHtml(item.id)}">
                  <span class="more-item-icon" aria-hidden="true">${item.icon}</span>
                  <span class="more-item-body">
                    <strong>${escapeHtml(item.title)}</strong>
                    <span>${escapeHtml(item.desc)}</span>
                  </span>
                  <span class="more-item-arrow" aria-hidden="true">→</span>
                </button>
              `
                )
                .join("")}
            </div>
          </section>
        `
          )
          .join("")}
      </div>
    </div>
  `;

  container.querySelectorAll("[data-more-item]").forEach((btn) => {
    btn.addEventListener("click", () => onSelectItem(btn.dataset.moreItem));
  });
}
