/* Nirbhay EV - tour.js
   3-step test-ride booking: model -> day + time -> details, then opens WhatsApp prefilled.
   Slot logic always runs on India time (Asia/Kolkata), whatever the visitor's device clock says.
   Reads models from window.NIRBHAY_DATA; preselects ?model=<id> from the URL. */
(function () {
  "use strict";
  var D = window.NIRBHAY_DATA || { models: [] };
  var WA = (D.showroom && D.showroom.whatsapp) || "https://wa.me/917767888898";
  var OPEN = 10 * 60, LAST = 20 * 60, STEP = 30, LEAD = 30; // first slot 10:00, last 8:00 PM (closes 9 PM), book 30+ min ahead
  var state = { step: 1, modelId: null, day: null, dayKey: null, slot: null };
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function label12(hhmm) { var p = hhmm.split(":"), h = +p[0], ap = h >= 12 ? "PM" : "AM", h12 = h % 12 || 12; return h12 + ":" + p[1] + " " + ap; }
  function ist() {
    if (window.NirbhayIST) return window.NirbhayIST();
    var n = new Date(); return new Date(n.getTime() + (n.getTimezoneOffset() + 330) * 60000);
  }
  function toast(t) { if (window.VT && VT.toast) VT.toast(t); }
  function inr(n) { return n ? "\u20B9" + Number(n).toLocaleString("en-IN") : "Ask us"; }
  function slotsLeftToday() { var n = ist(), now = n.getHours() * 60 + n.getMinutes(); return LAST > now + LEAD - 1 ? true : false; }
  function firstFree(now) { for (var m = OPEN; m <= LAST; m += STEP) if (m >= now + LEAD) return m; return null; }

  function showStep(n) {
    state.step = n;
    $$("[data-step-panel]").forEach(function (p) { p.hidden = p.getAttribute("data-step-panel") !== String(n); });
    $$("[data-step]").forEach(function (s) { var k = +s.getAttribute("data-step"); s.classList.toggle("active", k === n); s.classList.toggle("done", k < n); });
    var panel = $('[data-step-panel="' + n + '"]');
    var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (panel && panel.animate && !reduce) panel.animate([{ opacity: 0, transform: "translateX(30px)" }, { opacity: 1, transform: "none" }], { duration: 450, easing: "cubic-bezier(.22,1,.36,1)" });
    var box = $("[data-stepper-panel]");
    if (box) { var r = box.getBoundingClientRect(); if (r.top < 90 || r.top > window.innerHeight * 0.6) window.scrollTo({ top: window.scrollY + r.top - 110, behavior: reduce ? "auto" : "smooth" }); }
    if (n === 2) refreshTimes();
    if (n === 3) paintSummary();
    var h = panel && $("h3", panel); if (h) { h.setAttribute("tabindex", "-1"); try { h.focus({ preventScroll: true }); } catch (e) {} }
  }

  function buildModels(box) {
    var q = new URLSearchParams(location.search).get("model");
    state.modelId = (D.models.some(function (m) { return m.id === q; }) ? q : (D.models[0] || {}).id);
    box.innerHTML = D.models.map(function (m) {
      var from = window.NEV ? NEV.fromPrice(m, "li") : null;
      return '<button class="stepper-model' + (m.id === state.modelId ? " selected" : "") + '" type="button" data-model-id="' + esc(m.id) + '" aria-pressed="' + (m.id === state.modelId) + '">' +
        '<img src="' + esc(m.art) + '" alt="" width="80" height="60" loading="lazy" style="height:56px;width:auto;margin:0 auto 6px;display:block">' +
        "<strong>" + esc(m.name.toUpperCase()) + "</strong><span>" + esc(m.kindLabel) + (from ? " · LFP from " + inr(from) : "") + "</span></button>";
    }).join("");
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".stepper-model"); if (!b) return;
      $$(".stepper-model", box).forEach(function (o) { o.classList.toggle("selected", o === b); o.setAttribute("aria-pressed", o === b); });
      state.modelId = b.getAttribute("data-model-id");
    });
  }

  function buildDays(box) {
    var names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var now = ist(), nowMin = now.getHours() * 60 + now.getMinutes(), html = "";
    var todayOpen = firstFree(nowMin) !== null, sel = todayOpen ? 0 : 1;
    for (var i = 0; i < 8; i++) {
      var d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i);
      var key = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
      var lbl = (i === 0 ? "Today" : i === 1 ? "Tomorrow" : names[d.getDay()]) + ", " + d.getDate() + " " + months[d.getMonth()];
      var dis = i === 0 && !todayOpen;
      html += '<button class="day-btn' + (i === sel ? " selected" : "") + '" type="button" data-day="' + key + '" data-label="' + lbl + '" data-i="' + i + '"' + (dis ? ' disabled title="No slots left today"' : "") + ' aria-pressed="' + (i === sel) + '">' + lbl + (dis ? "<small>Full</small>" : "") + "</button>";
    }
    box.innerHTML = html;
    var first = box.querySelector('.day-btn[data-i="' + sel + '"]');
    state.day = first.getAttribute("data-label"); state.dayKey = first.getAttribute("data-day");
    box.addEventListener("click", function (e) {
      var b = e.target.closest(".day-btn"); if (!b || b.disabled) return;
      $$(".day-btn", box).forEach(function (o) { o.classList.toggle("selected", o === b); o.setAttribute("aria-pressed", o === b); });
      state.day = b.getAttribute("data-label"); state.dayKey = b.getAttribute("data-day");
      buildSlots($("[data-slot-grid]", box.closest("[data-tour-stepper]")), b.getAttribute("data-i") === "0");
    });
    return sel === 0;
  }

  function buildSlots(grid, isToday) {
    if (!grid) return;
    var now = ist(), nowMin = now.getHours() * 60 + now.getMinutes(), html = "", any = false;
    for (var m = OPEN; m <= LAST; m += STEP) {
      var hh = String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
      var past = isToday && m < nowMin + LEAD;
      if (!past) any = true;
      html += '<button class="slot" type="button" data-slot="' + hh + '"' + (past ? ' disabled aria-disabled="true"' : "") + ' aria-pressed="false">' + label12(hh) + "</button>";
    }
    grid.innerHTML = any ? html : '<p class="hint slot-empty">No slots left today. Pick another day.</p>';
    state.slot = null;
    var err = grid.parentNode.querySelector("[data-slot-error]"); if (err) err.hidden = true;
  }

  /* Page left open for a while: drop slots that are now too soon, and rebuild the days if the IST date rolled over. */
  function todayKey() { var n = ist(); return n.getFullYear() + "-" + String(n.getMonth() + 1).padStart(2, "0") + "-" + String(n.getDate()).padStart(2, "0"); }
  function slotTooSoon() {
    if (!state.slot || state.dayKey !== todayKey()) return false;
    var n = ist(), p = state.slot.split(":"); return (+p[0] * 60 + +p[1]) < n.getHours() * 60 + n.getMinutes() + LEAD;
  }
  function refreshTimes() {
    var cont = $("[data-tour-stepper]"); if (!cont) return;
    var dbox = $("[data-day-grid]", cont), grid = $("[data-slot-grid]", cont);
    var first = dbox && dbox.querySelector('.day-btn[data-i="0"]');
    var rolled = first && first.getAttribute("data-day") !== todayKey();
    var todayNowFull = first && !first.disabled && firstFree(ist().getHours() * 60 + ist().getMinutes()) === null;
    if (rolled || todayNowFull) {
      var keepKey = state.dayKey, keepSlot = state.slot;
      var nb = dbox.cloneNode(false); dbox.parentNode.replaceChild(nb, dbox); // drop old listener
      buildDays(nb);
      var again = keepKey && nb.querySelector('.day-btn[data-day="' + keepKey + '"]:not([disabled])');
      if (again) { $$(".day-btn", nb).forEach(function (o) { o.classList.toggle("selected", o === again); o.setAttribute("aria-pressed", o === again); }); state.day = again.getAttribute("data-label"); state.dayKey = keepKey; }
      buildSlots(grid, state.dayKey === todayKey());
      state.slot = again ? keepSlot : null;
      if (state.slot && !slotTooSoon()) selectSlot(grid, keepSlot); else state.slot = null;
    } else if (slotTooSoon()) {
      buildSlots(grid, true);
      var e = $("[data-slot-error]", cont); if (e) { e.textContent = "That time has passed. Please pick a later slot."; e.hidden = false; }
    }
  }
  function selectSlot(grid, hh) {
    var b = grid && grid.querySelector('.slot[data-slot="' + hh + '"]:not([disabled])'); if (!b) { state.slot = null; return; }
    $$(".slot", grid).forEach(function (o) { o.classList.toggle("selected", o === b); o.setAttribute("aria-pressed", o === b); });
    state.slot = hh;
  }

  function paintSummary() {
    var m = D.models.filter(function (x) { return x.id === state.modelId; })[0];
    $$("[data-tr-summary]").forEach(function (el) {
      el.innerHTML = "<span><b>" + esc(m ? m.name : "") + "</b></span><span>" + esc(state.day || "") + "</span><span>" + (state.slot ? label12(state.slot) : "") + "</span>";
    });
  }

  /* ---------- details validation ---------- */
  function normPhone(v) {
    var d = String(v || "").replace(/\D/g, "");
    if (d.length === 12 && d.indexOf("91") === 0) d = d.slice(2);
    else if (d.length === 11 && d.charAt(0) === "0") d = d.slice(1);
    return d;
  }
  function checkField(f) {
    var v = f.value.trim(), bad = false;
    if (f.name === "phone") bad = !/^[6-9]\d{9}$/.test(normPhone(v));
    else if (f.hasAttribute("required")) bad = v.length < 2;
    var fld = f.closest(".field"); if (fld) fld.classList.toggle("invalid", bad);
    f.setAttribute("aria-invalid", bad ? "true" : "false");
    return !bad;
  }

  function boot() {
    var cont = $("[data-tour-stepper]"); if (!cont) return;
    var mbox = $("[data-stepper-models]", cont); if (mbox) buildModels(mbox);
    var dbox = $("[data-day-grid]", cont), todaySel = dbox ? buildDays(dbox) : true;
    var grid = $("[data-slot-grid]", cont); buildSlots(grid, todaySel);
    if (grid) {
      var err = document.createElement("p"); err.className = "slot-error"; err.setAttribute("data-slot-error", ""); err.setAttribute("role", "alert"); err.hidden = true; err.textContent = "Please pick a time to continue.";
      grid.parentNode.insertBefore(err, grid.nextSibling);
      grid.addEventListener("click", function (e) {
        var b = e.target.closest(".slot"); if (!b || b.disabled) return;
        $$(".slot", grid).forEach(function (o) { o.classList.toggle("selected", o === b); o.setAttribute("aria-pressed", o === b); });
        state.slot = b.getAttribute("data-slot"); err.hidden = true;
      });
    }
    $$("[data-stepper-next]", cont).forEach(function (b) {
      b.addEventListener("click", function () {
        if (state.step === 2) refreshTimes();
        if (state.step === 2 && !state.slot) { var e = $("[data-slot-error]", cont); if (e) { if (e.hidden) e.textContent = "Please pick a time to continue."; e.hidden = false; } toast("Pick a time slot first."); return; }
        showStep(Math.min(3, state.step + 1));
      });
    });
    $$("[data-stepper-back]", cont).forEach(function (b) { b.addEventListener("click", function () { showStep(Math.max(1, state.step - 1)); }); });
    var form = $("[data-tour-form]", cont);
    if (!form) return;
    $$("input", form).forEach(function (f) {
      f.addEventListener("input", function () { if (f.closest(".field.invalid")) checkField(f); });
      f.addEventListener("blur", function () { if (f.value.trim()) checkField(f); });
    });
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var ok = true, firstBad = null;
      $$("[required]", form).forEach(function (f) { if (!checkField(f)) { ok = false; if (!firstBad) firstBad = f; } });
      if (slotTooSoon()) { buildSlots($("[data-slot-grid]", cont), true); showStep(2); var se2 = $("[data-slot-error]", cont); if (se2) { se2.textContent = "That time has passed. Please pick a later slot."; se2.hidden = false; } return; }
      if (!state.slot) { ok = false; showStep(2); var se = $("[data-slot-error]", cont); if (se) se.hidden = false; return; }
      if (!ok) { if (firstBad) firstBad.focus(); form.dispatchEvent(new CustomEvent("nirbhay:invalid", { bubbles: true })); return; }
      var m = D.models.filter(function (x) { return x.id === state.modelId; })[0];
      var fd = new FormData(form);
      var msg = "Hi Nirbhay EV! I'd like to book a test ride.\nModel: " + (m ? m.name : "") + "\nDay: " + state.day + " (" + state.dayKey + ")\nTime: " + label12(state.slot) +
        "\nName: " + String(fd.get("name")).trim() + "\nPhone: +91 " + normPhone(fd.get("phone")) + "\nArea: " + String(fd.get("area")).trim();
      var url = WA + "?text=" + encodeURIComponent(msg);
      var link = $("[data-tr-walink]", cont); if (link) { link.href = url; link.hidden = false; }
      var w = window.open(url, "_blank", "noopener,noreferrer");
      form.dispatchEvent(new CustomEvent("nirbhay:booked", { bubbles: true, detail: { url: url } }));
      toast("Opening WhatsApp with your booking…");
    });
  }
  window.NirbhayTour = { ist: ist, firstFree: firstFree, normPhone: normPhone };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
