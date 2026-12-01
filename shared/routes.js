(function initRouteMap(globalScope) {
  function normalizePathname(pathname) {
    return String(pathname || "").replace(/\\/g, "/").toLowerCase();
  }

  function computeRootPrefix(pathname) {
    const normalized = normalizePathname(pathname);
    if (
      normalized.includes("/resident/") ||
      normalized.includes("/staff/") ||
      normalized.includes("/admin/") ||
      normalized.includes("/system-admin/")
    ) {
      return "../";
    }
    return "";
  }

  const normalizedPath = normalizePathname(globalScope.location?.pathname);
  const rootPrefix = computeRootPrefix(globalScope.location?.pathname);
  const inResidentFolder = normalizedPath.includes("/resident/");
  const residentFolderPrefix = inResidentFolder ? "" : "resident/";

  const ROUTES = {
    common: {
      landing: `${rootPrefix}index.html`,
      maintenance: `${rootPrefix}maintenance.html`
    },
    entry: {
      residentLogin: `${rootPrefix}login.html`,
      staffLogin: `${rootPrefix}login.html`
    },
    // Barangay Secretary: one portal that covers the old staff pages and the old admin pages.
    staff: {
      login: `${rootPrefix}login.html`,
      dashboard: `${rootPrefix}staff/staff-dashboard.html`
    },
    // Barangay Administrator: the system reports and analytics.
    admin: {
      login: `${rootPrefix}login.html`,
      dashboard: `${rootPrefix}admin/reports.html`
    },
    systemAdmin: {
      login: `${rootPrefix}login.html`,
      dashboard: `${rootPrefix}system-admin/sysad-dashboard.html`
    },
    resident: {
      login: `${rootPrefix}login.html`,
      dashboard: `${residentFolderPrefix}dashboard.html`,
      serviceRequests: `${residentFolderPrefix}service-requests.html`,
      appointments: `${residentFolderPrefix}appointments.html`,
      notifications: `${residentFolderPrefix}notifications.html`,
      requestHistory: `${residentFolderPrefix}request-history.html`,
      changePassword: `${residentFolderPrefix}change-password.html`
    }
  };

  function logout() {
    sessionStorage.removeItem("adminAuth");
    sessionStorage.removeItem("residentAuth");
    sessionStorage.removeItem("selectedRequest");
    localStorage.removeItem("adminAuth");
    localStorage.removeItem("residentAuth");
    globalScope.location.href = ROUTES.common.landing;
  }

  globalScope.APP_ROUTES = ROUTES;
  globalScope.APP_NAV = { logout };

  // ONE place for the backend address. Every page and script reads window.API_BASE_URL (set below).
  // To point this browser at another server (e.g. testing), run in the console:
  //   localStorage.setItem("sb_api_base", "http://localhost:4000")   (remove with localStorage.removeItem("sb_api_base"))
  const PRODUCTION_API_BASE_URL = "https://serbisyoburgos-ver-26.onrender.com";

  function inferApiBaseUrl() {
    try {
      const saved = (globalScope.localStorage && globalScope.localStorage.getItem("sb_api_base")) || "";
      if (/^https?:\/\//i.test(saved.trim())) return saved.trim().replace(/\/$/, "");
    } catch (_e) {
      /* storage blocked: ignore */
    }
    try {
      const href = globalScope.location?.href;
      if (!href || href.startsWith("file:")) return PRODUCTION_API_BASE_URL;
      const u = new URL(href);
      // localhost / 127.0.0.1 / private IPs = local dev, use :4000
      const isLocal =
        u.hostname === "localhost" ||
        u.hostname === "127.0.0.1" ||
        u.hostname.startsWith("192.168.") ||
        u.hostname.startsWith("10.");
      if (isLocal) {
        return `${u.protocol}//${u.hostname}:4000`;
      }
    } catch (_e) {
      /* ignore */
    }
    // Any other host (Vercel, Render, custom domain) → use the real backend
    return PRODUCTION_API_BASE_URL;
  }

  const existingApi = typeof globalScope.API_BASE_URL === "string" ? globalScope.API_BASE_URL.trim() : "";
  if (!existingApi) {
    globalScope.API_BASE_URL = inferApiBaseUrl();
  }
  globalScope.SB_CONFIG = { API_BASE_URL: String(globalScope.API_BASE_URL).replace(/\/$/, "") };
})(window);