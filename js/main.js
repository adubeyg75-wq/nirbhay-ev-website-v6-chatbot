/* Nirbhay EV - main.js
   Shared behaviours: mobile nav, sticky header state, active nav link, toast, footer year.
   Animation lives in motion.js; data rendering in site.js. */
(function () {
  "use strict";
  window.VT = window.VT || {};
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  window.VT.$ = $; window.VT.$$ = $$;
  window.VT.fmtINR = function (n) { return "\u20B9" + Math.round(Number(n) || 0).toLocaleString("en-IN"); };

  window.VT.toast = function (message) {
    var old = $(".toast"); if (old) old.remove();
    var t = document.createElement("div"); t.className = "toast"; t.setAttribute("role", "status");
    t.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M20 6L9 17l-5-5"/></svg><span></span>';
    t.querySelector("span").textContent = message;
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.add("show"); });
    setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 400); }, 3600);
  };

  function initNav() {
    var toggle = $(".nav-toggle"), nav = $(".main-nav");
    if (!toggle || !nav) return;
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      toggle.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    document.addEventListener("click", function (e) {
      if (window.innerWidth > 1024) return;
      if (!nav.contains(e.target) && !toggle.contains(e.target)) { nav.classList.remove("open"); toggle.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); }
    });
  }

  function initHeader() {
    var header = $(".site-header"); if (!header) return;
    var bar = document.createElement("div"); bar.className = "scroll-progress"; bar.setAttribute("aria-hidden", "true"); document.body.appendChild(bar);
    var on = function () {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight;
      header.classList.toggle("scrolled", h.scrollTop > 8);
      bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, h.scrollTop / max) : 0) + ")";
    };
    window.addEventListener("scroll", on, { passive: true }); window.addEventListener("resize", on); on();
  }

  function boot() {
    var page = location.pathname.split("/").pop() || "index.html";
    $$(".main-nav a").forEach(function (a) { if ((a.getAttribute("href") || "").split("#")[0] === page) a.setAttribute("aria-current", "page"); });
    initNav(); initHeader();
    $$("[data-copy]").forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-copy");
        var done = function () { window.VT.toast("Address copied"); };
        if (navigator.clipboard) navigator.clipboard.writeText(t).then(done, done); else done();
      });
    });
    $$(".js-year").forEach(function (y) { y.textContent = new Date().getFullYear(); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
