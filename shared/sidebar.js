/**
 * Shared sidebar component (SerbisyoBurgos).
 *
 * Every portal page used to carry its own copy of the sidebar markup. Now a page just calls it:
 *
 *   a script tag with src="../shared/sidebar.js" and data-portal="staff"
 *
 * Put the tag exactly where the sidebar used to be (before the main content). The script writes a
 * real aside element in its place, so the page's existing CSS and scripts keep working unchanged.
 *
 *   data-portal   required: "resident" | "staff" (Barangay Secretary) | "admin" (Barangay Administrator) | "system-admin"
 *   data-active   optional: href of the item to highlight (default: detected from the page's file name)
 *
 * An item may carry group: "Label" to start a new collapsible section in the menu (used by the staff portal).
 * The section holding the current page opens by itself; the others stay closed until clicked.
 * To add, rename or reorder a menu item, edit PORTALS below. It changes on every page of that portal.
 *
 * Open / close: every sidebar has a close button, and a menu button appears when it is closed.
 * The choice is remembered (localStorage "sb-collapsed"). On phones and small windows (900px or
 * less) the sidebar starts closed and opens on top of the page.
 */
(function (global) {
  "use strict";

  var LOGOUT_ICON =
    '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" style="margin-right: 8px;">' +
    '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>' +
    '<polyline points="16 17 21 12 16 7"></polyline>' +
    '<line x1="21" y1="12" x2="9" y2="12"></line></svg>';

  var CHEVRON =
    '<svg class="nav-group-chevron" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>';

  var PORTALS = {
    resident: {
      linkClass: "nav-link",
      wrapLabel: false,
      logoStyle: ' style="width: 32px;"',
      items: [
      { href: "dashboard.html", label: "Dashboard",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"></rect></svg>" },
      { href: "service-requests.html", label: "Service Requests",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"></path><polyline points=\"14 2 14 8 20 8\"></polyline><line x1=\"16\" y1=\"13\" x2=\"8\" y2=\"13\"></line><line x1=\"16\" y1=\"17\" x2=\"8\" y2=\"17\"></line><polyline points=\"10 9 9 9 8 9\"></polyline></svg>" },
      { href: "appointments.html", label: "Appointments",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" ry=\"2\"></rect><line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"></line><line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"></line><line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"></line></svg>" },
      { href: "notifications.html", label: "Bulletin Board",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9\"></path><path d=\"M13.73 21a2 2 0 0 1-3.46 0\"></path></svg>" },
      { href: "request-history.html", label: "Request History",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><circle cx=\"12\" cy=\"12\" r=\"10\"></circle><polyline points=\"12 6 12 12 16 14\"></polyline></svg>" }
    ],
      footer: function () {
        return (
          '<div class="user-profile" id="residentProfileBtn" style="cursor: pointer;">' +
            '<div class="user-avatar" id="residentSidebarAvatar" aria-hidden="true">?</div>' +
            '<div class="user-info">' +
              '<span class="user-name" id="residentSidebarName">Resident</span>' +
              '<span class="user-role">View Profile</span>' +
            "</div>" +
          "</div>" +
          '<a href="landing.html" class="logout-btn" onclick="handleLogout(event)">' + LOGOUT_ICON + "<span>Logout</span></a>"
        );
      }
    },
    // Barangay Secretary: the single barangay-side portal. It merges the old "staff" and "admin" menus.
    // Staff pages style links as .nav-link and the (moved) admin pages as .nav-item, so both names are
    // rendered; each page's own CSS only defines one of them.
    staff: {
      linkClass: "nav-link nav-item",
      wrapLabel: false,
      logoStyle: ' width="32"',
      // Staff pages attach their own logout handler to #adminLogoutBtn and re-point #dashboardHomeLink.
      itemIds: { "staff-dashboard.html": "dashboardHomeLink" },
      items: [
      { group: "Daily work", href: "staff-dashboard.html", label: "Dashboard",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"></rect></svg>" },
      { href: "request-processing.html", label: "Request Processing",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <path d=\"M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2\"></path> <rect x=\"8\" y=\"2\" width=\"8\" height=\"4\" rx=\"1\" ry=\"1\"></rect> <path d=\"M9 14l2 2 4-4\"></path> </svg>" },
      { href: "appointment-scheduling.html", label: "Appointment Scheduling",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <rect x=\"3\" y=\"4\" width=\"18\" height=\"18\" rx=\"2\" ry=\"2\"></rect> <line x1=\"16\" y1=\"2\" x2=\"16\" y2=\"6\"></line> <line x1=\"8\" y1=\"2\" x2=\"8\" y2=\"6\"></line> <line x1=\"3\" y1=\"10\" x2=\"21\" y2=\"10\"></line> </svg>" },
      { href: "document-generator.html", label: "Document Generator",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"> <path d=\"M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z\"></path> <polyline points=\"14 2 14 8 20 8\"></polyline> <line x1=\"12\" y1=\"18\" x2=\"12\" y2=\"12\"></line> <line x1=\"9\" y1=\"15\" x2=\"15\" y2=\"15\"></line> </svg>" },
      { group: "Records", href: "resident-profiling.html", label: "Resident Profiling",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><path d=\"M23 21v-2a4 4 0 0 0-3-3.87\"></path><path d=\"M16 3.13a4 4 0 0 1 0 7.75\"></path></svg>" },
      { href: "animal-vaccine-tracker.html", label: "Animal Vaccine Tracker",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z\"></path><path d=\"M9 12l2 2 4-4\"></path></svg>" },
      { group: "Community", href: "announcements.html", label: "Announcements",
        icon: "<svg width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9\"></path></svg>" },
      { href: "surveys.html", label: "Surveys",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M9 11l3 3L22 4\"></path><path d=\"M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11\"></path></svg>" },
      { group: "Settings", href: "service-mngmt.html", label: "Portal Configuration",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"></rect></svg>" },
      { href: "user-role.html", label: "Resident Accounts",
        icon: "<svg width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path d=\"M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z\"></path></svg>" },
    ],
      footer: function () {
        // Pages with a #adminLogoutBtn listener use that; pages that define handleLogout(event) use the onclick.
        return '<a href="../index.html" class="logout-btn" id="adminLogoutBtn" onclick="if (window.handleLogout) { handleLogout(event); }">' + LOGOUT_ICON + "<span>Logout</span></a>";
      }
    },
    admin: {
      linkClass: "nav-item",
      wrapLabel: true,
      logoStyle: "",
      items: [
      { href: "reports.html", label: "Reports",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><line x1=\"18\" y1=\"20\" x2=\"18\" y2=\"10\"></line><line x1=\"12\" y1=\"20\" x2=\"12\" y2=\"4\"></line><line x1=\"6\" y1=\"20\" x2=\"6\" y2=\"14\"></line></svg>" },
      { href: "analytics.html", label: "Analytics",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><polyline points=\"22 12 18 12 15 21 9 3 6 12 2 12\"></polyline></svg>" },
      // { href: "accounts.html", label: "Accounts",
      //   icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><path d=\"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2\"></path><circle cx=\"9\" cy=\"7\" r=\"4\"></circle><line x1=\"19\" y1=\"8\" x2=\"19\" y2=\"14\"></line><line x1=\"22\" y1=\"11\" x2=\"16\" y2=\"11\"></line></svg>" },
      { href: "audit-logs.html", label: "Audit Trail & Activity Logs",
        icon: "<svg width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01\"></path></svg>" },
      { href: "sms-logs.html", label: "SMS Log",
        icon: "<svg width=\"20\" height=\"20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\"><path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z\"></path></svg>" }
      ],
      footer: function () {
        return '<a href="../index.html" class="logout-btn" onclick="handleLogout(event)">' + LOGOUT_ICON + "<span>Logout</span></a>";
      }
    },
    "system-admin": {
      linkClass: "nav-item",
      wrapLabel: true,
      logoStyle: "",
      items: [
      { href: "sysad-dashboard.html", label: "Dashboard",
        icon: "<svg width=\"20\" height=\"20\" viewBox=\"0 0 24 24\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"><rect x=\"3\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"3\" width=\"7\" height=\"7\"></rect><rect x=\"14\" y=\"14\" width=\"7\" height=\"7\"></rect><rect x=\"3\" y=\"14\" width=\"7\" height=\"7\"></rect></svg>" },
      // { href: "audit-logs.html", label: "Audit Trail & Activity Logs",
      //   icon: "<svg fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"> <path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01\"></path> </svg>" },
      // { href: "sms-logs.html", label: "SMS Log",
      //   icon: "<svg fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"> <path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z\"></path> </svg>" },
      { href: "sys-config.html", label: "Configuration & Maintenance",
        icon: "<svg fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"> <path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z\"></path> <path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M15 12a3 3 0 11-6 0 3 3 0 016 0z\"></path> </svg>" },
      { href: "backup-recovery.html", label: "Data Backup & Recovery",
        icon: "<svg fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" viewBox=\"0 0 24 24\" xmlns=\"http://www.w3.org/2000/svg\"> <path stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15\"></path> </svg>" }
    ],
      footer: function () {
        return '<a href="../index.html" class="logout-btn" onclick="handleLogout(event)">' + LOGOUT_ICON + "<span>Logout</span></a>";
      }
    }
  };

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function fileName(path) {
    var clean = String(path || "").split("#")[0].split("?")[0];
    return clean.substring(clean.lastIndexOf("/") + 1).toLowerCase();
  }

  /** Builds the sidebar HTML for a portal. Exposed for tests and for pages that render it themselves. */
  function buildSidebar(portalKey, activeHref) {
    var portal = PORTALS[portalKey];
    if (!portal) throw new Error('sidebar.js: unknown data-portal "' + portalKey + '".');
    var active = fileName(activeHref || global.location.pathname);

    // Items with a group label start a collapsible section. The section holding the current page starts open.
    var flat = "";
    var groups = [];
    portal.items.forEach(function (item) {
      var isActive = fileName(item.href) === active;
      var id = portal.itemIds && portal.itemIds[item.href];
      var label = portal.wrapLabel ? "<span>" + escapeHtml(item.label) + "</span>" : escapeHtml(item.label);
      var linkHtml =
        '<a href="' + item.href + '" class="' + portal.linkClass + (isActive ? " active" : "") + '"' +
        (id ? ' id="' + id + '"' : "") +
        (isActive ? ' aria-current="page"' : "") + ">" +
        item.icon + label + "</a>";
      if (item.group) groups.push({ label: item.group, html: "", open: false });
      if (groups.length) {
        var g = groups[groups.length - 1];
        g.html += linkHtml;
        if (isActive) g.open = true;
      } else {
        flat += linkHtml;
      }
    });
    var links =
      flat +
      groups.map(function (g, i) {
        var panelId = "nav-group-" + i;
        return (
          '<div class="nav-group' + (g.open ? " open" : "") + '">' +
            '<button type="button" class="nav-group-toggle" aria-expanded="' + (g.open ? "true" : "false") +
              '" aria-controls="' + panelId + '"><span>' + escapeHtml(g.label) + "</span>" + CHEVRON + "</button>" +
            '<div class="nav-group-items" id="' + panelId + '"><div>' + g.html + "</div></div>" +
          "</div>"
        );
      }).join("");

    return (
      "<aside" + (portal.items.some(function (i) { return i.group; }) ? ' class="has-groups"' : "") + ">" +
        '<div class="sidebar-header">' +
          '<img src="../asset/logo.png" alt="Logo"' + portal.logoStyle + ">" +
          "<span>SerbisyoBurgos</span>" +
        "</div>" +
        "<nav>" + links + "</nav>" +
        '<div class="sidebar-footer">' + portal.footer() + "</div>" +
      "</aside>"
    );
  }


  var CLOSE_ICON =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="11 17 6 12 11 7"></polyline>' +
    '<polyline points="18 17 13 12 18 7"></polyline></svg>';
  var MENU_ICON =
    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="3" y1="6" x2="21" y2="6"></line>' +
    '<line x1="3" y1="12" x2="21" y2="12"></line><line x1="3" y1="18" x2="21" y2="18"></line></svg>';

  var STORAGE_KEY = "sb-collapsed";
  var MOBILE_QUERY = "(max-width: 900px)";
  var SIDEBAR_WIDTH = "260px";

  // Pages size the layout with --sidebar-width (the sidebar's width and the main content's left margin),
  // so setting it to 0 when closed lets the content fill the screen with no change to any page.
  var CSS =
    "aside{transition:transform .25s ease,visibility 0s;z-index:100}" +
    "main{transition:margin-left .25s ease,width .25s ease}" +
    "html.sb-collapsed{--sidebar-width:0px !important}" +
    "html.sb-collapsed aside{width:" + SIDEBAR_WIDTH + ";transform:translateX(-100%);visibility:hidden;" +
      "transition:transform .25s ease,visibility 0s linear .25s}" +
    "html.sb-collapsed main{padding-top:4.5rem !important}" +
    ".sb-toggle,.sb-open{display:flex;align-items:center;justify-content:center;border:0;cursor:pointer;font-family:inherit}" +
    ".sb-toggle{position:absolute;top:12px;right:12px;width:34px;height:34px;border-radius:10px;" +
      "background:rgba(255,255,255,.18);color:#fff;transition:background .15s}" +
    ".sb-toggle:hover{background:rgba(255,255,255,.32)}" +
    ".sb-open{display:none;position:fixed;top:14px;left:14px;z-index:101;width:42px;height:42px;border-radius:12px;" +
      "background:#5f9632;color:#fff;box-shadow:0 4px 12px rgba(4,61,46,.28)}" +
    ".sb-open:hover{background:#4f8029}" +
    "html.sb-collapsed .sb-open{display:flex}" +
    ".sb-toggle:focus-visible,.sb-open:focus-visible{outline:3px solid #bbf7d0;outline-offset:2px}" +
    ".sb-backdrop{display:none}" +
    "@media (max-width:900px){" +
      "html{--sidebar-width:0px !important}" +
      "aside{width:" + SIDEBAR_WIDTH + " !important}" +
      "html:not(.sb-collapsed) aside{box-shadow:0 0 40px rgba(0,0,0,.3)}" +
      "html:not(.sb-collapsed) .sb-backdrop{display:block;position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:99}" +
    "}" +
    "aside nav{min-height:0;overflow-y:auto}" +
    ".nav-group-toggle{display:flex;align-items:center;justify-content:space-between;width:100%;padding:.65rem .75rem;margin:0 0 .15rem;border:0;border-radius:10px;background:transparent;color:#fff;font:inherit;font-size:.92rem;font-weight:600;text-align:left;cursor:pointer;transition:background .15s}" +
    ".nav-group-toggle:hover,.nav-group.open>.nav-group-toggle{background:rgba(255,255,255,.12)}" +
    ".nav-group-toggle:focus-visible{outline:3px solid #bbf7d0;outline-offset:2px}" +
    ".nav-group-chevron{flex:none;transition:transform .2s ease}" +
    ".nav-group.open .nav-group-chevron{transform:rotate(180deg)}" +
    ".nav-group-items{display:grid;grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .2s ease,visibility 0s linear .2s}" +
    ".nav-group.open .nav-group-items{grid-template-rows:1fr;visibility:visible;transition:grid-template-rows .2s ease,visibility 0s}" +
    ".nav-group-items>div{overflow:hidden;min-height:0;padding:.1rem 0 .25rem .4rem}" +
    "html{scrollbar-width:thin;scrollbar-color:#cbd5e1 transparent}" +
    "*::-webkit-scrollbar{width:8px;height:8px}*::-webkit-scrollbar-track{background:transparent}" +
    "*::-webkit-scrollbar-thumb{background:#cbd5e1;border-radius:999px;border:2px solid transparent;background-clip:content-box}" +
    "*::-webkit-scrollbar-thumb:hover{background:#94a3b8;background-clip:content-box}" +
    "aside nav{scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.35) transparent}" +
    "aside nav::-webkit-scrollbar{width:6px}aside nav::-webkit-scrollbar-thumb{background:rgba(255,255,255,.3);background-clip:border-box;border:0}" +
    "aside nav::-webkit-scrollbar-thumb:hover{background:rgba(255,255,255,.5);background-clip:border-box}" +
    "aside.has-groups nav{padding:.5rem .6rem}" +
    "aside.has-groups nav a{padding:.5rem .7rem;margin-bottom:.125rem;gap:.65rem;font-size:.9rem}" +
    "aside.has-groups .sidebar-header{padding-top:1.1rem;padding-bottom:.6rem}" +
    "aside.has-groups .sidebar-footer{padding-top:.9rem;padding-bottom:.9rem}" +
    "@media (prefers-reduced-motion:reduce){aside,main{transition:none !important}}" +
    "@media print{.sb-toggle,.sb-open,.sb-backdrop{display:none !important}}";

  // Safety net for every portal page (this file is loaded by all of them):
  //  1) the sidebar is as tall as the VISIBLE screen (100dvh), so Logout is never pushed under a phone's browser bar;
  //  2) every pop-up form/dialog fits the screen and scrolls inside itself when its content is taller;
  //  3) wide two-column forms stack on phones.
  // Selectors inside :where() have zero specificity, so a page's own width / max-height / overflow still wins.
  var DIALOG_OVERLAYS =
    ".modal-overlay,.dlg-overlay,.cam-overlay,.rps-overlay,.sbr-overlay,.resident-profile-overlay,#sbCredOverlay";
  var RESPONSIVE_CSS =
    "aside{height:100vh;height:100dvh;max-height:100vh;max-height:100dvh}" +
    "aside .sidebar-header{flex:none}" +
    "aside nav{flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}" +
    "aside .sidebar-footer{flex:none;padding-bottom:max(.9rem,env(safe-area-inset-bottom))}" +
    ":where(" + DIALOG_OVERLAYS + "){box-sizing:border-box;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}" +
    ":where(" + DIALOG_OVERLAYS + ")>:where(*){box-sizing:border-box;max-width:100%;max-height:calc(100vh - 2rem);" +
      "max-height:calc(100dvh - 2rem);overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch}" +
    // <main> sits in a flex row: without min-width:0 it grows to its widest child and the whole page gets wider than the phone.
    "main{min-width:0;max-width:100%}" +
    "@media (max-width:900px){" +
      "main{padding-left:1rem !important;padding-right:1rem !important}" +
      ".top-bar,.header-section,.welcome-section,.search-filter-bar,.filter-bar,.page-header,.section-header{flex-wrap:wrap;gap:.75rem}" +
      "main img,main video,main canvas,main select,main input{max-width:100%}" +
      "main [style*='display:flex'],main [style*='display: flex']{flex-wrap:wrap}" +
      "main [style*='white-space:nowrap'],main [style*='white-space: nowrap']{white-space:normal !important}" +
      "main [style*='grid-template-columns']{grid-template-columns:repeat(auto-fit,minmax(150px,1fr)) !important}" +
      "main img,main video,main canvas{max-width:100%}" +
      ".sb-table-scroll{overflow-x:auto;max-width:100%;-webkit-overflow-scrolling:touch}" +
    "}" +
    // Chatbot window: fixed 480px tall used to run off the top of short screens. Keep it inside the visible screen.
    ".chat-window{height:480px;height:min(480px,calc(100vh - 7.5rem));height:min(480px,calc(100dvh - 7.5rem));" +
      "max-width:calc(100vw - 2rem)}" +
    ".chat-body{min-height:0}" +
    "@media (max-width:480px){.chat-window{right:1rem !important;width:calc(100vw - 2rem) !important;bottom:5.5rem !important}}" +
    "@media (max-height:700px){" +
      "aside .sidebar-header{padding-top:.6rem !important;padding-bottom:.4rem !important;gap:.3rem !important}" +
      "aside .sidebar-header img{width:44px !important;height:44px !important}" +
      "aside .sidebar-footer{padding-top:.5rem !important}" +
    "}" +
    "@media (max-width:640px){" +
      ".modal-overlay{padding:.75rem}" +
      ".modal-content,.modal,.user-modal,.dlg,.modal-window{padding:1.25rem !important}" +
      ".modal-window{flex-direction:column;gap:1rem !important}" +
      ".form-grid,.inclusion-grid{grid-template-columns:1fr !important;gap:0 1rem !important}" +
      ".modal-actions{flex-wrap:wrap}" +
    "}";

  function isMobile() {
    return !!(global.matchMedia && global.matchMedia(MOBILE_QUERY).matches);
  }

  function readSaved() {
    try {
      return global.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (_e) {
      return false;
    }
  }

  /** Adds the open / close behaviour. Safe to call once per page. */
  function setupToggle(asideEl) {
    var doc = global.document;
    var root = doc.documentElement;
    if (!asideEl || root.getAttribute("data-sb-ready") === "1") return;
    root.setAttribute("data-sb-ready", "1");

    var style = doc.createElement("style");
    style.id = "app-sidebar-style";
    // Barangay seal in the sidebar header: bigger, and no extra ring/padding (the seal has its own ring).
    var LOGO_CSS = "aside .sidebar-header img{width:76px !important;height:76px !important;padding:0 !important;border:0 !important;background:transparent !important;border-radius:0 !important;object-fit:contain}";
    style.textContent = CSS + LOGO_CSS + RESPONSIVE_CSS;
    doc.head.appendChild(style);

    var closeBtn = doc.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "sb-toggle";
    closeBtn.setAttribute("aria-label", "Close sidebar");
    closeBtn.setAttribute("title", "Close sidebar");
    closeBtn.innerHTML = CLOSE_ICON;
    asideEl.appendChild(closeBtn);

    var openBtn = doc.createElement("button");
    openBtn.type = "button";
    openBtn.className = "sb-open";
    openBtn.setAttribute("aria-label", "Open sidebar");
    openBtn.setAttribute("title", "Open sidebar");
    openBtn.innerHTML = MENU_ICON;
    asideEl.insertAdjacentElement("afterend", openBtn);

    var backdrop = doc.createElement("div");
    backdrop.className = "sb-backdrop";
    backdrop.setAttribute("aria-hidden", "true");
    openBtn.insertAdjacentElement("afterend", backdrop);

    var collapsed = false;
    function apply(next, save) {
      collapsed = !!next;
      root.classList.toggle("sb-collapsed", collapsed);
      asideEl.setAttribute("aria-hidden", collapsed ? "true" : "false");
      closeBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      openBtn.setAttribute("aria-expanded", collapsed ? "false" : "true");
      if (save && !isMobile()) {
        try {
          global.localStorage.setItem(STORAGE_KEY, collapsed ? "1" : "0");
        } catch (_e) { /* private mode: just don't remember it */ }
      }
      // Charts and tables size themselves to the page width, so tell them once the slide finishes.
      global.setTimeout(function () { global.dispatchEvent(new global.Event("resize")); }, 290);
    }

    closeBtn.addEventListener("click", function () { apply(true, true); });
    openBtn.addEventListener("click", function () { apply(false, true); if (isMobile()) closeBtn.focus(); else closeBtn.focus(); });
    backdrop.addEventListener("click", function () { apply(true, false); });
    doc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && isMobile() && !collapsed) { apply(true, false); openBtn.focus(); }
    });

    // Tables are wider than a phone: give each one its own sideways scroll instead of stretching the page.
    function wrapTables() {
      Array.prototype.forEach.call(doc.querySelectorAll("main table"), function (t) {
        var p = t.parentElement;
        while (p && p !== doc.body) {
          var ox = global.getComputedStyle(p).overflowX;
          if (ox === "auto" || ox === "scroll") return;
          p = p.parentElement;
        }
        var box = doc.createElement("div");
        box.className = "sb-table-scroll";
        t.parentNode.insertBefore(box, t);
        box.appendChild(t);
      });
    }
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", wrapTables); else wrapTables();

    // Phones always start closed (it opens on top of the page); desktops remember the last choice.
    apply(isMobile() ? true : readSaved(), false);

    var mq = global.matchMedia ? global.matchMedia(MOBILE_QUERY) : null;
    if (mq) {
      var onChange = function () { apply(isMobile() ? true : readSaved(), false); };
      if (mq.addEventListener) mq.addEventListener("change", onChange);
      else if (mq.addListener) mq.addListener(onChange);
    }
  }

  /** Makes the labelled sections open and close (one open at a time). Safe to call once per sidebar. */
  function setupGroups(asideEl) {
    if (!asideEl) return;
    asideEl.addEventListener("click", function (e) {
      var btn = e.target && e.target.closest ? e.target.closest(".nav-group-toggle") : null;
      if (!btn || !asideEl.contains(btn)) return;
      var group = btn.parentNode;
      var willOpen = !group.classList.contains("open");
      Array.prototype.forEach.call(asideEl.querySelectorAll(".nav-group.open"), function (g) {
        g.classList.remove("open");
        g.querySelector(".nav-group-toggle").setAttribute("aria-expanded", "false");
      });
      if (willOpen) {
        group.classList.add("open");
        btn.setAttribute("aria-expanded", "true");
      }
    });
  }

  global.AppSidebar = { build: buildSidebar, portals: PORTALS, setupToggle: setupToggle, setupGroups: setupGroups };

  // Auto-render in place when loaded with <script data-portal="...">.
  var script = global.document && (global.document.currentScript || global.document.querySelector("script[data-portal][src$='sidebar.js']"));
  if (script && script.getAttribute("data-portal")) {
    script.insertAdjacentHTML("beforebegin", buildSidebar(script.getAttribute("data-portal"), script.getAttribute("data-active")));
    var asideEl = script.previousElementSibling; // grab it first: setupToggle adds sibling nodes after the aside
    setupToggle(asideEl);
    setupGroups(asideEl);
  }
})(typeof window !== "undefined" ? window : this);