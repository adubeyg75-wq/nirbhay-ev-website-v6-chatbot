/* Nirbhay EV — ev-calc.js
   Petrol vs electric scooter savings calculator.
   Estimates monthly/yearly savings from user inputs. */

(function () {
  "use strict";

  function $(sel) { return document.querySelector(sel); }

  function animate(el, target) {
    var dur = 1400;
    var start = null;
    function step(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / dur, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Number(target * eased).toLocaleString("en-IN", { maximumFractionDigits: 0 });
      if (p < 1) requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  function compute() {
    var dailyKm = Number($("#ev-daily-km").value) || 0;
    var petrolPrice = Number($("#ev-petrol-price").value) || 0;
    var petrolMi = Number($("#ev-petrol-mi").value) || 0;
    var elecRate = Number($("#ev-elec-rate").value) || 0;
    var evCons = Number($("#ev-ev-consumption").value) || 0;

    var petrolMonthlyKm = dailyKm * 30;
    var petrolMonthlyCost = petrolMi > 0 ? (petrolMonthlyKm / petrolMi) * petrolPrice : 0;
    var evMonthlyCost = elecRate * evCons * petrolMonthlyKm;
    var monthly = Math.max(0, petrolMonthlyCost - evMonthlyCost);
    var yearly = monthly * 12;
    return { monthly: monthly, yearly: yearly };
  }

  function render() {
    var r = compute();
    var container = $("#ev-calc-results");
    if (!container) return;
    var ks = container.querySelectorAll("[data-count]");
    if (ks.length >= 2) {
      animate(ks[0], r.monthly);
      animate(ks[1], r.yearly);
    }
  }

  function boot() {
    var form = document.querySelector("[data-ev-calc]");
    if (!form) return;
    form.addEventListener("submit", function (e) { e.preventDefault(); render(); });
    var t; form.addEventListener("input", function () { clearTimeout(t); t = setTimeout(render, 250); });
    render();
  }

  document.addEventListener("DOMContentLoaded", boot);
})();
