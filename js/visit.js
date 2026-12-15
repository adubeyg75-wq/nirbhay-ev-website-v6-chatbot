/* Nirbhay EV - visit.js
   Live IST clock, open/closed pill with countdown, and today's highlight on the week strip. */
(function () {
  "use strict";
  function $(s) { return document.querySelector(s); }
  function ist() { return window.NirbhayIST ? window.NirbhayIST() : new Date(); }
  function tick() {
    var n = ist(), h = n.getHours(), m = n.getMinutes(), s = n.getSeconds();
    var H = $(".clock .h"), M = $(".clock .m"), S = $(".clock .s");
    if (H) { H.style.transform = "rotate(" + ((h % 12) * 30 + m * 0.5) + "deg)"; M.style.transform = "rotate(" + (m * 6 + s * 0.1) + "deg)"; S.style.transform = "rotate(" + (s * 6) + "deg)"; }
    var pill = $("#open-pill"), sub = $("#open-sub");
    if (pill) {
      var mins = h * 60 + m, open = mins >= 600 && mins < 1260;
      pill.classList.toggle("closed", !open);
      pill.querySelector("span").textContent = open ? "Open now" : "Closed now";
      if (open) { var left = 1260 - mins; sub.textContent = "Closes at 9:00 PM · " + Math.floor(left / 60) + "h " + (left % 60) + "m left today"; }
      else { var until = mins < 600 ? 600 - mins : 1440 - mins + 600; sub.textContent = "Opens at 10:00 AM · in " + Math.floor(until / 60) + "h " + (until % 60) + "m"; }
    }
  }
  function boot() {
    var d = ist().getDay();
    var el = document.querySelector('.day[data-d="' + d + '"]'); if (el) el.classList.add("today");
    tick(); setInterval(tick, 1000);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
