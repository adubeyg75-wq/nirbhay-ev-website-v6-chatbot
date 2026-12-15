/* Nirbhay EV - site.js
   Renders the lineup, reviews and open-now badges from window.NIRBHAY_DATA (js/data.js).
   No fetch(): works from file://, any static host, or a sub-folder. */
(function () {
  "use strict";
  var D = window.NIRBHAY_DATA || { showroom: {}, models: [] };
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  var WA = (D.showroom && D.showroom.whatsapp) || "https://wa.me/917767888898";

  /* ---------- Lineup helpers (prices, ranges) ---------- */
  function hiOf(r) { var p = String(r == null ? "" : r).replace("+", "").split("-"); return Number(p[p.length - 1]) || 0; }
  function loOf(r) { return Number(String(r == null ? "" : r).replace("+", "").split("-")[0]) || 0; }
  function variants(m, chem) { return (chem === "lead" ? m.leadAcid : m.lithium) || []; }
  function maxRange(m) { return Math.max.apply(null, [0].concat((m.lithium || []).map(function (v) { return hiOf(v.rangeKm); }))); }
  function minRange(m) { var l = m.lithium || []; return l.length ? loOf(l[l.length - 1].rangeKm) : 0; }
  function fromPrice(m, chem) { var ps = variants(m, chem).map(function (v) { return v.price; }).filter(function (x) { return x; }); return ps.length ? Math.min.apply(null, ps) : null; }
  function inr(n) { return n ? "\u20B9" + Number(n).toLocaleString("en-IN") : "Ask us"; }
  function rangeTxt(r) { return r ? r + " km" : "-"; }
  window.NirbhayRange = { max: maxRange, min: minRange, hi: hiOf, lo: loOf };
  window.NEV = { inr: inr, fromPrice: fromPrice, variants: variants, maxRange: maxRange, minRange: minRange, hi: hiOf, lo: loOf, wa: WA, rangeTxt: rangeTxt };

  /* ---------- Open now (IST) ---------- */
  /* Returns a Date whose LOCAL fields (getHours, getDate...) show the current time in Asia/Kolkata,
     whatever timezone the visitor's device is set to. */
  function istNow() {
    var n = new Date();
    try {
      var f = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23" });
      var o = {}; f.formatToParts(n).forEach(function (p) { o[p.type] = p.value; });
      var h = +o.hour % 24;
      return new Date(+o.year, +o.month - 1, +o.day, h, +o.minute, +o.second);
    } catch (e) {
      return new Date(n.getTime() + (n.getTimezoneOffset() + 330) * 60000);
    }
  }
  window.NirbhayIST = istNow;
  function isOpen() {
    var h = (D.showroom && D.showroom.hours) || { open: "10:00", close: "21:00" };
    var n = istNow(), m = n.getHours() * 60 + n.getMinutes();
    var o = h.open.split(":"), c = h.close.split(":");
    return m >= (+o[0] * 60 + +o[1]) && m < (+c[0] * 60 + +c[1]);
  }
  window.NirbhayIsOpen = isOpen;
  function initOpenNow() {
    var open = isOpen();
    $$("[data-open-now]").forEach(function (b) { b.textContent = open ? "Open now" : "Closed now"; b.classList.toggle("is-closed", !open); });
  }

  /* ---------- Reviews ---------- */
  function renderReviews() {
    var grid = $("[data-reviews]"); if (!grid) return;
    grid.innerHTML = (D.showroom.reviews || []).map(function (r) {
      return '<article class="card testimonial" data-anim="up">' +
        '<div class="stars" aria-label="Rated 5 out of 5">&#9733;&#9733;&#9733;&#9733;&#9733;</div>' +
        "<blockquote>" + esc(r.text) + "</blockquote>" +
        '<div class="t-author"><span class="t-avatar" style="background:#0B1220;color:#22C55E">G</span>' +
        '<span class="t-meta"><strong>' + esc(r.authorName || "Google reviewer") + "</strong><span>" + esc(r.date) + " · " + esc(r.source) + "</span></span></div>" +
        "</article>";
    }).join("");
  }

  /* ---------- Lineup cards with Lithium / Lead-acid toggle + variant picker ---------- */
  var MAXKM = 130;
  function waText(m, chem, v) {
    var t = "Hi Nirbhay EV, I'm interested in the " + m.name;
    if (v) t += " (" + (chem === "lead" ? "lead-acid, " + rangeTxt(v.rangeKm) : "lithium phosphate " + v.battery + ", " + rangeTxt(v.rangeKm)) + (v.price ? ", " + inr(v.price) : "") + ")";
    return WA + "?text=" + encodeURIComponent(t + ". Please confirm the price and availability.");
  }
  function pwState(el) { return { chem: el.getAttribute("data-chem") || "li", vi: +(el.getAttribute("data-vi") || 0) }; }
  function pwInner(m, chem, vi) {
    var vs = variants(m, chem); var v = vs[vi] || vs[0];
    var chips = vs.map(function (x, i) {
      var lbl = chem === "lead" ? rangeTxt(x.rangeKm) : x.ah + "Ah";
      return '<button type="button" class="pw-chip' + (i === vi ? " on" : "") + '" data-pw-v="' + i + '" aria-pressed="' + (i === vi) + '">' + esc(lbl) + "</button>";
    }).join("");
    var w = v ? Math.min(100, Math.round(hiOf(v.rangeKm) / MAXKM * 100)) : 0;
    return '<div class="pw-chips" role="group" aria-label="Battery variant">' + chips + "</div>" +
      '<div class="pw-rng"><small><span>Practical range*</span><b data-pw-range>' + esc(v ? rangeTxt(v.rangeKm) : "-") + '</b></small><div class="bt"><div class="bf" style="--w:' + w + '%"></div></div></div>' +
      '<div class="pw-sp">' +
        (chem === "lead"
          ? '<div><b>Lead-acid</b><span>battery</span></div><div><b>1 yr</b><span>warranty</span></div>'
          : '<div><b>' + esc(v.battery) + '</b><span>smart lithium phosphate</span></div><div><b>' + esc(v.peakW) + 'W</b><span>peak motor</span></div>') +
      "</div>" +
      '<div class="pw-price"><span class="pw-lbl">' + (chem === "lead" ? "Lead-acid price" : "Lithium phosphate price") + '</span><b data-pw-price>' + inr(v && v.price) + "</b></div>";
  }
  function priceWidget(m) {
    var hasLead = (m.leadAcid || []).length > 0, c0 = hasLead ? "lead" : "li";
    /* v6: lead-acid button first and selected by default (owner's request); lithium phosphate when lead-acid is not listed */
    return '<div class="pw" data-pw="' + esc(m.id) + '" data-chem="' + c0 + '" data-vi="0">' +
      '<div class="pw-tog" role="group" aria-label="Battery type">' +
        '<button type="button"' + (hasLead ? ' class="on"' : "") + ' data-pw-chem="lead" aria-pressed="' + hasLead + '"' + (hasLead ? "" : ' disabled title="Lead-acid price not listed for this model"') + '>Lead-acid <small>' + (hasLead ? "1-yr warranty" : "not listed") + "</small></button>" +
        '<button type="button"' + (hasLead ? "" : ' class="on"') + ' data-pw-chem="li" aria-pressed="' + !hasLead + '">Lithium phosphate <small>6-yr warranty</small></button>' +
        '<i class="pw-thumb" aria-hidden="true"></i>' +
      "</div>" +
      '<div class="pw-body">' + pwInner(m, c0, 0) + "</div></div>";
  }
  window.NirbhayPriceWidget = priceWidget;
  function modelById(id) { return (D.models || []).filter(function (x) { return x.id === id; })[0]; }
  function tweenPrice(el, from, to) {
    if (!el || !from || !to || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var t0 = performance.now(), d = 520;
    (function f(t) { var k = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - k, 3); el.textContent = inr(Math.round(from + (to - from) * e)); if (k < 1) requestAnimationFrame(f); else el.textContent = inr(to); })(t0);
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-pw-chem],[data-pw-v]"); if (!b || b.disabled) return;
    var el = b.closest("[data-pw]"); if (!el) return;
    var m = modelById(el.getAttribute("data-pw")); if (!m) return;
    var st = pwState(el), oldV = variants(m, st.chem)[st.vi], oldP = oldV && oldV.price;
    if (b.hasAttribute("data-pw-chem")) {
      st.chem = b.getAttribute("data-pw-chem"); st.vi = 0;
      $$("[data-pw-chem]", el).forEach(function (x) { var on = x === b; x.classList.toggle("on", on); x.setAttribute("aria-pressed", on); });
      el.setAttribute("data-chem", st.chem);
    } else st.vi = +b.getAttribute("data-pw-v");
    el.setAttribute("data-vi", st.vi);
    var body = $(".pw-body", el); body.innerHTML = pwInner(m, st.chem, st.vi);
    var bf = $(".bf", body); if (bf) { void bf.offsetWidth; body.classList.add("pw-live"); }
    var nv = variants(m, st.chem)[st.vi];
    tweenPrice($("[data-pw-price]", body), oldP, nv && nv.price);
    var card = el.closest("[data-id]"); var wa = card && $("[data-pw-wa]", card); if (wa) wa.href = waText(m, st.chem, nv);
  });

  function card(m, withCompare) {
    var c0 = (m.leadAcid || []).length ? "lead" : "li", v0 = variants(m, c0)[0];
    return '<article class="mcard" data-anim="up" data-id="' + esc(m.id) + '" data-kind="' + esc(m.kind) + '" data-range="' + maxRange(m) + '">' +
      '<div class="mm"><img src="' + esc(m.art) + '" alt="Nirbhay EV ' + esc(m.name) + ' (illustration)" loading="lazy" width="640" height="480">' +
      '<span class="badge badge-green">' + esc(m.kindLabel) + "</span>" + '<span class="mm-note">Illustration</span></div>' +
      '<div class="mb"><div><h3>' + esc(m.name) + '</h3><div class="by">' + esc(m.tagline) + "</div></div>" +
      priceWidget(m) +
      (withCompare ? '<label class="cmp"><input type="checkbox" value="' + esc(m.id) + '"> Add to compare</label>' : "") +
      '<div class="acts"><a class="btn btn-outline-navy btn-sm" data-pw-wa href="' + waText(m, c0, v0) + '" target="_blank" rel="noopener noreferrer">Ask on WhatsApp</a>' +
      '<a class="btn btn-green btn-sm" href="test-ride.html?model=' + esc(m.id) + '">Test ride</a></div>' +
      "</div></article>";
  }
  window.NirbhayCard = card;

  function renderModels() {
    var box = $("[data-models]"); if (!box) return;
    var chips = $("[data-model-filters]");
    var withCompare = box.hasAttribute("data-compare");
    var models = D.models || [];
    var filters = [["all", "All 8 models"], ["scooter", "Scooters"], ["cargo", "Loaders & 3-wheelers"], ["100", "100+ km options"]];
    function pass(f, m) { if (f === "all") return true; if (f === "scooter") return m.kind === "scooter"; if (f === "cargo") return m.kind !== "scooter"; return maxRange(m) >= Number(f); }
    if (chips) {
      chips.innerHTML = filters.map(function (f, i) { return '<button class="chip chip-btn' + (i ? "" : " active") + '" type="button" data-filter="' + f[0] + '" aria-pressed="' + (i ? "false" : "true") + '">' + f[1] + "</button>"; }).join("");
      chips.addEventListener("click", function (e) {
        var b = e.target.closest(".chip-btn"); if (!b) return;
        $$(".chip-btn", chips).forEach(function (c) { c.classList.toggle("active", c === b); c.setAttribute("aria-pressed", c === b); });
        var f = b.getAttribute("data-filter");
        $$(".mcard", box).forEach(function (c) {
          var m = modelById(c.getAttribute("data-id"));
          var ok = pass(f, m); c.classList.toggle("hide", !ok);
          if (ok) { c.classList.remove("in"); void c.offsetWidth; c.classList.add("in"); }
        });
        box.dispatchEvent(new CustomEvent("nirbhay:filtered", { bubbles: true }));
      });
    }
    box.innerHTML = models.map(function (m) { return card(m, withCompare); }).join("");
    if (window.NirbhayReveal) window.NirbhayReveal(box);
    document.dispatchEvent(new CustomEvent("nirbhay:models"));
  }

  /* ---------- Full price list (tabs) ----------
     v6: default view is "Side by side" (lead-acid next to lithium phosphate, same battery option per row),
     with single-battery tabs still available. Lead-acid comes first, as the owner asked. */
  function renderPriceList() {
    var box = $("[data-pricelist]"); if (!box) return;
    var models = D.models || [];
    function head(m, i) { return '<article class="pl-card" style="--i:' + i + '"><header><img src="' + esc(m.art) + '" alt="" width="96" height="72" loading="lazy"><div><h3>' + esc(m.name) + "</h3><span>" + esc(m.tagline) + "</span></div></header>"; }
    function table(chem) {
      return models.map(function (m, i) {
        var vs = variants(m, chem);
        var rows = vs.length ? vs.map(function (v) {
          return "<tr><td>" + (chem === "lead" ? "Lead-acid" : esc(v.battery)) + "</td>" + (chem === "lead" ? "" : "<td>" + esc(v.peakW) + " W</td>") + "<td>" + esc(rangeTxt(v.rangeKm)) + '</td><td class="pl-p">' + inr(v.price) + "</td></tr>";
        }).join("") : '<tr><td colspan="4" class="pl-na">Lead-acid price not listed. Ask us on WhatsApp.</td></tr>';
        return head(m, i) +
          '<table><thead><tr><th scope="col">Battery</th>' + (chem === "lead" ? "" : '<th scope="col">Peak motor</th>') + '<th scope="col">Range*</th><th scope="col">Price</th></tr></thead><tbody>' + rows + "</tbody></table></article>";
      }).join("");
    }
    function cell(v, chem) {
      if (!v) return '<td class="pl-c pl-na">' + (chem === "lead" ? "Ask us" : "-") + "</td>";
      return '<td class="pl-c"><b class="pl-p">' + inr(v.price) + "</b><span>" + esc(rangeTxt(v.rangeKm)) + "</span>" + (chem === "li" && v.battery ? '<span class="pl-bat">' + esc(v.battery) + "</span>" : "") + "</td>";
    }
    function both() {
      return models.map(function (m, i) {
        var la = m.leadAcid || [], li = m.lithium || [], n = Math.max(la.length, li.length), rows = "";
        for (var k = 0; k < n; k++) rows += '<tr><th scope="row" class="pl-opt">' + (k + 1) + "</th>" + cell(la[k], "lead") + cell(li[k], "li") + "</tr>";
        var note = la.length ? "" : '<p class="pl-na pl-sub">Lead-acid price not listed for this model. Ask us on WhatsApp.</p>';
        return head(m, i) + '<table class="pl-both"><thead><tr><th scope="col" class="pl-opt" title="Battery option">#</th><th scope="col" class="pl-h-lead">Lead-acid<small>1-yr warranty</small></th><th scope="col" class="pl-h-li">Lithium phosphate<small>6-yr warranty</small></th></tr></thead><tbody>' + rows + "</tbody></table>" + note +
          '<p class="pl-motor">Peak motor ' + esc((li[0] || {}).peakW) + " W</p></article>";
      }).join("");
    }
    var tabs = $$("[data-pl-tab]", box), grid = $("[data-pl-grid]", box), feat = $("[data-pl-feat]", box);
    var FEAT = { both: "Same battery option on each row: lead-acid (1 year warranty) on the left, smart lithium phosphate (LFP, 6 year warranty) on the right",
      lead: "Lead-acid battery · 1 year warranty",
      li: "Fire-proof smart lithium phosphate (LFP) battery · IP64 rating · Battery warranty 3+3 = 6 years" };
    function show(chem) {
      tabs.forEach(function (t) { var on = t.getAttribute("data-pl-tab") === chem; t.classList.toggle("on", on); t.setAttribute("aria-selected", on); });
      grid.classList.remove("pl-in"); grid.innerHTML = chem === "both" ? both() : table(chem); void grid.offsetWidth; grid.classList.add("pl-in");
      grid.classList.toggle("pl-grid-both", chem === "both");
      if (feat) feat.textContent = FEAT[chem] || "";
    }
    tabs.forEach(function (t) { t.addEventListener("click", function () { show(t.getAttribute("data-pl-tab")); }); });
    show(tabs.length && tabs[0].getAttribute("data-pl-tab") === "both" ? "both" : "li");
  }

  function boot() { initOpenNow(); renderReviews(); renderModels(); renderPriceList(); setInterval(initOpenNow, 60000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
