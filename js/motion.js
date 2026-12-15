/* Nirbhay EV - motion.js
   Zero-dependency animation engine shared by every page:
   page curtain + transitions, scroll reveals (with stagger), split headlines,
   counters, chart triggers, parallax, tilt, magnetic buttons, ripple,
   cursor glow, back-to-top ring. Fail-open: if this file never runs,
   every element stays visible because .js-motion is never added. */
(function () {
  "use strict";
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  if (!reduce) root.classList.add("js-motion");

  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }

  /* ---------- Split headlines into words ---------- */
  function split(el) {
    if (el.__split) return; el.__split = true;
    var walk = function (node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (part) {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(part)); return; }
            var w = document.createElement("span"); w.className = "w";
            var i = document.createElement("span"); i.textContent = part;
            w.appendChild(i); frag.appendChild(w);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== "BR") { walk(n); }
      });
    };
    walk(el);
    $$(".w > span", el).forEach(function (s, i) { s.style.transitionDelay = (i * 0.07) + "s"; });
  }

  /* ---------- Counters ---------- */
  function count(el) {
    if (el.__counted) return; el.__counted = true;
    var target = parseFloat(el.getAttribute("data-to"));
    var dec = parseInt(el.getAttribute("data-dec") || "0", 10);
    var pre = el.getAttribute("data-pre") || "", suf = el.getAttribute("data-suf") || "";
    if (reduce) { el.textContent = pre + target.toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf; return; }
    var dur = 1800, t0 = null;
    function step(ts) {
      if (!t0) t0 = ts;
      var p = Math.min((ts - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
      el.textContent = pre + (target * e).toLocaleString("en-IN", { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }
  window.NirbhayCount = count;

  /* ---------- Reveal engine ---------- */
  var io = null;
  function show(el) {
    el.classList.add("in");
    $$("[data-to]", el).forEach(count);
    if (el.hasAttribute("data-to")) count(el);
  }
  function observe(list) {
    list.forEach(function (el) {
      if (el.__obs) return; el.__obs = true;
      if (el.classList.contains("split")) split(el);
      if (!io || reduce) { show(el); return; }
      io.observe(el);
    });
  }
  function scan(ctx) {
    // stagger children of [data-stagger]
    $$("[data-stagger]", ctx).forEach(function (g) {
      var step = parseFloat(g.getAttribute("data-stagger")) || 0.1;
      Array.prototype.slice.call(g.children).forEach(function (c, i) {
        if (!c.hasAttribute("data-anim") && !c.classList.contains("reveal")) c.setAttribute("data-anim", g.getAttribute("data-child-anim") || "up");
        c.style.transitionDelay = (i * step) + "s";
      });
    });
    observe($$("[data-anim], .reveal, .split, [data-io], [data-to]", ctx));
  }
  window.NirbhayReveal = scan;

  function initReveal() {
    if ("IntersectionObserver" in window && !reduce) {
      io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          if (en.isIntersecting) { show(en.target); io.unobserve(en.target); }
        });
      }, { threshold: 0.14, rootMargin: "0px 0px -6% 0px" });
    }
    scan(document);
    // Content injected later (lineup cards, reviews) gets picked up automatically
    if ("MutationObserver" in window) {
      new MutationObserver(function (muts) {
        muts.forEach(function (m) {
          Array.prototype.forEach.call(m.addedNodes, function (n) { if (n.nodeType === 1) { scan(n.parentNode || n); } });
        });
      }).observe(document.body, { childList: true, subtree: true });
    }
    // Safety net: anything still hidden after 4s is shown
    setTimeout(function () {
      $$("[data-anim]:not(.in), .reveal:not(.in)").forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) show(el);
      });
    }, 4000);
  }

  /* ---------- Parallax ---------- */
  function initParallax() {
    var els = $$("[data-parallax]");
    if (!els.length || reduce) return;
    var tick = false;
    function run() {
      var vh = window.innerHeight;
      els.forEach(function (el) {
        var r = el.getBoundingClientRect();
        var sp = parseFloat(el.getAttribute("data-parallax")) || 0.15;
        var off = (r.top + r.height / 2 - vh / 2) * -sp;
        el.style.transform = "translate3d(0," + off.toFixed(1) + "px,0)";
      });
      tick = false;
    }
    window.addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(run); } }, { passive: true });
    run();
  }

  /* ---------- Tilt + spotlight on cards ---------- */
  function initTilt() {
    if (reduce || !window.matchMedia("(hover: hover)").matches) return;
    $$("[data-tilt], .ftile, .mcard, .persona, .stat-tile").forEach(function (el) {
      el.addEventListener("mousemove", function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty("--mx", (e.clientX - r.left) + "px");
        el.style.setProperty("--my", (e.clientY - r.top) + "px");
        if (el.hasAttribute("data-tilt") || el.classList.contains("ftile")) {
          el.style.transform = "perspective(900px) rotateY(" + (x * 8) + "deg) rotateX(" + (-y * 8) + "deg) translateY(-4px)";
        }
      });
      el.addEventListener("mouseleave", function () {
        el.style.transform = ""; el.style.setProperty("--mx", "-999px");
      });
    });
  }

  /* ---------- Magnetic buttons + ripple ---------- */
  function initButtons() {
    $$(".btn").forEach(function (b) {
      b.addEventListener("click", function (e) {
        var r = b.getBoundingClientRect(), s = Math.max(r.width, r.height);
        var sp = document.createElement("span"); sp.className = "rip";
        sp.style.width = sp.style.height = s + "px";
        sp.style.left = (e.clientX - r.left - s / 2) + "px"; sp.style.top = (e.clientY - r.top - s / 2) + "px";
        b.appendChild(sp); setTimeout(function () { sp.remove(); }, 650);
      });
      if (reduce || !window.matchMedia("(hover: hover)").matches || !b.classList.contains("btn-lg")) return;
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * 0.18) + "px," + ((e.clientY - r.top - r.height / 2) * 0.25) + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- Cursor glow ---------- */
  function initGlow() {
    if (reduce || !window.matchMedia("(hover: hover) and (min-width: 900px)").matches) return;
    var g = document.createElement("div"); g.className = "cursor-glow"; g.setAttribute("aria-hidden", "true");
    document.body.appendChild(g);
    var x = -500, y = -500, cx = x, cy = y;
    window.addEventListener("mousemove", function (e) { x = e.clientX; y = e.clientY; }, { passive: true });
    (function loop() { cx += (x - cx) * 0.12; cy += (y - cy) * 0.12; g.style.left = cx + "px"; g.style.top = cy + "px"; requestAnimationFrame(loop); })();
  }

  /* ---------- Back-to-top with scroll ring ---------- */
  function initTop() {
    var b = document.createElement("button");
    b.className = "to-top"; b.type = "button"; b.setAttribute("aria-label", "Back to top");
    b.innerHTML = '<svg class="r" viewBox="0 0 50 50" aria-hidden="true"><circle cx="25" cy="25" r="24"/></svg><svg class="a" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7"/></svg>';
    document.body.appendChild(b);
    b.addEventListener("click", function () { window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" }); });
    function upd() {
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight, p = max > 0 ? h.scrollTop / max : 0;
      b.classList.toggle("show", h.scrollTop > 600);
      b.style.setProperty("--p", (150.8 * (1 - p)).toFixed(1));
    }
    window.addEventListener("scroll", upd, { passive: true }); upd();
  }

  /* ---------- Page curtain + transitions between pages ---------- */
  function initCurtain() {
    if (reduce) return;
    var c = document.createElement("div"); c.className = "page-curtain"; c.setAttribute("aria-hidden", "true");
    c.innerHTML = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>';
    document.body.appendChild(c);
    document.addEventListener("click", function (e) {
      var a = e.target.closest && e.target.closest("a[href]");
      if (!a || a.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey) return;
      var href = a.getAttribute("href");
      if (!href || href.charAt(0) === "#" || /^(https?:|tel:|mailto:)/.test(href) || href.indexOf(".html") < 0) return;
      e.preventDefault();
      document.body.classList.add("leaving");
      setTimeout(function () { location.href = href; }, 420);
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) document.body.classList.remove("leaving"); });
  }

  /* ---------- Speed lines in road scenes ---------- */
  function initRoad() {
    $$(".speed-lines").forEach(function (box) {
      for (var i = 0; i < 9; i++) {
        var l = document.createElement("i");
        l.style.top = (10 + Math.random() * 70) + "%";
        l.style.width = (40 + Math.random() * 120) + "px";
        l.style.right = "0";
        l.style.animationDelay = (Math.random() * 1.2) + "s";
        l.style.animationDuration = (0.7 + Math.random() * 0.8) + "s";
        box.appendChild(l);
      }
    });
  }

  function boot() {
    initReveal(); initParallax(); initTilt(); initButtons(); initGlow(); initTop(); initCurtain(); initRoad();
    $$(".flip").forEach(function (f) { f.addEventListener("click", function () { f.classList.toggle("on"); }); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
