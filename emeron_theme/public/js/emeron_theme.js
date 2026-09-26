/* Emeron Theme — desk enhancements */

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
    setupRouteObserver();
    setupMutationObserver();

    [400, 900, 1800].forEach(function (d) {
      setTimeout(function () {
        highlightActive();
        injectSidebarToggle();
        improveNavbarSearch();
        makeContainersFluid();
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
