/* Slate — desk enhancements */

(function () {
  "use strict";

  var SIDEBAR_COLLAPSED_KEY = "emeron_sidebar_collapsed";

  function currentSlug() {
    var m = window.location.pathname.match(/\/app\/([^/?#]+)/);
    return m ? decodeURIComponent(m[1]).toLowerCase() : "";
  }

  function slugify(name) {
    return (name || "").toLowerCase().replace(/\s+/g, "-");
  }

  /* Active workspace highlight */
  function highlightActive() {
    var slug = currentSlug();
    var links = document.querySelectorAll(".em-nav-link");
    if (!links.length) return;

    links.forEach(function (a) { a.classList.remove("active"); });
    document.querySelectorAll(".em-nav-item.has-active-child, .em-nav-group.has-active")
      .forEach(function (n) {
        n.classList.remove("has-active-child");
        n.classList.remove("has-active");
      });

    var best = null;
    links.forEach(function (a) {
      var s = a.getAttribute("data-slug") || slugify(a.getAttribute("data-name"));
      if (s && slug && (s === slug || slug.indexOf(s + "/") === 0)) {
        if (!best || s.length > (best.getAttribute("data-slug") || "").length) {
          best = a;
        }
      }
    });

    if (!best) return;
    best.classList.add("active");

    var cursor = best.parentElement;
    while (cursor) {
      if (cursor.classList && cursor.classList.contains("em-nav-item") && cursor.classList.contains("has-children")) {
        cursor.classList.add("em-open");
        cursor.classList.add("has-active-child");
      }
      if (cursor.classList && cursor.classList.contains("em-nav-group")) {
        cursor.classList.add("has-active");
      }
      cursor = cursor.parentElement;
    }
  }

  /* Parent nav item expand/collapse */
  function bindItemToggles() {
    document.querySelectorAll(".em-nav-item.has-children > .em-nav-link").forEach(function (link) {
      if (link.dataset.emBound) return;
      link.dataset.emBound = "1";

      link.addEventListener("click", function (e) {
        var chevron = e.target.closest(".em-nav-chevron");
        var wrapper = link.parentElement;
        if (chevron) {
          e.preventDefault();
          wrapper.classList.toggle("em-open");
          return;
        }
        wrapper.classList.add("em-open");
        if (typeof frappe !== "undefined" && frappe.set_route) {
          var href = link.getAttribute("href") || "";
          if (href.startsWith("/app/")) {
            e.preventDefault();
            var parts = href.replace(/^\/app\//, "").split("/");
            frappe.set_route.apply(frappe, parts);
          }
        }
      });
    });
  }

  /* Group header collapse */
  function bindGroupToggles() {
    document.querySelectorAll(".em-nav-group-title").forEach(function (title) {
      if (title.dataset.emBound) return;
      title.dataset.emBound = "1";
      title.addEventListener("click", function () {
        title.parentElement.classList.toggle("em-group-collapsed");
      });
    });
  }

  /* Sidebar tabs */
  function bindTabs() {
    var tabs = document.querySelectorAll(".em-sidebar-tabs .em-tab");
    tabs.forEach(function (btn) {
      if (btn.dataset.emBound) return;
      btn.dataset.emBound = "1";
      btn.addEventListener("click", function () {
        tabs.forEach(function (t) { t.classList.remove("active"); });
        btn.classList.add("active");
      });
    });
  }

  /* Sidebar search filter */
  function bindSearch() {
    var input = document.querySelector(".em-search-input");
    if (!input || input.dataset.emBound) return;
    input.dataset.emBound = "1";
    input.addEventListener("input", function () {
      var q = input.value.trim().toLowerCase();
      document.querySelectorAll(".em-nav-item").forEach(function (item) {
        var lbl = item.querySelector(".em-nav-label");
        var text = lbl ? lbl.textContent.toLowerCase() : "";
        var matched = !q || text.indexOf(q) !== -1;
        item.style.display = matched ? "" : "none";
        if (q && matched) {
          var cursor = item.parentElement;
          while (cursor) {
            if (cursor.classList && cursor.classList.contains("em-nav-item")) {
              cursor.classList.add("em-open");
            }
            cursor = cursor.parentElement;
          }
        }
      });
    });
  }

  /* Navbar hamburger → toggles sidebar */
  function injectSidebarToggle() {
    var navbar = document.querySelector(".navbar > .container");
    if (!navbar) return;
    if (navbar.querySelector(".em-sidebar-toggle")) return;

    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "em-sidebar-toggle";
    btn.setAttribute("aria-label", "Toggle sidebar");
    btn.innerHTML =
      '<svg viewBox="0 0 24 24"><line x1="3" y1="12" x2="21" y2="12"/>' +
      '<line x1="3" y1="6" x2="21" y2="6"/>' +
      '<line x1="3" y1="18" x2="21" y2="18"/></svg>';

    btn.addEventListener("click", function () {
      if (window.innerWidth <= 991) {
        document.querySelector(".em-sidebar")?.classList.toggle("em-mobile-open");
      } else {
        document.body.classList.toggle("em-sidebar-collapsed");
        try {
          localStorage.setItem(
            SIDEBAR_COLLAPSED_KEY,
            document.body.classList.contains("em-sidebar-collapsed") ? "1" : "0"
          );
        } catch (e) {}
      }
    });

    navbar.insertBefore(btn, navbar.firstChild);
  }

  /* Restore collapsed state on reload */
  function restoreCollapse() {
    try {
      if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1") {
        document.body.classList.add("em-sidebar-collapsed");
      }
    } catch (e) {}
  }

  /* Navbar search placeholder */
  function improveNavbarSearch() {
    var input = document.getElementById("navbar-search");
    if (input) input.placeholder = "Search or type a command (Ctrl + G)";
  }

  /* --------------------------------------------------------------
   * Form meta chips
   *
   * Frappe renders Assigned-To / Attachments / Tags / Shared inside
   * .layout-side-section > .form-sidebar on form pages. CSS keeps that
   * sidebar hidden, but the DOM stays in place so we can:
   *   1. Count the live items in it (assignees, attachments, tags).
   *   2. Programmatically click its native add-buttons to open the
   *      standard Frappe dialogs — no API reinvention.
   *
   * The chips themselves are injected into the page-head .title-area,
   * right after the status badge. They always show the current counts
   * and give a one-click surface for the four actions.
   * ------------------------------------------------------------ */

  // Compact single-path feather icons so we don't depend on Frappe's
  // icon sprite being loaded.
  var EM_CHIP_ICONS = {
    assigned:
      '<circle cx="9" cy="7" r="4"/><path d="M17 11l2 2 4-4"/>' +
      '<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/>',
    attachments:
      '<path d="M21.44 11.05l-9.19 9.19a6 6 0 01-8.49-8.49l9.19-9.19' +
      'a4 4 0 015.66 5.66l-9.2 9.19a2 2 0 01-2.83-2.83l8.49-8.48"/>',
    tags:
      '<path d="M20.59 13.41L13.42 20.58a2 2 0 01-2.83 0L2 12V2h10l8.59 8.59a2 2 0 010 2.82z"/>' +
      '<line x1="7" y1="7" x2="7.01" y2="7"/>',
    shared:
      '<circle cx="18" cy="5"  r="3"/><circle cx="6"  cy="12" r="3"/>' +
      '<circle cx="18" cy="19" r="3"/>' +
      '<line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>' +
      '<line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>'
  };

  /* Build an <svg> wrapper around one of the icon path groups above */
  function emChipSvg(key) {
    return '<svg viewBox="0 0 24 24">' + (EM_CHIP_ICONS[key] || "") + "</svg>";
  }

  /* Build the markup for one chip. Count 0 renders as "+". */
  function emBuildChipHTML(opts) {
    var count = opts.count || 0;
    var hasContent = count > 0 ? " has-content" : "";
    var avatars = "";

    if (opts.avatars && opts.avatars.length) {
      avatars = '<span class="em-chip-avatars">';
      for (var i = 0; i < Math.min(opts.avatars.length, 3); i++) {
        avatars +=
          '<span class="em-chip-avatar">' +
          (opts.avatars[i] || "?") +
          "</span>";
      }
      avatars += "</span>";
    }

    var label =
      '<span class="em-chip-count">' +
      (count > 0 ? "+" + count : "+") +
      "</span>";

    return (
      '<button type="button" class="em-meta-chip' + hasContent +
      '" data-em-chip="' + opts.key + '" title="' + opts.title + '">' +
      emChipSvg(opts.icon) + avatars + label + "</button>"
    );
  }

  /* Count how many <li> or row items live inside a given sidebar
     section, ignoring the "add" button and any empty state message. */
  function emCountSection(sidebar, sectionSelector) {
    if (!sidebar) return 0;
    var section = sidebar.querySelector(sectionSelector);
    if (!section) return 0;
    var items = section.querySelectorAll(
      "ul > li:not(.add-tags-btn):not(.add-assignment-btn)" +
      ":not(.add-attachment-btn):not(.add-review-btn)," +
      " .tagit-choice," +
      " .attachment-row," +
      " .assignment-row"
    );
    return items.length;
  }

  /* Pull up-to-3 initials from assignee avatars in the hidden sidebar
     so we can stack mini-avatars on the Assigned chip. */
  function emCollectAssigneeInitials(sidebar) {
    if (!sidebar) return [];
    var avatars = sidebar.querySelectorAll(
      ".form-assignments .avatar, .form-assignments .avatar-group .avatar"
    );
    var out = [];
    avatars.forEach(function (a) {
      if (out.length >= 3) return;
      var text =
        a.getAttribute("title") || a.getAttribute("data-user") ||
        a.textContent.trim();
      if (!text) return;
      var parts = text.split(/\s+/);
      var initials = (parts[0][0] || "") +
                     (parts[1] ? parts[1][0] : "");
      out.push(initials.toUpperCase());
    });
    return out;
  }

  /* Click the matching native sidebar add-button. If that button
     doesn't exist (e.g. the sidebar is torn down), fall back to the
     corresponding frappe.ui API where available. */
  function emTriggerSidebarAction(key) {
    var sidebar = document.querySelector(".layout-side-section .form-sidebar");
    var selectors = {
      assigned: ".add-assignment-btn, .form-assignments .add-btn",
      attachments: ".add-attachment-btn, .form-attachments .add-btn",
      tags: ".tags-list input, .form-tags .add-btn, .add-tags-btn",
      shared: ".share-doc-btn, .form-shared .add-btn, .add-shared-btn"
    };

    if (sidebar) {
      var el = sidebar.querySelector(selectors[key]);
      if (el) {
        // input needs focus, buttons need click
        if (el.tagName === "INPUT") el.focus();
        else el.click();
        return;
      }
    }

    // Fallbacks via frappe APIs
    try {
      var frm = window.cur_frm;
      if (!frm) return;
      if (key === "assigned" && frm.assign_to && frm.assign_to.add) {
        frm.assign_to.add();
      } else if (key === "attachments" && frm.attachments &&
                 frm.attachments.new_attachment) {
        frm.attachments.new_attachment();
      } else if (key === "shared" && window.frappe && frappe.share &&
                 frappe.share.show) {
        frappe.share.show(frm.doctype, frm.docname);
      }
    } catch (e) { /* ignore */ }
  }

  /* Pick the page-head title container to inject chips into. Returns
     null if no form is currently open. */
  function emFindChipHost() {
    // Only show chips when we're actually on a form page
    var hasSidebar = document.querySelector(".layout-side-section .form-sidebar");
    var hasFormPage = document.querySelector(".form-page");
    if (!hasSidebar && !hasFormPage) return null;

    // Prefer the title-area so chips flow next to the status badge
    var host =
      document.querySelector(".page-head .title-area") ||
      document.querySelector(".page-head .page-title") ||
      document.querySelector(".page-head .page-head-content");
    return host;
  }

  /* Build or refresh the chip strip. Idempotent — safe to call on
     every mutation / route change.

     Critical: the re-render is signature-guarded. Writing innerHTML
     each tick would trigger our own mutation observer, which re-calls
     this function, which writes innerHTML again — a loop. Hover state
     is lost every frame (flicker) and clicks miss because the <button>
     node is replaced between mousedown and mouseup. */
  var emLastChipSig = null;
  function refreshFormMetaChips() {
    var host = emFindChipHost();
    if (!host) {
      document.querySelectorAll(".em-meta-chips")
        .forEach(function (n) { n.remove(); });
      emLastChipSig = null;
      return;
    }

    var sidebar = document.querySelector(".layout-side-section .form-sidebar");

    var counts = {
      assigned:    emCountSection(sidebar, ".form-assignments"),
      attachments: emCountSection(sidebar, ".form-attachments"),
      tags:        emCountSection(sidebar, ".form-tags"),
      shared:      emCountSection(sidebar, ".form-shared")
    };
    var avatars = emCollectAssigneeInitials(sidebar);

    var strip = host.querySelector(".em-meta-chips");
    var sig = JSON.stringify([
      counts.assigned, counts.attachments, counts.tags, counts.shared,
      avatars.join("|")
    ]);

    // Loop breaker: if the strip exists AND the computed state matches
    // the last render, don't touch the DOM.
    if (strip && sig === emLastChipSig) return;

    if (!strip) {
      strip = document.createElement("span");
      strip.className = "em-meta-chips";
      host.appendChild(strip);

      // One delegated click handler — survives re-renders of children.
      // Use mousedown so the click fires even if a late re-render
      // replaces the <button> between mousedown and click.
      strip.addEventListener("mousedown", function (e) {
        var btn = e.target.closest(".em-meta-chip");
        if (!btn) return;
        e.preventDefault();
        e.stopPropagation();
        emTriggerSidebarAction(btn.getAttribute("data-em-chip"));
      });
    }

    strip.innerHTML =
      emBuildChipHTML({
        key: "assigned", icon: "assigned", title: "Assigned To",
        count: counts.assigned, avatars: avatars
      }) +
      emBuildChipHTML({
        key: "attachments", icon: "attachments", title: "Attachments",
        count: counts.attachments
      }) +
      emBuildChipHTML({
        key: "tags", icon: "tags", title: "Tags",
        count: counts.tags
      }) +
      emBuildChipHTML({
        key: "shared", icon: "shared", title: "Shared With",
        count: counts.shared
      });

    emLastChipSig = sig;
  }

  /* Bootstrap .container → .container-fluid for full-width pages */
  function makeContainersFluid() {
    var selectors = [
      "#body > .content > .container",
      "#body > .content > .page-head > .container",
      ".page-body.container",
      ".main-section > .container",
      ".page-container > .container",
    ];
    selectors.forEach(function (sel) {
      document.querySelectorAll(sel).forEach(function (el) {
        el.classList.remove("container");
        el.classList.add("container-fluid");
      });
    });
  }

  /* Frappe SPA route change */
  function setupRouteObserver() {
    if (typeof frappe === "undefined") return;
    if (frappe.router && frappe.router.on) {
      frappe.router.on("change", function () {
        setTimeout(function () {
          highlightActive();
          injectSidebarToggle();
          makeContainersFluid();
          refreshFormMetaChips();
        }, 250);
      });
    }
  }

  /* Watch for re-renders */
  function setupMutationObserver() {
    var timer = null;
    var obs = new MutationObserver(function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () {
        injectSidebarToggle();
        improveNavbarSearch();
        makeContainersFluid();
        refreshFormMetaChips();
      }, 150);
    });
    obs.observe(document.body, { childList: true, subtree: true });
  }

  function init() {
    restoreCollapse();
    highlightActive();
    bindItemToggles();
    bindGroupToggles();
    bindTabs();
    bindSearch();
    injectSidebarToggle();
    improveNavbarSearch();
    makeContainersFluid();
    refreshFormMetaChips();
    setupRouteObserver();
    setupMutationObserver();

    [400, 900, 1800].forEach(function (d) {
      setTimeout(function () {
        highlightActive();
        injectSidebarToggle();
        improveNavbarSearch();
        makeContainersFluid();
        refreshFormMetaChips();
      }, d);
    });
  }

  function boot() {
    if (typeof frappe !== "undefined" && frappe.ready) frappe.ready(init);
    else if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
    else init();
  }

  boot();
})();
