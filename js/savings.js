/* Nirbhay EV - savings.js
   Live petrol-vs-electric cost model for savings.html. Every slider updates every
   number and chart instantly. All figures are estimates from the user's own inputs. */
(function () {
  "use strict";
  var CO2_PETROL = 2.31;  // kg CO2 per litre of petrol burned (standard combustion factor)
  var CO2_GRID = 0.71;    // kg CO2 per kWh, approx. Indian grid average (CEA baseline)
  function $(s) { return document.querySelector(s); }
  function inr(n) { return "\u20B9" + Math.round(n).toLocaleString("en-IN"); }
  var ids = ["km", "pp", "mi", "er", "uc", "rc"];

  function read() { var o = {}; ids.forEach(function (k) { o[k] = parseFloat($("#sv-" + k).value) || 0; }); return o; }

  function calc(v) {
    var monthKm = v.km * 30;
    var litres = v.mi > 0 ? monthKm / v.mi : 0;
    var petrol = litres * v.pp;
    var kwhPerKm = v.rc > 0 ? v.uc / v.rc : 0;
    var units = monthKm * kwhPerKm;
    var ev = units * v.er;
    return {
      petrol: petrol, ev: ev, month: Math.max(0, petrol - ev), year: Math.max(0, petrol - ev) * 12,
      five: Math.max(0, petrol - ev) * 60,
      pkm: v.mi > 0 ? v.pp / v.mi : 0, ekm: kwhPerKm * v.er,
      co2: ((litres * CO2_PETROL) - (units * CO2_GRID)) * 12,
      charges: v.rc > 0 ? Math.ceil(monthKm / v.rc) : 0
    };
  }

  function drawLine(r) {
    var svg = $("#sv-line"); if (!svg) return;
    var W = 600, H = 260, P = 40, months = 60, maxV = r.petrol * months || 1;
    function pt(i, val) { return [P + (i / months) * (W - P - 10), H - P - (val / maxV) * (H - P - 16)]; }
    function pts(per) { var a = []; for (var i = 0; i <= months; i += 3) a.push(pt(i, per * i)); return a; }
    function d(a) { return a.map(function (p, i) { return (i ? "L" : "M") + p[0].toFixed(1) + "," + p[1].toFixed(1); }).join(""); }
    var P1 = pts(r.petrol), P2 = pts(r.ev);
    svg.querySelector(".ln.p").setAttribute("d", d(P1));
    svg.querySelector(".ln.e").setAttribute("d", d(P2));
    svg.querySelector(".area").setAttribute("d", d(P1.concat(P2.slice().reverse())) + "Z");
    var yl = svg.querySelectorAll(".axis .y text");
    [0, 0.5, 1].forEach(function (f, i) { if (yl[i]) yl[i].textContent = inr(maxV * f); });
    var tag = svg.querySelector(".gap-tag");
    if (tag) { var a = pt(60, r.petrol * 60), b = pt(60, r.ev * 60); tag.setAttribute("x", W - 14); tag.setAttribute("y", ((a[1] + b[1]) / 2 + 4).toFixed(1)); tag.textContent = "Saved " + inr(r.five); }
  }

  function render() {
    var v = read(), r = calc(v);
    ids.forEach(function (k) { var o = $("#sv-" + k + "-o"); if (o) o.textContent = $("#sv-" + k).getAttribute("data-fmt").replace("{v}", $("#sv-" + k).value); });
    $("#sv-month").textContent = inr(r.month);
    $("#sv-year").textContent = inr(r.year);
    $("#sv-five").textContent = inr(r.five);
    $("#sv-pcost").textContent = inr(r.petrol);
    $("#sv-ecost").textContent = inr(r.ev);
    var mx = Math.max(r.petrol, r.ev, 1);
    $("#sv-pbar").style.width = (r.petrol / mx * 100) + "%";
    $("#sv-ebar").style.width = Math.max(2, r.ev / mx * 100) + "%";
    $("#sv-pkm").textContent = "\u20B9" + r.pkm.toFixed(2);
    $("#sv-ekm").textContent = "\u20B9" + r.ekm.toFixed(2);
    $("#sv-co2").textContent = Math.max(0, Math.round(r.co2)).toLocaleString("en-IN") + " kg";
    $("#sv-charges").textContent = r.charges;
    var pct = r.petrol > 0 ? Math.round((1 - r.ev / r.petrol) * 100) : 0;
    $("#sv-pct").textContent = pct + "%";
    var ring = document.querySelector("#sv-ring .val"); if (ring) ring.style.strokeDashoffset = (502.65 * (1 - pct / 100)).toFixed(1);
    drawLine(r);
  }

  function boot() {
    if (!$("#sv-km")) return;
    ids.forEach(function (k) { $("#sv-" + k).addEventListener("input", render); });
    document.querySelectorAll("[data-preset]").forEach(function (b) {
      b.addEventListener("click", function () {
        $("#sv-km").value = b.getAttribute("data-preset"); render();
        document.querySelectorAll("[data-preset]").forEach(function (x) { x.classList.toggle("active", x === b); });
      });
    });
    render();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
