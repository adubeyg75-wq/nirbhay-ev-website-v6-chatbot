/* Nirbhay EV - v4.js
   v4 interaction layer (vanilla JS, no libraries). Loaded after motion.js/main.js/site.js.
   - Character-split headlines            - Hero model switcher (crossfade + counters + autoplay)
   - Pinned scroll-story chapters         - Horizontal drag rail with progress
   - Scroll-velocity outline marquee      - Sticky product spotlight (scooters)
   - Spec sheet (scooters)                - Scroll-scrubbed cost meter (why-ev)
   - Scroll-drawn timelines               - Test-ride progress bar + success state
   - Savings value bump + litres meter    - Live open/closed pills
   Fail-open: nothing here hides content before it runs. Reduced motion = static. */
(function () {
  "use strict";
  var D = window.NIRBHAY_DATA || { showroom: {}, models: [], calculator: { defaults: {} } };
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var hover = window.matchMedia && window.matchMedia("(hover: hover)").matches;
  var WA = (D.showroom && D.showroom.whatsapp) || "https://wa.me/917767888898";
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function rangeParts(r) { var a = String(r || "0").replace("+", "").split("-").map(Number); return [a[0] || 0, a[1] || a[0] || 0]; }
  function onScroll(fn) {
    var t = false;
    function run() { t = false; fn(); }
    window.addEventListener("scroll", function () { if (!t) { t = true; requestAnimationFrame(run); } }, { passive: true });
    window.addEventListener("resize", function () { if (!t) { t = true; requestAnimationFrame(run); } });
    fn();
  }
  function inView(el, cb, opts) {
    if (!("IntersectionObserver" in window)) { cb(true); return; }
    new IntersectionObserver(function (es) { es.forEach(function (e) { cb(e.isIntersecting, e); }); }, opts || { threshold: 0 }).observe(el);
  }
  function tween(from, to, dur, step, done) {
    if (reduce) { step(to); if (done) done(); return; }
    var t0 = null;
    function f(ts) { if (!t0) t0 = ts; var p = Math.min(1, (ts - t0) / dur), e = 1 - Math.pow(1 - p, 3); step(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); else if (done) done(); }
    requestAnimationFrame(f);
  }
  var ARROW_L = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>';
  var ARROW_R = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------- Character split ---------- */
  function splitChars() {
    $$("[data-split]").forEach(function (el) {
      if (el.__v4split) return; el.__v4split = true;
      var label = el.textContent.replace(/\s+/g, " ").trim();
      el.setAttribute("aria-label", label);
      var i = 0;
      (function walk(node) {
        Array.prototype.slice.call(node.childNodes).forEach(function (n) {
          if (n.nodeType === 3) {
            var frag = document.createDocumentFragment();
            n.textContent.split(/(\s+)/).forEach(function (word) {
              if (!word) return;
              if (/^\s+$/.test(word)) { frag.appendChild(document.createTextNode(" ")); return; }
              var w = document.createElement("span"); w.className = "wd"; w.setAttribute("aria-hidden", "true");
              word.split("").forEach(function (ch) { var s = document.createElement("span"); s.className = "ch"; s.textContent = ch; s.style.setProperty("--i", i++); w.appendChild(s); });
              frag.appendChild(w);
            });
            n.parentNode.replaceChild(frag, n);
          } else if (n.nodeType === 1 && n.tagName !== "BR") walk(n);
        });
      })(el);
      requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add("in"); }); });
    });
  }

  /* ---------- Hero model switcher ---------- */
  function heroSwitcher() {
    var root = $("[data-switcher]"); if (!root || !D.models || !D.models.length) return;
    var models = D.models, idx = 0, timer = null, dur = 5200, paused = false, visible = true;
    var imgs = $("[data-sw-imgs]", root), dots = $("[data-sw-dots]", root);
    var first = $("img", imgs);
    models.forEach(function (m, i) {
      if (i === 0 && first) { first.classList.add("on"); return; }
      var im = new Image(); im.src = m.art; im.alt = "Nirbhay EV " + m.name + " (illustration)"; im.decoding = "async"; im.width = 640; im.height = 540;
      imgs.appendChild(im);
    });
    imgs.classList.add("v4-ready");
    root.style.setProperty("--sw-dur", dur + "ms");
    dots.innerHTML = models.map(function (m, i) { return '<button type="button" aria-label="Show ' + esc(m.name) + '" aria-pressed="' + (i === 0) + '"></button>'; }).join("");
    var nameEl = $("[data-sw-name]", root), countEl = $("[data-sw-count]", root), big = $("[data-sw-bigname]", root);
    var rLo = $("[data-sw-rlo]", root), rHi = $("[data-sw-rhi]", root), sp = $("[data-sw-speed]", root), ch = $("[data-sw-charge]", root);
    var waBtn = $("[data-hero-wa]"), trBtn = $("[data-hero-tr]");
    /* v6: range and "From" price both come from the base (smallest) lithium phosphate battery, so they match */
    function topR(m) { var l = m.lithium || []; return rangeParts((l[0] || {}).rangeKm || "0"); }
    var batEls = $$("[data-sw-bat]", root);
    function fromP(m) { return window.NEV ? NEV.fromPrice(m, "li") : null; }
    var cur = { lo: topR(models[0])[0], hi: topR(models[0])[1] };
    function show(n, user) {
      n = (n + models.length) % models.length; if (n === idx && !user) return;
      var all = $$("img", imgs), prev = all[idx];
      if (prev) { prev.classList.remove("on"); prev.classList.add("out"); setTimeout(function () { prev.classList.remove("out"); }, 800); }
      idx = n; var m = models[n]; all[n].classList.remove("out"); all[n].classList.add("on");
      nameEl.textContent = m.name;
      countEl.textContent = "Model " + (n + 1) + " of " + models.length;
      if (big) { big.style.opacity = 0; setTimeout(function () { big.textContent = m.name.toUpperCase(); big.style.opacity = 1; }, 250); }
      var r = topR(m), from = { lo: cur.lo, hi: cur.hi };
      tween(0, 1, 700, function (p) { rLo.textContent = Math.round(from.lo + (r[0] - from.lo) * p); rHi.textContent = Math.round(from.hi + (r[1] - from.hi) * p); });
      cur = { lo: r[0], hi: r[1] };
      batEls.forEach(function (b) { b.textContent = ((m.lithium[0] || {}).ah || "") + "Ah"; });
      sp.textContent = (m.lithium[0] || {}).peakW || ""; var fp = fromP(m); ch.textContent = fp ? Number(fp).toLocaleString("en-IN") : "-";
      $$("button", dots).forEach(function (b, i) { b.setAttribute("aria-pressed", "false"); if (i === n) { void b.offsetWidth; b.setAttribute("aria-pressed", "true"); } });
      if (waBtn) waBtn.href = WA + "?text=" + encodeURIComponent("Hi Nirbhay EV, please share the price and availability for the " + m.name + ".");
      if (trBtn) trBtn.href = "test-ride.html?model=" + encodeURIComponent(m.id);
      schedule();
    }
    function schedule() {
      clearTimeout(timer);
      if (reduce || paused || !visible || document.hidden) return;
      timer = setTimeout(function () { show(idx + 1); }, dur);
    }
    function pause(p) { paused = p; root.classList.toggle("v4-switcher-paused", p); schedule(); }
    dots.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; show($$("button", dots).indexOf(b), true); });
    $("[data-sw-prev]", root).addEventListener("click", function () { show(idx - 1, true); });
    $("[data-sw-next]", root).addEventListener("click", function () { show(idx + 1, true); });
    root.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") show(idx + 1, true); if (e.key === "ArrowLeft") show(idx - 1, true); });
    root.addEventListener("mouseenter", function () { pause(true); }); root.addEventListener("mouseleave", function () { pause(false); });
    root.addEventListener("focusin", function () { pause(true); }); root.addEventListener("focusout", function () { pause(false); });
    document.addEventListener("visibilitychange", schedule);
    inView(root, function (v) { visible = v; root.classList.toggle("v4-switcher-paused", !v || paused); schedule(); });
    // touch swipe
    var sx = null;
    imgs.addEventListener("touchstart", function (e) { sx = e.touches[0].clientX; }, { passive: true });
    imgs.addEventListener("touchend", function (e) { if (sx == null) return; var dx = e.changedTouches[0].clientX - sx; if (Math.abs(dx) > 40) show(idx + (dx < 0 ? 1 : -1), true); sx = null; });
    // mouse parallax on the stage
    if (!reduce && hover) {
      root.addEventListener("mousemove", function (e) {
        var r = root.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
        imgs.style.transform = "translate3d(" + (x * 18) + "px," + (y * 14) + "px,0) rotateY(" + (x * 6) + "deg)";
      });
      root.addEventListener("mouseleave", function () { imgs.style.transform = ""; });
      imgs.style.transition = "transform .6s cubic-bezier(.22,1,.36,1)";
    }
    // honour ?model= deep links from other pages
    schedule();
  }

  /* ---------- Pinned scroll story ---------- */
  function story() {
    var sec = $("[data-story]"); if (!sec) return;
    var chaps = $$(".v4-chap", sec), img = $(".v4-story-disc", sec) || $("[data-story-img]", sec), meter = $("[data-story-meter]", sec);
    var rail = $(".v4-story-rail", sec), n = chaps.length;
    var stats = chaps.map(function (c) { return { v: c.getAttribute("data-v"), l: c.getAttribute("data-l"), f: parseFloat(c.getAttribute("data-f")) || 1 }; });
    rail.innerHTML = chaps.map(function (c, i) { return '<button type="button" aria-label="Chapter ' + (i + 1) + '"><i></i></button>'; }).join("");
    var bars = $$("button", rail), active = -1;
    function setMeter(i) {
      if (!meter) return; var s = stats[i];
      $("b", meter).textContent = s.v; $("span", meter).textContent = s.l;
      $(".v", meter).style.setProperty("--off", (427 * (1 - s.f)).toFixed(1));
    }
    function canPin() { return !reduce && "IntersectionObserver" in window && window.innerHeight >= 520; }
    function update() {
      var pinned = canPin();
      sec.classList.toggle("is-pinned", pinned);
      if (!pinned) { chaps.forEach(function (c) { c.classList.remove("on", "past"); }); if (img) img.style.transform = ""; setMeter(0); return; }
      var r = sec.getBoundingClientRect(), vh = window.innerHeight, total = r.height - vh;
      var p = clamp(-r.top / (total || 1), 0, 1);
      var i = Math.min(n - 1, Math.floor(p * n * 0.999));
      if (i !== active) {
        active = i;
        chaps.forEach(function (c, k) { c.classList.toggle("on", k === i); c.classList.toggle("past", k < i); c.setAttribute("aria-hidden", k === i ? "false" : "true"); });
        setMeter(i);
      }
      bars.forEach(function (b, k) { b.querySelector("i").style.setProperty("--f", clamp(p * n - k, 0, 1).toFixed(3)); });
      if (img) img.style.transform = "translate3d(0," + ((p - .5) * -40).toFixed(1) + "px,0) scale(" + (0.92 + Math.sin(p * Math.PI) * 0.12).toFixed(3) + ") rotate(" + ((p - .5) * 10).toFixed(2) + "deg)";
    }
    bars.forEach(function (b, k) {
      b.addEventListener("click", function () {
        var top = sec.getBoundingClientRect().top + window.pageYOffset, total = sec.offsetHeight - window.innerHeight;
        window.scrollTo({ top: top + total * ((k + 0.5) / n), behavior: reduce ? "auto" : "smooth" });
      });
    });
    onScroll(update);
  }

  /* ---------- Horizontal rail ---------- */
  function rails() {
    $$("[data-rail]").forEach(function (rail) {
      var track = $(".v4-rail-track", rail), prog = $(".v4-rail-prog i", rail);
      var prev = $("[data-rail-prev]", rail), next = $("[data-rail-next]", rail);
      if (!track) return;
      function upd() {
        var max = track.scrollWidth - track.clientWidth;
        var p = track.scrollWidth ? (track.scrollLeft + track.clientWidth) / track.scrollWidth : 1;
        if (prog) prog.style.setProperty("--p", clamp(p, 0.08, 1).toFixed(3));
        if (prev) prev.disabled = track.scrollLeft <= 2;
        if (next) next.disabled = track.scrollLeft >= max - 2;
      }
      function step(dir) {
        var card = track.firstElementChild; var w = card ? card.getBoundingClientRect().width + 20 : 300;
        track.scrollBy({ left: dir * w, behavior: reduce ? "auto" : "smooth" });
      }
      if (prev) prev.addEventListener("click", function () { step(-1); });
      if (next) next.addEventListener("click", function () { step(1); });
      track.addEventListener("scroll", function () { requestAnimationFrame(upd); }, { passive: true });
      window.addEventListener("resize", upd);
      document.addEventListener("nirbhay:models", function () { setTimeout(upd, 50); });
      document.addEventListener("nirbhay:filtered", function () { track.scrollLeft = 0; setTimeout(upd, 60); setTimeout(upd, 500); });
      window.addEventListener("load", upd);
      if ("ResizeObserver" in window) new ResizeObserver(function () { upd(); }).observe(track);
      track.addEventListener("click", function () { setTimeout(upd, 400); });
      // drag to scroll with a mouse
      var down = false, sx = 0, sl = 0, moved = false;
      track.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse" || e.button !== 0) return; if (e.target.closest("a,button,input,label")) return; down = true; moved = false; sx = e.clientX; sl = track.scrollLeft; });
      window.addEventListener("pointermove", function (e) { if (!down) return; var dx = e.clientX - sx; if (Math.abs(dx) > 5) { moved = true; track.classList.add("dragging"); } track.scrollLeft = sl - dx; });
      window.addEventListener("pointerup", function () { if (!down) return; down = false; setTimeout(function () { track.classList.remove("dragging"); }, 0); });
      track.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      // reveal every card in the row together once the rail scrolls into view
      inView(rail, function (v) { if (!v) return; Array.prototype.forEach.call(track.children, function (c, i) { if (!c.classList.contains("in")) { c.style.transitionDelay = (Math.min(i, 4) * 0.08) + "s"; c.classList.add("in"); } }); }, { threshold: 0.1 });
      track.setAttribute("tabindex", "0");
      track.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") { e.preventDefault(); step(1); } if (e.key === "ArrowLeft") { e.preventDefault(); step(-1); } });
      upd();
    });
  }

  /* ---------- Scroll-velocity outline marquee ---------- */
  function bigMarquee() {
    $$("[data-velo]").forEach(function (box) {
      if (reduce) return;
      var track = $(".v4-bigmarq-track", box); box.classList.add("v4-js");
      var x = 0, v = 0, last = window.pageYOffset, on = false, half = 0;
      function measure() { half = track.scrollWidth / 2; }
      measure(); window.addEventListener("resize", measure);
      window.addEventListener("scroll", function () { var y = window.pageYOffset; v += (y - last) * 0.25; last = y; }, { passive: true });
      function loop() {
        if (!on) return;
        v *= 0.9; x -= 0.6 + Math.abs(v) * 0.6 * (v < 0 ? -1 : 1);
        if (half) { if (-x >= half) x += half; if (x > 0) x -= half; }
        track.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)";
        requestAnimationFrame(loop);
      }
      inView(box, function (vis) { if (vis && !on) { on = true; requestAnimationFrame(loop); } else if (!vis) on = false; });
    });
  }

  /* ---------- Spotlight (scooters.html) ----------
     v6: each card lists every battery option on its own row (range + lead-acid price + lithium phosphate price),
     so price and range always belong to the same battery. The active card is the one nearest the middle of the
     screen (measured on scroll), so the picture and its label never fall out of sync with the card in view. */
  function spotlight() {
    var root = $("[data-spot]"); if (!root) return;
    var media = $(".v4-spot-media", root), list = $(".v4-spot-list", root);
    var models = D.models || [];
    var N = window.NEV || { inr: function (n) { return n ? "\u20B9" + n : "Ask us"; }, fromPrice: function () { return null; } };
    function span(m) {
      var l = m.lithium || []; if (!l.length) return "";
      var lo = String(l[0].rangeKm).split("-")[0], hiP = String(l[l.length - 1].rangeKm).split("-");
      return lo + "-" + hiP[hiP.length - 1];
    }
    list.innerHTML = models.map(function (m, i) {
      var msg = encodeURIComponent("Hi Nirbhay EV, please share the price and availability for the " + m.name + ".");
      var li = m.lithium || [], la = m.leadAcid || [];
      var rows = li.map(function (v, k) {
        var l = la[k];
        return "<tr><th scope=\"row\">" + esc(v.ah) + "Ah<small>" + esc(v.volts) + "V</small></th><td>" + esc(v.rangeKm) + " km</td>" +
          "<td>" + (la.length ? (l ? N.inr(l.price) + "<small>" + esc(l.rangeKm) + " km</small>" : "Ask us") : "Ask us") + "</td>" +
          '<td class="li">' + N.inr(v.price) + "</td></tr>";
      }).join("");
      return '<article class="v4-spot-item" data-i="' + i + '">' +
        '<img class="thumb" src="' + esc(m.art) + '" alt="Nirbhay EV ' + esc(m.name) + ' (illustration)" loading="lazy" width="640" height="480">' +
        '<span class="num">' + String(i + 1).padStart(2, "0") + " / " + String(models.length).padStart(2, "0") + " · " + esc(m.kindLabel.toUpperCase()) + "</span>" +
        "<h3>" + esc(m.name) + '</h3><p class="v4-spot-tagline">' + esc(m.tagline) + "</p>" +
        '<dl class="v4-kv"><div><dt>Peak motor</dt><dd>' + esc((li[0] || {}).peakW) + ' W</dd></div><div><dt>Battery warranty</dt><dd>LFP 6 yrs · Lead-acid 1 yr</dd></div></dl>' +
        '<div class="v6-vt-wrap"><table class="v6-vt"><thead><tr><th scope="col">Battery</th><th scope="col">Range*</th><th scope="col">Lead-acid</th><th scope="col" class="li">Lithium phosphate</th></tr></thead><tbody>' + rows + "</tbody></table></div>" +
        (la.length ? "" : '<p class="v6-vt-note">Lead-acid price not listed for this model. Ask us on WhatsApp.</p>') +
        '<div class="acts"><a class="btn btn-outline-navy btn-sm" href="' + WA + "?text=" + msg + '" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a><a class="btn btn-green btn-sm" href="test-ride.html?model=' + esc(m.id) + '">Test ride</a></div></article>';
    }).join("");
    media.innerHTML = models.map(function (m, i) { return '<img src="' + esc(m.art) + '" alt="" aria-hidden="true" decoding="async" width="640" height="540"' + (i === 0 ? ' class="on"' : "") + ">"; }).join("") +
      '<div class="v4-spot-tag"><b data-spot-name>' + esc(models[0] ? models[0].name : "") + '</b><span data-spot-range>' + esc(models[0] ? span(models[0]) : "") + " km · " + (models[0] ? (models[0].lithium || []).length : 0) + " battery options</span></div>";
    media.classList.add("v4-ready");
    var items = $$(".v4-spot-item", list), imgs = $$("img", media), nm = $("[data-spot-name]", media), rg = $("[data-spot-range]", media);
    var cur = -1;
    function act(i) {
      if (i === cur) return; cur = i;
      items.forEach(function (it, k) { it.classList.toggle("on", k === i); });
      imgs.forEach(function (im, k) { im.classList.toggle("on", k === i); });
      if (models[i]) { nm.textContent = models[i].name; rg.textContent = span(models[i]) + " km · " + (models[i].lithium || []).length + " battery options"; }
    }
    act(0);
    /* Pick the card whose centre is nearest the centre of the visible area below the sticky header. */
    var ticking = false;
    function pick() {
      ticking = false;
      var hdr = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--header-total")) || 108;
      var mid = hdr + (window.innerHeight - hdr) / 2, best = 0, bd = Infinity;
      items.forEach(function (it, k) { var r = it.getBoundingClientRect(), d = Math.abs((r.top + r.bottom) / 2 - mid); if (d < bd) { bd = d; best = k; } });
      act(best);
    }
    function onScroll() { if (!ticking) { ticking = true; requestAnimationFrame(pick); } }
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    pick();
  }

  /* ---------- Spec sheet (scooters.html) ---------- */
  function specSheet() {
    var body = $("[data-spec-body]"); if (!body) return;
    var models = D.models || [];
    var N = window.NEV;
    body.innerHTML = models.map(function (m, i) {
      var li = m.lithium || [], la = m.leadAcid || [], top = li[li.length - 1] || {};
      var hi = rangeParts(top.rangeKm || "0")[1] || 0, w = Math.round(hi / 130 * 100);
      return '<tr style="--i:' + i + '"><th scope="row">' + esc(m.name) + '<small class="spec-tag">' + esc(m.tagline) + "</small></th>" +
        "<td>" + li.map(function (v) { return esc(v.rangeKm) + " km"; }).join("<br>") + '<span class="rbar" aria-hidden="true"><i style="--w:' + w + '%"></i></span></td>' +
        "<td>" + esc((li[0] || {}).peakW) + " W</td><td>" + esc(li.map(function (v) { return v.battery; }).join("<br>")).replace(/&lt;br&gt;/g, "<br>") + "</td>" +
        /* v6: every price in the same order as the ranges, so each price sits next to its own battery */
        "<td>" + (N ? li.map(function (v) { return N.inr(v.price); }).join("<br>") : "") + "</td><td>" + (la.length && N ? la.map(function (v) { return N.inr(v.price) + " <small>(" + esc(v.rangeKm) + " km)</small>"; }).join("<br>") : "Not listed") + "</td>" +
        '<td><a class="wa" href="' + WA + "?text=" + encodeURIComponent("Hi Nirbhay EV, please confirm today's price for the " + m.name + ".") + '" target="_blank" rel="noopener noreferrer">Confirm on WhatsApp</a></td></tr>';
    }).join("");
  }

  /* ---------- Scroll-scrubbed cost meter (why-ev.html) ---------- */
  function scrub() {
    var sec = $("[data-scrub]"); if (!sec) return;
    var d = (D.calculator && D.calculator.defaults) || {};
    var pp = d.petrolPricePerLitre || 104, mi = d.petrolScooterMileageKmpl || 45, er = d.electricityRatePerUnit || 9, uc = d.evUnitsPerFullCharge || 1.8, rc = d.evRangeKm || 55;
    var perP = pp / mi, perE = uc / rc * er, KM = 1000;
    var odo = $("[data-odo]", sec), pv = $("[data-pv]", sec), ev = $("[data-ev]", sec), sv = $("[data-sv]", sec);
    var pf = $(".v4-sbar.petrol .fill", sec), ef = $(".v4-sbar.ev .fill", sec);
    function paint(km) {
      var p = km * perP, e = km * perE;
      odo.firstChild.nodeValue = Math.round(km).toLocaleString("en-IN");
      pv.textContent = "\u20B9" + Math.round(p).toLocaleString("en-IN");
      ev.textContent = "\u20B9" + Math.round(e).toLocaleString("en-IN");
      sv.textContent = "\u20B9" + Math.round(p - e).toLocaleString("en-IN");
      pf.style.setProperty("--s", (km / KM).toFixed(3));
      ef.style.setProperty("--s", (km / KM * perE / perP).toFixed(3));
    }
    paint(KM);
    if (reduce) return;
    var wide = window.matchMedia("(min-width: 641px)").matches && window.innerHeight >= 600;
    if (wide) {
      sec.classList.add("is-scrub");
      onScroll(function () {
        var r = sec.getBoundingClientRect(), vh = window.innerHeight, total = r.height - vh * 0.75;
        paint(KM * clamp((vh * 0.35 - r.top) / (total || 1), 0, 1));
      });
    } else {
      paint(0); var done = false;
      inView(sec, function (v) { if (v && !done) { done = true; tween(0, KM, 2200, paint); } }, { threshold: 0.4 });
    }
  }

  /* ---------- Scroll-drawn timelines ---------- */
  function drawLines() {
    $$(".v4-draw").forEach(function (box) {
      var fill = document.createElement("i"); fill.className = "v4-draw-fill"; fill.setAttribute("aria-hidden", "true"); box.insertBefore(fill, box.firstChild);
      var steps = $$(".v4-draw-step", box);
      if (reduce) { steps.forEach(function (s) { s.classList.add("lit"); }); return; }
      onScroll(function () {
        var r = box.getBoundingClientRect(), vh = window.innerHeight;
        var p = clamp((vh * 0.65 - r.top) / (r.height || 1), 0, 1);
        fill.style.setProperty("--p", p.toFixed(3));
        steps.forEach(function (s) { s.classList.toggle("lit", (s.offsetTop + 12) / (box.offsetHeight || 1) <= p + 0.001); });
      });
    });
  }

  /* ---------- Test-ride progress + success ---------- */
  function stepper() {
    $$("[data-tour-stepper]").forEach(function (cont) {
      var bar = $(".v4-stepbar i", cont); var steps = $$("[data-step]", cont);
      function upd() { var a = 1; steps.forEach(function (s) { if (s.classList.contains("active")) a = +s.getAttribute("data-step"); }); if (bar) bar.style.setProperty("--p", (a / 3).toFixed(3)); }
      if ("MutationObserver" in window) new MutationObserver(upd).observe(cont, { attributes: true, subtree: true, attributeFilter: ["class"] });
      upd();
      var form = $("[data-tour-form]", cont);
      if (form) form.addEventListener("nirbhay:invalid", function () {
        $$(".field.invalid", form).forEach(function (f) { f.classList.remove("v4-shake"); void f.offsetWidth; f.classList.add("v4-shake"); });
      });
      if (form) form.addEventListener("nirbhay:booked", function () {
        $$(".v4-sent").forEach(function (x) { x.remove(); });
        var o = document.createElement("div"); o.className = "v4-sent"; o.setAttribute("role", "status");
        o.innerHTML = '<div><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7.5 12.5l3 3 6-6.5"/></svg><h3 style="margin:10px 0 6px">Booking ready</h3><p style="margin:0;color:#475569">WhatsApp has opened with your test-ride details. Tap send there and we will confirm your slot.</p></div>';
        document.body.appendChild(o);
        var close = function () { o.remove(); };
        o.addEventListener("click", close); setTimeout(close, 3800);
      });
    });
  }

  /* ---------- Savings: value bump + litres meter ---------- */
  function savings() {
    var ids = ["sv-month", "sv-year", "sv-five"];
    ids.forEach(function (id) {
      var el = document.getElementById(id); if (!el || !("MutationObserver" in window) || reduce) return;
      var t = null;
      new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { el.classList.remove("v4-bump"); void el.offsetWidth; el.classList.add("v4-bump"); }, 60); }).observe(el, { childList: true, characterData: true, subtree: true });
    });
    var box = $("[data-litres]"); if (!box) return;
    var km = document.getElementById("sv-km"), mi = document.getElementById("sv-mi");
    var out = $("[data-litres-v]", box), can = $(".v4-can i", box), sub = $("[data-litres-sub]", box);
    function upd() {
      var k = km ? +km.value : 25, m = mi ? +mi.value : 45; var l = m > 0 ? k * 365 / m : 0;
      out.textContent = Math.round(l).toLocaleString("en-IN");
      if (sub) sub.textContent = "Based on " + k + " km a day at " + m + " km/L, every day of the year.";
      can.style.setProperty("--h", clamp(l / 500 * 100, 12, 100).toFixed(0) + "%");
    }
    [km, mi].forEach(function (i) { if (i) i.addEventListener("input", upd); });
    $$("[data-preset]").forEach(function (b) { b.addEventListener("click", function () { setTimeout(upd, 0); }); });
    upd();
  }

  /* ---------- Live open/closed pills ---------- */
  function livePills() {
    var els = $$("[data-v4-live]"); if (!els.length) return;
    function upd() {
      var open = window.NirbhayIsOpen ? window.NirbhayIsOpen() : true;
      els.forEach(function (el) { el.classList.toggle("closed", !open); var s = $("span", el); if (s) s.textContent = open ? "Open now · till 9 PM" : "Closed now · opens 10 AM"; });
    }
    upd(); setInterval(upd, 60000);
  }

  /* ---------- Magnetic hover on marked elements ---------- */
  function magnetic() {
    if (reduce || !hover) return;
    $$("[data-magnetic]").forEach(function (el) {
      el.addEventListener("mousemove", function (e) { var r = el.getBoundingClientRect(); el.style.transform = "translate(" + ((e.clientX - r.left - r.width / 2) * .22) + "px," + ((e.clientY - r.top - r.height / 2) * .3) + "px)"; });
      el.addEventListener("mouseleave", function () { el.style.transform = ""; });
    });
  }

  function boot() {
    var jobs = [splitChars, heroSwitcher, story, specSheet, spotlight, rails, bigMarquee, scrub, drawLines, stepper, savings, livePills, magnetic];
    jobs.forEach(function (j) { try { j(); } catch (e) { if (window.console) console.warn("v4:", j.name, e); } });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
