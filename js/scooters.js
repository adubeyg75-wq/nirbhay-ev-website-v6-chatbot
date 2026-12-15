/* Nirbhay EV - scooters.js
   Compare tray (pick 2-3 models -> side-by-side table) and the daily-distance range finder. */
(function () {
  "use strict";
  var D = window.NIRBHAY_DATA || { models: [] };
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  var R = function (m) { return window.NirbhayRange ? window.NirbhayRange.max(m) : 0; };
  var Rmin = function (m) { return window.NirbhayRange ? window.NirbhayRange.min(m) : 0; };

  function initCompare() {
    var tray = $(".cmp-tray"), out = $("#compare-out"); if (!tray || !out) return;
    var picked = [];
    function paint() {
      $(".names", tray).innerHTML = picked.length ? "Comparing <b>" + picked.map(function (id) { return D.models.filter(function (m) { return m.id === id; })[0].name; }).join(" · ") + "</b>" : "";
      tray.classList.toggle("show", picked.length > 0);
      document.body.classList.toggle("cmp-on", picked.length > 0);
      $("[data-do-compare]", tray).disabled = picked.length < 2;
    }
    document.addEventListener("change", function (e) {
      if (!e.target.matches(".mcard .cmp input")) return;
      var id = e.target.value;
      if (e.target.checked) { if (picked.length >= 3) { e.target.checked = false; window.VT && VT.toast("Compare up to 3 models at a time."); return; } picked.push(id); }
      else picked = picked.filter(function (x) { return x !== id; });
      paint();
    });
    $("[data-clear-compare]", tray).addEventListener("click", function () { picked = []; $$(".mcard .cmp input").forEach(function (i) { i.checked = false; }); paint(); });
    $("[data-do-compare]", tray).addEventListener("click", function () {
      var ms = picked.map(function (id) { return D.models.filter(function (m) { return m.id === id; })[0]; });
      var best = Math.max.apply(null, ms.map(R));
      var N = window.NEV;
      function li(m) { return m.lithium || []; }
      var rows = [
        ["Type", function (m) { return m.kindLabel; }],
        ["Lithium battery options", function (m) { return li(m).map(function (v) { return v.battery; }).join("<br>"); }],
        ["Peak motor power", function (m) { return (li(m)[0] || {}).peakW + " W"; }],
        ["Practical range (lithium)", function (m) { return li(m).map(function (v) { return v.rangeKm; }).join(" / ") + " km"; }, function (m) { return R(m) === best; }],
        ["Lithium price", function (m) { return li(m).map(function (v) { return N.inr(v.price); }).join("<br>"); }],
        ["Lead-acid price", function (m) { return (m.leadAcid || []).length ? m.leadAcid.map(function (v) { return N.inr(v.price) + " <small>(" + v.rangeKm + " km)</small>"; }).join("<br>") : "Not listed"; }],
        ["Battery warranty", function (m) { return "Lithium 3+3 = 6 yrs" + ((m.leadAcid || []).length ? "<br>Lead-acid 1 yr" : ""); }]
      ];
      out.innerHTML = '<div class="cmp-table-wrap" data-anim="up"><table class="cmp-table"><thead><tr><th></th>' +
        ms.map(function (m) { return '<th><img src="' + m.art + '" alt="">' + m.name + "</th>"; }).join("") + "</tr></thead><tbody>" +
        rows.map(function (r) { return "<tr><th>" + r[0] + "</th>" + ms.map(function (m) { return "<td" + (r[2] && r[2](m) ? ' class="win"' : "") + ">" + r[1](m) + "</td>"; }).join("") + "</tr>"; }).join("") +
        "</tbody></table></div>";
      out.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function initFinder() {
    var input = $("#finder-km"), list = $("#finder-out"); if (!input || !list) return;
    list.innerHTML = D.models.map(function (m) { return '<div class="fo" data-id="' + m.id + '"><b>' + m.name + "</b><span>up to " + m.lithium[m.lithium.length - 1].rangeKm + " km (lithium)</span></div>"; }).join("");
    function upd() {
      var km = +input.value; $("#finder-val").textContent = km;
      var n = 0;
      $$(".fo", list).forEach(function (row) {
        var m = D.models.filter(function (x) { return x.id === row.getAttribute("data-id"); })[0];
        var ok = Rmin(m) >= km * 1.2; // keep a 20% buffer for the return trip, hills and battery ageing
        row.classList.toggle("ok", ok); row.classList.toggle("no", !ok); if (ok) n++;
      });
      $("#finder-msg").textContent = n ? n + " of " + D.models.length + " models cover this on one charge with their biggest lithium battery, keeping a 20% safety buffer." : "Above one charge's comfortable range in the city. Plan a top-up charge at work, or ask us which battery suits you.";
    }
    input.addEventListener("input", upd); upd();
  }

  function boot() { initCompare(); initFinder(); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
