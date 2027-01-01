import {
  deleteSavedAdvisory,
  fetchCatalog,
  fetchKarnatakaIpm,
  generateAdvisory,
  getSavedAdvisory,
  listSavedAdvisories,
} from "./api.js";
import {
  fetchAuthConfig,
  fetchCurrentUser,
  fetchDashboard,
  getAuthToken,
  logoutAccount,
  setAuthToken,
} from "./authApi.js";
import { createInitialFormState, renderAdvisoryForm } from "./components/advisoryForm.js";
import { renderAdvisoryReport } from "./components/advisoryReport.js";
import { createInitialAuthUiState, renderAuthViews } from "./components/authViews.js";
import { renderAwarenessHub } from "./components/awarenessHub.js";
import { createInitialCropJourneyState, renderCropsJourney } from "./components/cropsJourney.js";
import { renderDiagnosisHelper } from "./components/diagnosisHelper.js";
import { renderFarmProfileView } from "./components/farmProfileView.js";
import { renderHelpSupportView } from "./components/helpSupportView.js";
import { renderHomeView } from "./components/homeView.js";
import { createInitialKarnatakaState, renderKarnatakaExplorer } from "./components/karnatakaExplorer.js";
import { createInitialLocationState, renderLocationJourney } from "./components/locationJourney.js";
import { renderMoreMenu } from "./components/moreMenuView.js";
import { renderSavedReports } from "./components/savedReports.js";
import { createInitialTreatmentState, renderTreatmentJourney } from "./components/treatmentJourney.js";
import { renderUserDashboard } from "./components/userDashboard.js";
import { renderWeatherView } from "./components/weatherView.js";
import {
  FARMER_STRINGS,
  loadFarmProfile,
  saveFarmProfile,
} from "./data/karnatakaLocations.js";

const initialProfile = loadFarmProfile();

const state = {
  activeNav: "home", // "home" | "crops" | "diagnose" | "weather" | "more" | "auth" | "dashboard"
  moreSubview: null, // null | "treatment" | "location" | "karnataka" | "awareness" | "saved" | "profile" | "help"
  returnTo: null, // { nav, subview, label }
  authConfig: null,
  currentUser: null,
  dashboardData: null,
  dashboardNotice: "",
  dashboardError: "",
  authUi: createInitialAuthUiState(),
  catalog: null,
  karnatakaDataset: null,
  farmProfile: initialProfile,
  profileSavedNotice: false,
  bilingual: initialProfile.preferredLanguage === "kn",
  unitMode: "tank", // "tank" | "metric"
  cropJourney: null,
  treatmentJourney: null,
  locationJourney: createInitialLocationState(initialProfile),
  karnatakaFilter: createInitialKarnatakaState(),
  weatherDistrict: initialProfile.district || "Shivamogga",
  diagPhoto: { photoDataUrl: "", photoName: "" },
  form: null,
  advisory: null,
  advisoryError: null,
  loading: false,
  hubCategory: "all",
  hubQuery: "",
  savedItems: [],
};

// DOM Roots
const homeRoot = document.getElementById("home-root");
const cropsRoot = document.getElementById("crops-journey-root");
const diagHelperRoot = document.getElementById("diagnosis-photo-helper");
const formRoot = document.getElementById("advisory-form-root");
const reportRoot = document.getElementById("advisory-report-root");
const weatherRoot = document.getElementById("weather-root");

const moreMenuRoot = document.getElementById("more-menu-root");
const moreSubviewWrap = document.getElementById("more-subview-wrap");
const subviewBreadcrumb = document.getElementById("subview-breadcrumb");
const subviewTreatment = document.getElementById("more-subview-treatment");
const subviewLocation = document.getElementById("more-subview-location");
const subviewKarnataka = document.getElementById("more-subview-karnataka");
const subviewAwareness = document.getElementById("more-subview-awareness");
const subviewSaved = document.getElementById("more-subview-saved");
const subviewProfile = document.getElementById("more-subview-profile");
const subviewHelp = document.getElementById("more-subview-help");

const karnatakaRoot = document.getElementById("karnataka-explorer-root");
const hubRoot = document.getElementById("awareness-hub-root");
const savedRoot = document.getElementById("saved-reports-root");
const profileRoot = document.getElementById("farm-profile-root");
const helpRoot = document.getElementById("help-support-root");
const authRoot = document.getElementById("auth-views-root");
const dashboardRoot = document.getElementById("user-dashboard-root");

const savedCountEl = document.getElementById("saved-count");
const toggleLangBtn = document.getElementById("toggle-lang");
const toggleLangLabel = document.getElementById("toggle-lang-label");
const toggleUnitsBtn = document.getElementById("toggle-units");
const toggleUnitsLabel = document.getElementById("toggle-units-label");
const headerProfileTitle = document.getElementById("header-profile-title");
const headerProfileSub = document.getElementById("header-profile-sub");

const authGuestActions = document.getElementById("auth-guest-actions");
const authUserMenu = document.getElementById("auth-user-menu");
const navUserInitials = document.getElementById("nav-user-initials");
const navUserName = document.getElementById("nav-user-name");
const dropdownUserFullname = document.getElementById("dropdown-user-fullname");
const dropdownUserContact = document.getElementById("dropdown-user-contact");
const btnUserMenu = document.getElementById("btn-user-menu");
const userDropdown = document.getElementById("user-dropdown");

function updateLanguageTexts() {
  const dict = state.bilingual ? FARMER_STRINGS.kn : FARMER_STRINGS.en;
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.dataset.i18n;
    if (dict[key]) el.textContent = dict[key];
  });
  toggleLangBtn?.setAttribute("aria-pressed", String(state.bilingual));
  if (toggleLangLabel) {
    toggleLangLabel.textContent = state.bilingual ? "ಕನ್ನಡ + EN" : "English / ಕನ್ನಡ";
  }
}

function updateProfilePill() {
  const p = state.farmProfile;
  if (headerProfileTitle) {
    headerProfileTitle.textContent = p.district || "My Farm";
  }
  if (headerProfileSub) {
    headerProfileSub.textContent = p.taluk || (p.mainCrops?.length ? p.mainCrops[0] : "Set District");
  }
}

function updateAuthNavbar() {
  const user = state.currentUser;
  if (user) {
    if (authGuestActions) authGuestActions.hidden = true;
    if (authUserMenu) authUserMenu.hidden = false;
    const parts = String(user.full_name || "Farmer").trim().split(/\s+/);
    const initials = parts.slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "AG";
    if (navUserInitials) navUserInitials.textContent = initials;
    if (navUserName) navUserName.textContent = parts[0] || "Farmer";
    if (dropdownUserFullname) dropdownUserFullname.textContent = user.full_name;
    if (dropdownUserContact) {
      dropdownUserContact.textContent = user.email || user.mobile_number || "Signed in";
    }
  } else {
    if (authGuestActions) authGuestActions.hidden = false;
    if (authUserMenu) authUserMenu.hidden = true;
    if (userDropdown) userDropdown.hidden = true;
  }
}

function syncUserToFarmProfile(user) {
  if (!user) return;
  const merged = {
    district: user.district || state.farmProfile.district || "",
    taluk: user.taluk || state.farmProfile.taluk || "",
    mainCrops: Array.isArray(user.main_crops) && user.main_crops.length > 0 ? user.main_crops : state.farmProfile.mainCrops,
    preferredLanguage: user.preferred_language === "kn" ? "kn" : state.farmProfile.preferredLanguage,
  };
  state.farmProfile = merged;
  saveFarmProfile(merged);
  if (merged.district) {
    state.weatherDistrict = merged.district;
    state.locationJourney = createInitialLocationState(merged);
  }
  updateProfilePill();
}

function navigateTo(navKey, subview = null) {
  // Protected route guard for dashboard
  if (navKey === "dashboard" && !state.currentUser) {
    openAuthPage("login", { nav: "dashboard", subview: null, label: "Dashboard" });
    return;
  }

  state.activeNav = navKey;
  state.moreSubview = navKey === "more" ? subview : null;

  document.querySelectorAll("[data-nav]").forEach((btn) => {
    const isActive = btn.dataset.nav === navKey;
    btn.classList.toggle("is-active", isActive);
    if (btn.hasAttribute("aria-selected")) {
      btn.setAttribute("aria-selected", String(isActive));
    }
  });

  const panelMap = {
    home: "panel-home",
    crops: "panel-crops",
    diagnose: "panel-diagnose",
    weather: "panel-weather",
    more: "panel-more",
    auth: "panel-auth",
    dashboard: "panel-dashboard",
  };
  document.querySelectorAll(".view-panel").forEach((panel) => {
    panel.classList.toggle("is-active", panel.id === panelMap[navKey]);
  });

  if (navKey === "more") {
    syncMoreSubview();
  } else if (navKey === "auth") {
    renderAuth();
  } else if (navKey === "dashboard") {
    loadAndRenderDashboard();
  }

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function openAuthPage(mode = "login", customReturn = null) {
  if (customReturn) {
    state.returnTo = customReturn;
  } else if (state.activeNav !== "auth") {
    state.returnTo = {
      nav: state.activeNav,
      subview: state.moreSubview,
      label: state.activeNav.charAt(0).toUpperCase() + state.activeNav.slice(1),
    };
  }
  state.authUi = {
    ...createInitialAuthUiState(),
    mode,
  };
  navigateTo("auth");
}

async function loadAndRenderDashboard() {
  if (!state.currentUser) {
    openAuthPage("login", { nav: "dashboard", subview: null, label: "Dashboard" });
    return;
  }
  try {
    state.dashboardData = await fetchDashboard();
    state.currentUser = state.dashboardData.user;
    updateAuthNavbar();
    renderDashboard();
  } catch (err) {
    if (err.status === 401) {
      setAuthToken("");
      state.currentUser = null;
      updateAuthNavbar();
      openAuthPage("login", { nav: "dashboard", subview: null, label: "Dashboard" });
      return;
    }
    state.dashboardError = err.message;
    renderDashboard();
  }
}

async function handleLogout() {
  await logoutAccount();
  state.currentUser = null;
  state.dashboardData = null;
  state.dashboardNotice = "";
  state.dashboardError = "";
  updateAuthNavbar();
  renderMore();
  if (state.activeNav === "dashboard" || state.activeNav === "auth") {
    navigateTo("home");
  }
}

function syncMoreSubview() {
  const sub = state.moreSubview;
  const subviews = {
    treatment: { el: subviewTreatment, title: "Find Treatment" },
    location: { el: subviewLocation, title: "District & Taluk Explorer" },
    karnataka: { el: subviewKarnataka, title: "Pest & Disease Guide" },
    awareness: { el: subviewAwareness, title: "Cultivation & Organic Guides" },
    saved: { el: subviewSaved, title: "Saved Items" },
    profile: { el: subviewProfile, title: "My Farm Profile" },
    help: { el: subviewHelp, title: "Help & Support" },
  };

  if (!sub || !subviews[sub]) {
    moreMenuRoot.hidden = false;
    moreSubviewWrap.hidden = true;
    renderMore();
    return;
  }

  moreMenuRoot.hidden = true;
  moreSubviewWrap.hidden = false;
  subviewBreadcrumb.textContent = subviews[sub].title;

  Object.entries(subviews).forEach(([key, cfg]) => {
    cfg.el.hidden = key !== sub;
  });

  if (sub === "treatment") renderTreatment();
  if (sub === "location") renderLocation();
  if (sub === "karnataka") renderKarnataka();
  if (sub === "awareness") renderHub();
  if (sub === "saved") renderSaved();
  if (sub === "profile") renderProfile();
  if (sub === "help") renderHelp();
}

function handleActionRoute(action) {
  if (action === "crops") {
    navigateTo("crops");
    return;
  }
  if (action === "diagnose" || action === "advisories") {
    navigateTo("diagnose");
    return;
  }
  if (action === "weather") {
    navigateTo("weather");
    return;
  }
  if (action === "more:organic-solutions") {
    state.treatmentJourney = { ...state.treatmentJourney, step: 2, mode: "organic" };
    navigateTo("more", "treatment");
    return;
  }
  if (action === "more:chemical-treatments") {
    state.treatmentJourney = { ...state.treatmentJourney, step: 3, mode: "chemical" };
    navigateTo("more", "treatment");
    return;
  }
  if (action === "more:treatment") {
    state.treatmentJourney = { ...state.treatmentJourney, step: 1, mode: "compare" };
    navigateTo("more", "treatment");
    return;
  }
  if (action === "more:cultivation-guides") {
    navigateTo("more", "awareness");
    return;
  }
  if (action === "more:crop-varieties") {
    if (state.cropJourney) state.cropJourney.step = 2;
    renderCrops();
    navigateTo("crops");
    return;
  }
  if (action.startsWith("more:")) {
    const sub = action.split(":")[1];
    navigateTo("more", sub);
  }
}

function renderHome() {
  renderHomeView(homeRoot, {
    bilingual: state.bilingual,
    farmProfile: state.farmProfile,
    savedCount: state.savedItems.length,
    onAction: handleActionRoute,
  });
}

function renderCrops() {
  if (!state.catalog) return;
  renderCropsJourney(cropsRoot, {
    catalog: state.catalog,
    karnatakaDataset: state.karnatakaDataset,
    journeyState: state.cropJourney,
    farmProfile: state.farmProfile,
    bilingual: state.bilingual,
    onChange: (nextState) => {
      state.cropJourney = nextState;
      renderCrops();
    },
    onDiagnoseCrop: (cropId, variety) => {
      const crop = state.catalog.crops.find((c) => c.id === cropId) || state.catalog.crops[0];
      state.form = {
        ...state.form,
        selectedSampleId: null,
        crop_id: crop.id,
        crop_variety: variety || "",
        custom_variety_mode: false,
        issue_id: crop.issues[0]?.id || "__custom__",
      };
      renderForm();
      navigateTo("diagnose");
    },
  });
}

function renderDiagHelper() {
  renderDiagnosisHelper(diagHelperRoot, {
    photoDataUrl: state.diagPhoto.photoDataUrl,
    photoName: state.diagPhoto.photoName,
    bilingual: state.bilingual,
    onPhotoChange: (nextPhoto) => {
      state.diagPhoto = nextPhoto;
      renderDiagHelper();
    },
    onJumpToReport: () => {
      reportRoot.scrollIntoView({ behavior: "smooth", block: "start" });
    },
  });
}

async function loadSampleReportById(sampleId) {
  const sample = state.catalog?.sample_soil_reports.find((s) => s.id === sampleId);
  if (!sample) return;
  state.form = {
    selectedSampleId: sample.id,
    crop_id: sample.crop_id,
    custom_crop_name: "",
    crop_variety: sample.crop_variety || "",
    custom_variety_mode: false,
    growth_stage: sample.growth_stage,
    issue_id: sample.issue_id,
    custom_issue_text: "",
    severity: sample.severity,
    days_to_harvest: sample.days_to_harvest ?? "",
    recent_pesticide: sample.recent_pesticide || "",
    pollinators_active: Boolean(sample.pollinators_active),
    soil: { ...sample.soil },
  };
  renderForm();
  await runAdvisory({ saveToHistory: true });
}

function renderForm() {
  if (!state.catalog || !state.form) return;
  renderAdvisoryForm(formRoot, {
    catalog: state.catalog,
    state: state.form,
    bilingual: state.bilingual,
    loading: state.loading,
    onStateChange: (nextFormState, { reRender }) => {
      state.form = nextFormState;
      if (reRender) renderForm();
    },
    onLoadSample: loadSampleReportById,
    onSubmit: () => runAdvisory({ saveToHistory: true }),
  });
}

function renderReport() {
  renderAdvisoryReport(reportRoot, {
    advisory: state.advisory,
    unitMode: state.unitMode,
    bilingual: state.bilingual,
    loading: state.loading,
    error: state.advisoryError,
  });
}

function renderWeather() {
  renderWeatherView(weatherRoot, {
    bilingual: state.bilingual,
    farmProfile: state.farmProfile,
    selectedDistrict: state.weatherDistrict,
    karnatakaDataset: state.karnatakaDataset,
    onDistrictChange: (district) => {
      state.weatherDistrict = district;
      renderWeather();
    },
    onOpenProfile: () => navigateTo("more", "profile"),
  });
}

function renderMore() {
  renderMoreMenu(moreMenuRoot, {
    bilingual: state.bilingual,
    savedCount: state.savedItems.length,
    farmProfile: state.farmProfile,
    currentUser: state.currentUser,
    onSelectItem: (itemId) => {
      if (itemId === "advisories") {
        handleActionRoute("advisories");
      } else if (itemId === "dashboard") {
        navigateTo("dashboard");
      } else if (itemId === "login") {
        openAuthPage("login", { nav: "more", subview: null, label: "More" });
      } else if (itemId === "logout") {
        handleLogout();
      } else {
        handleActionRoute(`more:${itemId}`);
      }
    },
  });
}

function renderAuth() {
  if (!authRoot) return;
  renderAuthViews(authRoot, {
    authUi: state.authUi,
    authConfig: state.authConfig,
    currentUser: state.currentUser,
    returnLabel: state.returnTo?.label || "AgroGuide",
    onUiChange: (nextUi) => {
      state.authUi = nextUi;
      renderAuth();
    },
    onAuthSuccess: (user, opts = {}) => {
      state.currentUser = user;
      syncUserToFarmProfile(user);
      updateAuthNavbar();
      renderMore();
      if (opts.stayOnVerify) {
        state.authUi = {
          ...state.authUi,
          mode: "verify",
          busy: false,
          error: "",
          success: opts.success || "",
          devHint: opts.devHint || "",
          otpChannel: opts.otpChannel || "email",
          otpTarget: opts.otpTarget || "",
        };
        renderAuth();
        return;
      }
      const dest = state.returnTo;
      state.returnTo = null;
      if (dest && dest.nav && dest.nav !== "auth") {
        navigateTo(dest.nav, dest.subview || null);
      } else {
        navigateTo("dashboard");
      }
    },
    onBack: () => {
      const dest = state.returnTo;
      state.returnTo = null;
      if (dest && dest.nav && dest.nav !== "auth" && dest.nav !== "dashboard") {
        navigateTo(dest.nav, dest.subview || null);
      } else {
        navigateTo("home");
      }
    },
  });
}

function renderDashboard() {
  if (!dashboardRoot) return;
  renderUserDashboard(dashboardRoot, {
    dashboardData: state.dashboardData,
    currentUser: state.currentUser,
    catalog: state.catalog,
    notice: state.dashboardNotice,
    error: state.dashboardError,
    onUpdateUser: (updatedUser, notice, err) => {
      if (err) {
        state.dashboardError = err;
        state.dashboardNotice = "";
        renderDashboard();
        return;
      }
      state.currentUser = updatedUser;
      if (state.dashboardData) state.dashboardData.user = updatedUser;
      state.dashboardNotice = notice;
      state.dashboardError = "";
      syncUserToFarmProfile(updatedUser);
      updateAuthNavbar();
      renderDashboard();
    },
    onOpenVerify: (channel) => {
      state.returnTo = { nav: "dashboard", subview: null, label: "Dashboard" };
      state.authUi = {
        ...createInitialAuthUiState(),
        mode: "verify",
        otpChannel: channel,
        otpTarget: channel === "email" ? state.currentUser?.email || "" : state.currentUser?.mobile_number || "",
      };
      navigateTo("auth");
    },
    onOpenSavedReport: async (reportId) => {
      try {
        state.advisory = await getSavedAdvisory(reportId);
        state.advisoryError = null;
        renderReport();
        navigateTo("diagnose");
        reportRoot.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        state.dashboardError = err.message;
        renderDashboard();
      }
    },
    onLogout: handleLogout,
    onGoHome: () => navigateTo("home"),
  });
}

function renderTreatment() {
  renderTreatmentJourney(subviewTreatment, {
    dataset: state.karnatakaDataset,
    treatmentState: state.treatmentJourney,
    bilingual: state.bilingual,
    onChange: (next) => {
      state.treatmentJourney = next;
      renderTreatment();
    },
    onOpenExplorer: () => navigateTo("more", "karnataka"),
  });
}

function renderLocation() {
  renderLocationJourney(subviewLocation, {
    dataset: state.karnatakaDataset,
    locState: state.locationJourney,
    bilingual: state.bilingual,
    onChange: (next) => {
      state.locationJourney = next;
      renderLocation();
    },
    onDiagnose: () => navigateTo("diagnose"),
  });
}

function renderKarnataka() {
  renderKarnatakaExplorer(karnatakaRoot, {
    dataset: state.karnatakaDataset,
    filterState: state.karnatakaFilter,
    onFilterChange: (nextFilter) => {
      state.karnatakaFilter = nextFilter;
      renderKarnataka();
    },
  });
}

function renderHub() {
  if (!state.catalog) return;
  const activeEl = document.activeElement;
  const wasSearching = activeEl && activeEl.id === "hub-search-input";
  const selectionStart = wasSearching ? activeEl.selectionStart : null;

  renderAwarenessHub(hubRoot, {
    articles: state.catalog.awareness_articles,
    activeCategory: state.hubCategory,
    searchQuery: state.hubQuery,
    onFilterChange: ({ category, query }) => {
      state.hubCategory = category;
      state.hubQuery = query;
      renderHub();
    },
  });

  if (wasSearching) {
    const nextInput = document.getElementById("hub-search-input");
    if (nextInput) {
      nextInput.focus();
      if (selectionStart !== null) {
        nextInput.setSelectionRange(selectionStart, selectionStart);
      }
    }
  }
}

function renderSaved() {
  savedCountEl.textContent = String(state.savedItems.length);
  renderSavedReports(savedRoot, {
    items: state.savedItems,
    onOpenReport: async (reportId) => {
      try {
        state.advisory = await getSavedAdvisory(reportId);
        state.advisoryError = null;
        renderReport();
        navigateTo("diagnose");
        reportRoot.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        state.advisoryError = err.message;
        renderReport();
      }
    },
    onDeleteReport: async (reportId) => {
      await deleteSavedAdvisory(reportId);
      await refreshSaved();
    },
  });
}

function renderProfile() {
  renderFarmProfileView(profileRoot, {
    profile: state.farmProfile,
    catalog: state.catalog,
    bilingual: state.bilingual,
    savedNotice: state.profileSavedNotice,
    onSave: (nextProfile) => {
      state.farmProfile = nextProfile;
      saveFarmProfile(nextProfile);
      state.profileSavedNotice = true;
      state.bilingual = nextProfile.preferredLanguage === "kn";
      if (nextProfile.district) {
        state.weatherDistrict = nextProfile.district;
        state.locationJourney = createInitialLocationState(nextProfile);
      }
      updateLanguageTexts();
      updateProfilePill();
      renderAll();
    },
    onClear: () => {
      const empty = { district: "", taluk: "", mainCrops: [], preferredLanguage: "en" };
      state.farmProfile = empty;
      saveFarmProfile(empty);
      state.profileSavedNotice = false;
      state.bilingual = false;
      updateLanguageTexts();
      updateProfilePill();
      renderAll();
    },
  });
}

function renderHelp() {
  renderHelpSupportView(helpRoot, {
    bilingual: state.bilingual,
    liveSources: state.karnatakaDataset?.live_data_sources || [],
    onNavigate: (target) => navigateTo(target),
  });
}

function renderAll() {
  renderHome();
  renderCrops();
  renderDiagHelper();
  renderForm();
  renderReport();
  renderWeather();
  renderMore();
  if (state.activeNav === "more" && state.moreSubview) {
    syncMoreSubview();
  }
}

async function refreshSaved() {
  try {
    const data = await listSavedAdvisories();
    state.savedItems = data.items || [];
    savedCountEl.textContent = String(state.savedItems.length);
    renderHome();
    if (state.moreSubview === "saved") renderSaved();
    if (state.activeNav === "more" && !state.moreSubview) renderMore();
  } catch (err) {
    console.error("Could not refresh saved advisories:", err);
  }
}

async function runAdvisory({ saveToHistory = true } = {}) {
  state.loading = true;
  state.advisoryError = null;
  renderForm();
  renderReport();

  try {
    const payload = {
      crop_id: state.form.crop_id,
      custom_crop_name: state.form.custom_crop_name,
      crop_variety: state.form.crop_variety,
      growth_stage: state.form.growth_stage,
      issue_id: state.form.issue_id === "__custom__" ? "" : state.form.issue_id,
      custom_issue_text: state.form.custom_issue_text,
      severity: state.form.severity,
      days_to_harvest: state.form.days_to_harvest,
      recent_pesticide: state.form.recent_pesticide,
      pollinators_active: state.form.pollinators_active,
      soil: state.form.soil,
      save_to_history: saveToHistory,
    };

    state.advisory = await generateAdvisory(payload);
    if (saveToHistory) {
      await refreshSaved();
    }
  } catch (err) {
    state.advisoryError = err.message;
  } finally {
    state.loading = false;
    renderForm();
    renderReport();
  }
}

function bindGlobalControls() {
  document.querySelectorAll("[data-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.profileSavedNotice = false;
      navigateTo(btn.dataset.nav, null);
    });
  });

  document.getElementById("brand-home-link")?.addEventListener("click", (e) => {
    e.preventDefault();
    navigateTo("home", null);
  });

  document.getElementById("btn-farm-profile-pill")?.addEventListener("click", () => {
    state.profileSavedNotice = false;
    navigateTo("more", "profile");
  });

  document.getElementById("btn-back-to-more")?.addEventListener("click", () => {
    state.profileSavedNotice = false;
    navigateTo("more", null);
  });

  toggleLangBtn?.addEventListener("click", () => {
    state.bilingual = !state.bilingual;
    updateLanguageTexts();
    renderAll();
  });

  toggleUnitsBtn?.addEventListener("click", () => {
    state.unitMode = state.unitMode === "tank" ? "metric" : "tank";
    const isTank = state.unitMode === "tank";
    toggleUnitsBtn.setAttribute("aria-pressed", String(isTank));
    toggleUnitsLabel.textContent = isTank ? "Units: 15L Tank / Acre" : "Units: Metric (mL/L)";
    renderReport();
  });

  // Navbar Auth Controls (Login, Register, User Menu, Logout)
  document.getElementById("btn-nav-login")?.addEventListener("click", () => openAuthPage("login"));
  document.getElementById("btn-nav-register")?.addEventListener("click", () => openAuthPage("register"));

  btnUserMenu?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!userDropdown) return;
    const nextHidden = !userDropdown.hidden;
    userDropdown.hidden = nextHidden;
    btnUserMenu.setAttribute("aria-expanded", String(!nextHidden));
  });

  document.addEventListener("click", (e) => {
    if (userDropdown && !userDropdown.hidden && !e.target.closest("#auth-user-menu")) {
      userDropdown.hidden = true;
      btnUserMenu?.setAttribute("aria-expanded", "false");
    }
  });

  document.querySelectorAll("[data-auth-nav]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (userDropdown) userDropdown.hidden = true;
      btnUserMenu?.setAttribute("aria-expanded", "false");
      if (btn.dataset.authNav === "dashboard") {
        navigateTo("dashboard");
      } else if (btn.dataset.authNav === "verify") {
        state.returnTo = { nav: state.activeNav, subview: state.moreSubview, label: "AgroGuide" };
        state.authUi = {
          ...createInitialAuthUiState(),
          mode: "verify",
          otpChannel: state.currentUser?.email ? "email" : "sms",
          otpTarget: state.currentUser?.email || state.currentUser?.mobile_number || "",
        };
        navigateTo("auth");
      }
    });
  });

  document.getElementById("btn-nav-logout")?.addEventListener("click", handleLogout);
}

async function init() {
  updateLanguageTexts();
  updateProfilePill();
  updateAuthNavbar();
  bindGlobalControls();

  try {
    const [catalog, kaDataset, authConfig] = await Promise.all([
      fetchCatalog(),
      fetchKarnatakaIpm().catch((err) => {
        console.error("Could not load Karnataka IPM dataset:", err);
        return null;
      }),
      fetchAuthConfig().catch(() => null),
    ]);

    state.catalog = catalog;
    state.karnatakaDataset = kaDataset;
    state.authConfig = authConfig;

    if (getAuthToken()) {
      try {
        const me = await fetchCurrentUser();
        state.currentUser = me.user;
        syncUserToFarmProfile(me.user);
        updateAuthNavbar();
      } catch {
        setAuthToken("");
        state.currentUser = null;
        updateAuthNavbar();
      }
    }

    // Personalize default crop if saved in My Farm Profile
    const initialCropState = createInitialCropJourneyState(catalog);
    const initialForm = createInitialFormState(catalog);
    if (state.farmProfile.mainCrops?.length) {
      const matched = catalog.crops.find((c) => c.name === state.farmProfile.mainCrops[0]);
      if (matched) {
        initialCropState.cropId = matched.id;
        initialForm.crop_id = matched.id;
        initialForm.issue_id = matched.issues[0]?.id || "__custom__";
      }
    }

    state.cropJourney = initialCropState;
    state.form = initialForm;
    state.treatmentJourney = createInitialTreatmentState(kaDataset);

    renderAll();
    await refreshSaved();
    await runAdvisory({ saveToHistory: false });
  } catch (err) {
    homeRoot.innerHTML = `
      <div class="card">
        <div class="alert-item danger">
          <span class="alert-title">Startup Error</span>
          <span>${err.message}</span>
        </div>
      </div>
    `;
  }
}

init();
