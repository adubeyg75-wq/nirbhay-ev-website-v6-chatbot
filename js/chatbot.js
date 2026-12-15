/* Nirbhay EV - chatbot.js
   Fully offline website assistant. No API, no network, no external libraries.
   Knowledge comes ONLY from window.NIRBHAY_DATA (js/data.js, which mirrors
   data/site.json + data/models.json) and fixed answers taken from the site's own pages.
   Matching: keyword/intent scoring + synonyms + Hinglish words + simple fuzzy (edit distance).
   Anything it cannot answer gets the exact fallback line plus WhatsApp and Call buttons. */
(function () {
  "use strict";
  var D = window.NIRBHAY_DATA;
  if (!D || !D.showroom) return;
  var S = D.showroom, M = D.models || [];
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var FALLBACK = "I can't provide info about that. Contact our team for more info";
  var WA = S.whatsapp || "https://wa.me/917767888898";
  var TEL = "tel:" + String(S.phone || "").replace(/[^\d+]/g, "");
  var DIR = S.directionsUrl || ("https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent(S.mapQuery || "Nirbhay EV, Achole Road, Nalasopara East"));
  var MAPS = S.mapsUrl || DIR;
  var KEY = "nirbhay-chat-v5", GKEY = "nirbhay-greet-v5";
  var P = D.pricing || {}, OP = D.operator || {};
  function inr(n) { return n ? "\u20B9" + Number(n).toLocaleString("en-IN") : "Ask us"; }

  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function t12(hm) { var p = String(hm).split(":"), h = +p[0], m = p[1] || "00"; var ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12; return h + (m !== "00" ? ":" + m : "") + " " + ap; }
  var OPEN = t12((S.hours || {}).open || "10:00"), CLOSE = t12((S.hours || {}).close || "21:00");
  function isOpen() { return window.NirbhayIsOpen ? window.NirbhayIsOpen() : null; }
  function waText(t) { return WA + "?text=" + encodeURIComponent(t); }

  /* ---------- Text normalisation + fuzzy ---------- */
  function norm(s) {
    return String(s || "").toLowerCase()
      .replace(/[\u2018\u2019']/g, "").replace(/[^a-z0-9\u0900-\u097f.\s-]/g, " ")
      .replace(/\b(\d+)\s*-\s*(\d+)\b/g, "$1-$2").replace(/\s+/g, " ").trim();
  }
  function lev(a, b) {
    if (Math.abs(a.length - b.length) > 2) return 9;
    var d = [], i, j;
    for (i = 0; i <= a.length; i++) d[i] = [i];
    for (j = 0; j <= b.length; j++) d[0][j] = j;
    for (i = 1; i <= a.length; i++) for (j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  var STOP = " there these then that this what with have here they them other more your from were will would could should where which when whats thats theres time take make home some same name came game come gate ".split(" ").reduce(function (o, w) { if (w) o[w] = 1; return o; }, {});
  function tokMatch(tok, kw) {
    if (tok === kw) return 1;
    if (STOP[tok] || kw.length < 5) return 0;
    if (kw.length >= 5 && tok.length >= 4 && tok.indexOf(kw) === 0) return 0.9;   // licences, timings
    var L = kw.length;
    var dist = lev(tok, kw);
    if (L <= 6 && dist <= 1) return 0.8;
    if (L >= 7 && dist <= 2) return 0.75;
    return 0;
  }

  /* ---------- Synonyms -> canonical words (Hindi/Hinglish included) ---------- */
  var SYN = {
    kahan: "where", kaha: "where", kidhar: "where", pata: "address", jagah: "location", dukaan: "shop", dukan: "shop", showroom: "shop", store: "shop",
    rasta: "route", raasta: "route", pahunche: "reach", pahuche: "reach", pohoche: "reach", aaye: "reach", aayen: "reach", aana: "reach",
    timing: "hours", timings: "hours", time: "hours", samay: "hours", khula: "open", khulta: "open", khule: "open", khulti: "open", khulega: "open", khulegi: "open", khulte: "open", band: "closed", bandh: "closed", kab: "when", aaj: "today", ravivar: "sunday", itwar: "sunday",
    number: "phone", mobile: "phone", contact: "phone", call: "phone", fone: "phone", baat: "talk",
    licence: "license", lisence: "license", lisens: "license", licens: "license", dl: "license", "driving": "license", rc: "registration", rto: "registration",
    kimat: "price", keemat: "price", kimmat: "price", daam: "price", dam: "price", rate: "price", cost: "price", costs: "price", prize: "price", pricing: "price", rupees: "price", rs: "price",
    gaadi: "scooter", gadi: "scooter", gaadiyan: "scooter", bike: "scooter", bikes: "scooter", scooty: "scooter", scooters: "scooter", ev: "scooter", models: "model", vehicle: "scooter",
    chalegi: "range", chalega: "range", average: "range", mileage: "range", distance: "range",
    tez: "speed", fast: "speed", kmph: "speed", speedometer: "speed", raftaar: "speed", raftar: "speed",
    charging: "charge", chaarge: "charge", charj: "charge", ghante: "hours_charge", ghanta: "hours_charge",
    batteries: "battery", baitri: "battery", betri: "battery",
    trial: "testride", demo: "testride", tryout: "testride",
    repair: "service", servicing: "service", mechanic: "service", spare: "spares", parts: "spares", theek: "service", kharab: "service", problem: "service",
    bachat: "savings", bachega: "savings", save: "savings", saving: "savings", kharcha: "savings", calculator: "savings",
    shukriya: "thanks", dhanyavad: "thanks", dhanyawad: "thanks", thx: "thanks", thank: "thanks", thanku: "thanks", ty: "thanks",
    namaste: "hello", namaskar: "hello", hi: "hello", hii: "hello", hey: "hello", hlo: "hello", helo: "hello", hola: "hello",
    bye: "bye", alvida: "bye", tata: "bye",
    colour: "color", colours: "color", colors: "color", rang: "color",
    loan: "emi", finance: "emi", installment: "emi", kist: "emi",
    review: "reviews", rating: "reviews", ratings: "reviews", stars: "reviews",
    guarantee: "warranty", garanti: "warranty", warrenty: "warranty", warranti: "warranty",
    rent: "rental", renting: "rental", kiraya: "rental", kiraye: "rental", hire: "rental", lease: "rental", operator: "rental", rental: "rental",
    fireproof: "fire", aag: "fire", ip64: "fire", waterproof: "fire", barish: "fire", rain: "fire",
    gmail: "email", mail: "email", "e-mail": "email",
    tempo: "loader", cargo: "loader", saman: "loader", maal: "loader"
  };

  /* ---------- Intents ---------- */
  var INTENTS = [
    { id: "greet", kw: ["hello", "good morning", "good evening", "good afternoon", "kaise ho", "how are you"], w: 1 },
    { id: "thanks", kw: ["thanks", "great|0.6", "awesome|0.6", "nice|0.5", "ok thanks", "helpful|0.6", "badhiya|0.6", "accha|0.5"], w: 1 },
    { id: "bye", kw: ["bye", "see you", "goodbye"], w: 1 },
    { id: "bot", kw: ["who are you", "are you a bot", "are you human", "your name", "tum kaun", "aap kaun"], w: 2 },
    { id: "address", kw: ["address", "where", "location", "located", "shop|0.7", "situated", "kaha hai", "kahan hai", "pin code", "pincode"], w: 1 },
    { id: "directions", kw: ["route", "reach", "directions", "direction", "map", "maps", "google maps", "navigate", "how to come", "how do i get", "kaise aaye", "kaise pahunche", "station"], w: 1.2 },
    { id: "landmarks", kw: ["landmark", "landmarks", "near|0.5", "nearby|0.5", "paas|0.5", "capital mall", "d-mart", "dmart", "neminath"], w: 1.2 },
    { id: "hours", kw: ["hours", "open", "closed", "when|0.45", "today|0.4", "sunday", "holiday|0.6", "close", "opening", "closing", "working days", "open today"], w: 1 },
    { id: "phone", kw: ["phone", "whatsapp", "talk|0.6", "reach you", "email", "speak|0.6"], w: 1 },
    { id: "models", kw: ["model", "scooter", "lineup", "options|0.7", "which|0.35", "variants", "available|0.4", "stock|0.6", "kaun|0.5", "konsa|0.5", "list|0.6", "all|0.3"], w: 0.8 },
    { id: "range", kw: ["range", "km|0.6", "per charge", "full charge|0.5", "kitna chalega", "kitna chalti", "one charge", "how far"], w: 1.1 },
    { id: "speed", kw: ["speed", "top speed", "kitna fast", "how fast", "km/h"], w: 1.2 },
    { id: "battery", kw: ["battery", "volt", "ah|0.6", "lithium", "lead-acid", "lead acid", "lead"], w: 1.2 },
    { id: "chem", kw: ["lfp", "nmc", "li-ion", "lithium ion", "lithium-ion", "lifepo4", "chemistry", "battery type", "battery types", "which battery", "best battery", "lithium vs", "vs lead", "lithium or lead", "phosphate", "lithium phosphate", "lifepo", "lfp ya nmc"], w: 1.8 },
    { id: "rental", kw: ["rental", "on rent", "monthly rent", "rent model"], w: 2 },
    { id: "fire", kw: ["fire", "safe|0.6", "safety|0.6", "blast", "explode", "water|0.6", "dust|0.6"], w: 1.6 },
    { id: "loader", kw: ["loader", "three wheeler", "3 wheeler", "3-wheeler", "two wheeler loader", "goods", "load|0.6"], w: 1.3 },
    { id: "charge", kw: ["charge", "hours_charge", "charging time", "how long to charge", "kitne ghante", "socket", "plug", "charger"], w: 1.1 },
    { id: "license", kw: ["license", "registration", "insurance", "number plate", "no licence", "low-speed", "low speed", "rules|0.6", "age|0.5", "papers|0.6", "documents|0.6"], w: 1.3 },
    { id: "price", kw: ["price", "how much", "kitne ka", "kitne ki", "kitna paisa", "on-road", "on road", "ex-showroom", "quote", "budget", "cheap|0.6", "sasta|0.6", "discount|0.6", "offer|0.5", "offers|0.5"], w: 1.4 },
    { id: "emi", kw: ["emi", "monthly payment", "down payment"], w: 1.6 },
    { id: "testride", kw: ["testride", "test ride", "test drive", "try|0.5", "ride book", "book a ride", "test|0.6"], w: 1.5 },
    { id: "buy", kw: ["buy", "purchase", "book", "booking", "kharidna", "kharid", "lena hai", "order"], w: 1 },
    { id: "service", kw: ["service", "spares", "battery check", "brake", "brakes", "tyre", "tyres", "tire", "puncture", "lights", "maintenance", "after sales", "after-sales"], w: 1.2 },
    { id: "warranty", kw: ["warranty"], w: 2 },
    { id: "savings", kw: ["savings", "petrol|0.5", "per km", "running cost", "electricity", "bill", "monthly cost", "fuel"], w: 1.1 },
    { id: "whyev", kw: ["why ev", "why electric", "why switch", "why|0.5", "benefits", "advantages", "fayda", "faayda", "pros", "cons", "worth it", "environment", "pollution", "co2"], w: 1.2 },
    { id: "reviews", kw: ["reviews", "google", "feedback", "customers say"], w: 1.2 },
    { id: "color", kw: ["color"], w: 1.5 },
    { id: "highspeed", kw: ["high speed", "high-speed", "highway", "fast scooter", "60 kmph", "faster"], w: 1.6 },
    { id: "compare", kw: ["compare", "comparison", "difference", "best|0.5", "better|0.5", "vs", "recommend", "suggest", "which one"], w: 1.1 }
  ];

  /* ---------- Model detection (aliases, Hinglish spellings, typos) ---------- */
  function byId(id) { return M.filter(function (m) { return m.id === id; })[0]; }
  var ALIAS = [ // longest phrases first; tokens are matched after norm()
    [["2w", "loader"], "loader-2w"], [["2", "wheeler", "loader"], "loader-2w"], [["two", "wheeler", "loader"], "loader-2w"], [["2-wheeler", "loader"], "loader-2w"],
    [["3w", "loader"], "loader-3w"], [["3", "wheeler", "loader"], "loader-3w"], [["three", "wheeler", "loader"], "loader-3w"], [["3-wheeler", "loader"], "loader-3w"],
    [["3w", "activa"], "activa-3w"], [["3", "wheeler", "activa"], "activa-3w"], [["activa"], "activa-3w"],
    [["e", "4"], "e4"], [["e4"], "e4"], [["e-4"], "e4"], [["earg"], "earg"], [["alpha"], "alpha"], [["alfa"], "alpha"], [["storm"], "storm"], [["strom"], "storm"], [["plus"], "plus"]
  ];
  var FUZZY = { earg: "earg", alpha: "alpha", storm: "storm", activa: "activa-3w" };
  function scanModels(text) {
    var toks = norm(text).replace(/\./g, "").split(" "), found = [], used = {};
    function add(id) { var m = byId(id); if (m && found.indexOf(m) < 0) found.push(m); }
    ALIAS.forEach(function (a) {
      var k = a[0];
      for (var i = 0; i + k.length <= toks.length; i++) {
        var ok = true; for (var j = 0; j < k.length; j++) if (used[i + j] || toks[i + j] !== k[j]) { ok = false; break; }
        if (ok) { for (var u = 0; u < k.length; u++) used[i + u] = 1; add(a[1]); }
      }
    });
    toks.forEach(function (t, i) {
      if (used[i] || t.length < 4) return;
      Object.keys(FUZZY).forEach(function (k) { if (!used[i] && lev(t, k) <= 1) { used[i] = 1; add(FUZZY[k]); } });
    });
    // a bare "loader" (no 2w/3w) means both loaders
    toks.forEach(function (t, i) { if (!used[i] && /^loaders?$/.test(t)) { used[i] = 1; add("loader-2w"); add("loader-3w"); } });
    // "plus" used as a word ("price plus tax") is rare on this site; accept it
    return { models: found, rest: toks.filter(function (t, i) { return !used[i]; }).join(" ") };
  }
  function findModels(text) { return scanModels(text).models; }

  function classify(raw) {
    var models = findModels(raw);
    var text = norm(raw);
    if (models.length) text = norm(scanModels(raw).rest);
    var toks = text.split(" ").filter(Boolean).map(function (t) { return SYN[t] || t; });
    var joined = " " + toks.join(" ") + " ", rawJoined = " " + text + " ";
    var scores = {};
    INTENTS.forEach(function (it) {
      var sc = 0;
      it.kw.forEach(function (kw0) {
        var parts = kw0.split("|"), kw = parts[0], kwW = parts[1] ? parseFloat(parts[1]) : 1;
        if (kw.indexOf(" ") > -1 || /[-/]/.test(kw)) { if (joined.indexOf(" " + kw + " ") > -1 || rawJoined.indexOf(" " + kw + " ") > -1 || rawJoined.indexOf(kw) > -1 && kw.length > 6) sc += 1.5 * kwW; return; }
        var best = 0; toks.forEach(function (t) { var v = tokMatch(t, kw); if (v > best) best = v; });
        sc += best * kwW;
      });
      if (sc > 0) scores[it.id] = sc * it.w;
    });
    // Hinglish "kitna/kitni/kitne": price unless it is about range, speed or charge time
    if (/\bkit(na|ni|ne)\b/.test(text) && !scores.range && !scores.speed && !scores.charge && !scores.emi) scores.price = (scores.price || 0) + 1.2;
    if (/\bkit(na|ni|ne)\b/.test(text) && /\b(chal|km|door|dur)/.test(text)) scores.range = (scores.range || 0) + 1.5;
    if (/\bkitne ghante\b|\bhow long\b.*\bcharg|\bcharg\w*\b.*\b(time|hours|long)\b/.test(text)) scores.charge = (scores.charge || 0) + 1.5;
    if (/\bhow much\b/.test(text) && /\b(range|km|distance|far)\b/.test(text)) { scores.range = (scores.range || 0) + 2; scores.price = Math.max(0, (scores.price || 0) - 2); }
    if (/\bhow much\b/.test(text) && /\b(save|saving|savings|bachat)\b/.test(text)) { scores.savings = (scores.savings || 0) + 2; scores.price = Math.max(0, (scores.price || 0) - 2); }
    if (/\bwhy\b/.test(text) && /\b(electric|ev|evs|switch|scooter|scooters)\b/.test(text)) scores.whyev = (scores.whyev || 0) + 2.5;
    if (priceAsk(scores, norm(raw))) { var mx = 0; Object.keys(scores).forEach(function (k) { mx = Math.max(mx, scores[k]); }); scores.price = mx + 0.5; }
    var best = null, bs = 0;
    Object.keys(scores).forEach(function (k) { if (scores[k] > bs) { bs = scores[k]; best = k; } });
    return { intent: bs >= 0.75 ? best : null, scores: scores, models: models, text: text };
  }

  /* ---------- Answers (all text from data.js or the site's pages) ---------- */
  function btn(href, label, cls, ext) { return '<a class="nbc-btn ' + (cls || "") + '" href="' + esc(href) + '"' + (ext ? ' target="_blank" rel="noopener noreferrer"' : "") + ">" + label + "</a>"; }
  var B = {
    wa: function (t) { return btn(t ? waText(t) : WA, "WhatsApp us", "wa", true); },
    call: function () { return btn(TEL, "Call " + esc(S.phone), "call"); },
    dir: function () { return btn(DIR, "Get directions", "", true); },
    tr: function (id) { return btn("test-ride.html" + (id ? "?model=" + encodeURIComponent(id) : ""), "Book a test ride", "go"); },
    page: function (href, label) { return btn(href, label, ""); }
  };
  function acts() { return '<div class="nbc-acts">' + Array.prototype.slice.call(arguments).join("") + "</div>"; }
  var RANGE_NOTE = P.rangeNote || "Ranges shown are practical figures for Mumbai and other metros. In non-metro cities all models can give up to 15 km more. Actual range also depends on riding style and load.";
  var PRICE_NOTE = P.note || "Prices as per showroom list, Dec 2026; confirm on WhatsApp.";
  var LI_FEAT = "Fire-proof smart lithium phosphate (LFP) battery, IP64 rating, battery warranty 3+3 = 6 years";
  function liList(m) { return (m.lithium || []).map(function (v) { return "<li>" + esc(v.battery) + ", " + esc(v.peakW) + " W, " + esc(v.rangeKm) + " km: <b>" + inr(v.price) + "</b></li>"; }).join(""); }
  function laList(m) { return (m.leadAcid || []).length ? m.leadAcid.map(function (v) { return "<li>" + esc(v.rangeKm) + " km: <b>" + inr(v.price) + "</b></li>"; }).join("") : "<li>Lead-acid price not listed for this model. Please ask us.</li>"; }
  function from(m, chem) { var ps = ((chem === "lead" ? m.leadAcid : m.lithium) || []).map(function (v) { return v.price; }).filter(Boolean); return ps.length ? Math.min.apply(null, ps) : null; }
  function topRange(m) { var l = m.lithium || []; return (l[l.length - 1] || {}).rangeKm || ""; }
  function hi(r) { var p = String(r).replace("+", "").split("-"); return +p[p.length - 1] || 0; }
  function modelCard(m) {
    return "<b>" + esc(m.name) + "</b> · " + esc(m.tagline) + " (" + esc(m.kindLabel) + ")<br>Lead-acid (1 year warranty):<ul>" + laList(m) + "</ul>Smart lithium phosphate (LFP) battery, fire-proof, IP64, 3+3 = 6 year warranty:<ul>" + liList(m) + "</ul><small>" + esc(PRICE_NOTE) + "</small>";
  }
  /* v6: a "from" price always comes with the range of that same (base) battery */
  function fromTxt(m) { var b = (m.lithium || [])[0] || {}, l = (m.leadAcid || [])[0]; return (l ? "lead-acid from " + inr(l.price) + " (" + esc(l.rangeKm) + " km), " : "") + "lithium phosphate from " + inr(b.price) + " (" + esc(b.rangeKm) + " km)"; }
  function priceMsg(ms) { return "Hi Nirbhay EV, please confirm today's price for the " + (ms.length ? ms.map(function (m) { return m.name; }).join(", ") : "models") + "."; }
  function fallback() { return { html: esc(FALLBACK), acts: acts(B.wa(), B.call()), fb: true }; }
  function wantsLead(t) { return /\blead\b|lead-acid|leadacid|sasta|cheap/.test(t); }
  function wantsLi(t) { return /\blithium\b|li-ion|lfp|phosphate/.test(t); }
  // "lead-acid price(s)", "earg lead acid price": a price question about a battery type, not a battery question
  function priceAsk(sc, t) { return !!sc.price && (wantsLead(t) || wantsLi(t)) && !/\b(types?|vs|versus|compare|comparison|better|best|difference|warranty|fire|ip64|life|cycles?|chemistry)\b/.test(t); }

  function answer(raw) {
    var c = classify(raw), ms = c.models, it = c.intent, sc = c.scores, t = norm(raw);
    // Never give top speed or licence/registration info: exact fallback
    if (sc.speed || sc.highspeed || sc.license || /top speed|km\/h|kmph|licen[cs]e|\brc\b|registration|rto/.test(t)) return fallback();
    // Topics the site has no data on (delivery, exchange/trade-in, resale): exact fallback, never a guess
    if (/\bdeliver(y|ies|ed)?\b|home delivery|\bexchange\b|trade[ -]?in|\bresale\b|second[ -]?hand|\bpurana\b/.test(t)) return fallback();
    if (ms.length) {
      var attr = null;
      ["price", "range", "battery", "charge", "color", "testride", "compare", "warranty", "fire", "chem"].forEach(function (k) { if (sc[k] && (!attr || sc[k] > sc[attr])) attr = k; });
      if (!attr && (wantsLead(t) || wantsLi(t))) attr = "price";
      if (priceAsk(sc, t)) attr = "price";
      if (ms.length > 1 || attr === "compare") {
        return { html: "Side by side (lithium):<ul>" + ms.map(function (m) { return "<li><b>" + esc(m.name) + "</b>: " + (m.lithium || []).map(function (v) { return v.rangeKm; }).join(" / ") + " km, " + esc((m.lithium[0] || {}).peakW) + " W, from " + inr(from(m, "li")) + (m.leadAcid.length ? " (lead-acid from " + inr(from(m, "lead")) + ")" : "") + "</li>"; }).join("") + "</ul><small>" + esc(PRICE_NOTE) + "</small>",
          acts: acts(B.page("scooters.html#specs", "Full spec sheet"), B.wa(priceMsg(ms))) };
      }
      var m = ms[0];
      if (attr === "price") {
        if (wantsLead(t) && !wantsLi(t)) return { html: "<b>" + esc(m.name) + "</b> with lead-acid battery (1 year warranty):<ul>" + laList(m) + "</ul><small>" + esc(PRICE_NOTE) + "</small>", acts: acts(B.wa(priceMsg([m])), B.page("scooters.html#prices", "Price list")) };
        if (wantsLi(t) && !wantsLead(t)) return { html: "<b>" + esc(m.name) + "</b> with smart lithium phosphate (LFP) battery, fire-proof, IP64, 3+3 = 6 year warranty:<ul>" + liList(m) + "</ul><small>" + esc(PRICE_NOTE) + "</small>", acts: acts(B.wa(priceMsg([m])), B.page("scooters.html#prices", "Price list")) };
        return { html: modelCard(m), acts: acts(B.wa(priceMsg([m])), B.tr(m.id)) };
      }
      if (attr === "range") return { html: "<b>" + esc(m.name) + "</b> practical range (lithium):<ul>" + (m.lithium || []).map(function (v) { return "<li>" + esc(v.battery) + ": " + esc(v.rangeKm) + " km</li>"; }).join("") + "</ul>" + (m.leadAcid.length ? "Lead-acid: " + m.leadAcid.map(function (v) { return v.rangeKm + " km"; }).join(" / ") + ".<br>" : "") + "<small>" + esc(RANGE_NOTE) + "</small>", acts: acts(B.tr(m.id), B.wa(priceMsg([m]))) };
      if (attr === "battery" || attr === "warranty" || attr === "fire" || attr === "chem") return { html: "<b>" + esc(m.name) + "</b> battery options:<ul><li>Smart lithium phosphate: " + (m.lithium || []).map(function (v) { return v.battery; }).join(", ") + ". " + LI_FEAT + ".</li><li>Lead-acid: " + (m.leadAcid.length ? "1 year warranty." : "not listed for this model.") + "</li></ul>", acts: acts(B.page("why-ev.html#battery", "Battery types compared"), B.wa(priceMsg([m]))) };
      if (attr === "charge") return { html: "Charging time depends on the battery type and size. Lithium typically charges faster than lead-acid. For the exact time on the " + esc(m.name) + ", please ask us.", acts: acts(B.wa("Hi Nirbhay EV, how long does the " + m.name + " take to charge?"), B.page("service.html#care", "Charging guide")) };
      if (attr === "color") return fallback();
      if (attr === "testride") return { html: "Yes, you can test ride the " + esc(m.name) + ". Pick a slot between " + OPEN + " and " + CLOSE + " and we'll confirm on WhatsApp.", acts: acts(B.tr(m.id)) };
      return { html: modelCard(m), acts: acts(B.tr(m.id), B.wa(priceMsg([m]))) };
    }
    if (priceAsk(sc, t)) it = "price";
    switch (it) {
      case "greet": return { html: "Namaste! I'm the Nirbhay EV assistant. Ask me about our models, prices (lithium or lead-acid), range, battery types, test rides, timings or how to reach us." };
      case "thanks": return { html: "You're welcome! Anything else about our models or the showroom?" };
      case "bye": return { html: "Thanks for stopping by. Ride Fearless, Ride Electric! We're open daily " + OPEN + " to " + CLOSE + "." };
      case "bot": return { html: "I'm Nirbhay EV's website assistant. I work offline and only answer from what's on this website. For anything else, our team is on WhatsApp.", acts: acts(B.wa(), B.call()) };
      case "address": return { html: "<b>" + esc(S.name) + "</b><br>" + esc(S.address) + "<br>Landmarks: " + esc((S.landmarks || []).join(", ")) + ".", acts: acts(B.dir(), B.page("visit.html", "Visit page")) };
      case "directions": return { html: "We're on Achole Road, Nalasopara East, about 1 km from Nalasopara station. Tell your auto driver \"Gaganvihar Complex, Achole Road\". Stuck? Call us and we'll guide you.", acts: acts(B.dir(), btn(MAPS, "Open in Google Maps", "", true), B.call()) };
      case "landmarks": return { html: "Landmarks near us: <b>" + esc((S.landmarks || []).join(", ")) + "</b>.", acts: acts(B.dir()) };
      case "hours": {
        var o = isOpen(), st = o === null ? "" : (o ? " We're <b>open right now</b>." : " We're <b>closed right now</b>; we open at " + OPEN + ".");
        return { html: "We're open <b>every day, " + OPEN + " to " + CLOSE + "</b> (IST)." + st, acts: acts(B.dir(), B.call()) };
      }
      case "phone": {
        if (/\b(email|e-mail|mail|gmail)\b/.test(t)) return { html: "Email us at <b>" + esc(S.email) + "</b>. For a quicker reply, WhatsApp or call " + esc(S.phone) + ".", acts: acts(btn("mailto:" + S.email, "Email us", ""), B.wa(), B.call()) };
        return { html: "Call or WhatsApp <b>" + esc(S.phone) + "</b>, or email <b>" + esc(S.email) + "</b>. We're available " + OPEN + " to " + CLOSE + " daily.", acts: acts(B.wa(), B.call()) };
      }
      case "models": return { html: "We have <b>" + M.length + " models</b>:<ul>" + M.map(function (m) { return "<li><b>" + esc(m.name) + "</b> (" + esc(m.kindLabel) + "): " + esc(m.tagline) + ", " + fromTxt(m) + "</li>"; }).join("") + "</ul>Message us to check what's on the floor today.", acts: acts(B.page("scooters.html", "See all models"), B.wa("Hi Nirbhay EV, which models do you have in the showroom today?")) };
      case "range": return { html: "Best practical range with the biggest lithium battery:<ul>" + M.slice().sort(function (a, b) { return hi(topRange(b)) - hi(topRange(a)); }).map(function (m) { return "<li>" + esc(m.name) + ": up to " + esc(topRange(m)) + " km</li>"; }).join("") + "</ul><small>" + esc(RANGE_NOTE) + "</small>", acts: acts(B.page("scooters.html#prices", "Range by battery"), B.tr()) };
      case "chem": return { html: "Battery types, in general (typical figures):<ul><li><b>LFP (lithium phosphate)</b>: the type in our smart battery. Safest with heat, longest life, about 2,000-4,000+ charges</li><li><b>Lithium-ion</b>: light, about 500-1,500 cycles depending on cell type</li><li><b>Lead-acid</b>: cheapest upfront, heaviest, about 300-500 cycles</li><li><b>NMC</b>: lightest for the energy, about 1,000-2,000 cycles, needs a good BMS</li></ul>Our smart battery is <b>LFP (lithium phosphate)</b>: " + LI_FEAT + ". Lead-acid: cheapest, 1 year warranty.", acts: acts(B.page("why-ev.html#battery", "Full comparison")) };
      case "battery": return { html: "Two battery choices on our models:<ul><li><b>Smart lithium phosphate</b>: " + LI_FEAT + ". 51V or 64V, 24Ah to 60Ah depending on model.</li><li><b>Lead-acid</b>: lower price, 1 year warranty (not listed for the 3W Activa).</li></ul>", acts: acts(B.page("why-ev.html#battery", "Battery types compared"), B.page("scooters.html#prices", "Price list")) };
      case "fire": return { html: "Our lithium variants use a <b>fire-proof smart battery</b> with an <b>IP64 rating</b>, and carry a battery warranty of 3+3 = 6 years.", acts: acts(B.page("why-ev.html#battery", "Battery guide")) };
      case "warranty": return { html: "Battery warranty: <b>smart lithium phosphate 3+3 = 6 years</b>; <b>lead-acid 1 year</b>. Keep your invoice for any claim.", acts: acts(B.wa("Hi Nirbhay EV, I have a question about warranty."), B.call()) };
      case "charge": return { html: "Most riders charge at home overnight. Charging time depends on the battery type and size; lithium typically charges faster than lead-acid. Ask us for the exact time on your model.", acts: acts(B.page("service.html#care", "Charging and battery care"), B.wa()) };
      case "price": {
        if (wantsLead(t) && !wantsLi(t)) return { html: "Lead-acid prices (1 year warranty), by range:<ul>" + M.map(function (m) { return "<li><b>" + esc(m.name) + "</b>: " + (m.leadAcid.length ? m.leadAcid.map(function (v) { return esc(v.rangeKm) + " km " + inr(v.price); }).join(" · ") : "lead-acid not listed, please ask us") + "</li>"; }).join("") + "</ul><small>" + esc(PRICE_NOTE) + "</small>", acts: acts(B.page("scooters.html#prices", "Full price list"), B.wa(priceMsg([]))) };
        if (wantsLi(t) && !wantsLead(t)) return { html: "Smart lithium phosphate prices (" + LI_FEAT + "), by battery:<ul>" + M.map(function (m) { return "<li><b>" + esc(m.name) + "</b>: " + (m.lithium || []).map(function (v) { return esc(v.battery) + " (" + esc(v.rangeKm) + " km) " + inr(v.price); }).join(" · ") + "</li>"; }).join("") + "</ul><small>" + esc(PRICE_NOTE) + "</small>", acts: acts(B.page("scooters.html#prices", "Full price list"), B.wa(priceMsg([]))) };
        return { html: "Starting prices (base battery, with its range):<ul>" + M.map(function (m) { return "<li><b>" + esc(m.name) + "</b>: " + fromTxt(m) + "</li>"; }).join("") + "</ul><small>" + esc(PRICE_NOTE) + "</small>", acts: acts(B.page("scooters.html#prices", "Full price list"), B.wa(priceMsg([]))) };
      }
      case "emi": return { html: "We don't offer finance or EMI at the moment. All our prices are on the website; WhatsApp us to confirm today's price.", acts: acts(B.page("scooters.html#prices", "Price list"), B.wa(priceMsg([]))) };
      case "testride": return { html: "Yes! Book a test ride in 3 steps: pick a model, pick a time (" + OPEN + " to " + CLOSE + ", any day), add your details, and we'll confirm on WhatsApp.", acts: acts(B.tr()) };
      case "buy": return { html: "Great choice! Take a test ride first, then we'll confirm today's price on WhatsApp.", acts: acts(B.tr(), B.wa(priceMsg([]))) };
      case "service": return { html: "At our showroom we help with:<ul><li>Battery health checks</li><li>Charger and socket checks</li><li>Brakes and tyres</li><li>Lights and electricals</li><li>Spare parts for your model</li><li>Charging advice</li></ul>Message us first with your model and the problem.", acts: acts(B.wa("Hi Nirbhay EV, I need help with my scooter."), B.page("service.html", "Service page")) };
      case "rental": return { html: "Our <b>operator model (rent)</b> is <b>coming soon</b>. Details aren't final yet. Tap below and we'll WhatsApp you when it starts.", acts: acts(B.wa("Hi Nirbhay EV, please notify me when the operator / rent model starts.")) };
      case "loader": return { html: "For loads we have:<ul>" + M.filter(function (m) { return m.kind !== "scooter"; }).map(function (m) { return "<li><b>" + esc(m.name) + "</b> (" + esc(m.tagline) + "): " + (m.lithium || []).map(function (v) { return v.rangeKm; }).join(" / ") + " km, lithium from " + inr(from(m, "li")) + "</li>"; }).join("") + "</ul>", acts: acts(B.page("scooters.html#lineup", "See them"), B.tr()) };
      case "savings": {
        var d = (D.calculator && D.calculator.defaults) || {}, pk = d.petrolPricePerLitre / d.petrolScooterMileageKmpl, ek = d.evUnitsPerFullCharge / d.evRangeKm * d.electricityRatePerUnit;
        var mo = Math.round((pk - ek) * 25 * 30);
        return { html: "With our default estimates (petrol ₹" + d.petrolPricePerLitre + "/L at " + d.petrolScooterMileageKmpl + " km/L, electricity ₹" + d.electricityRatePerUnit + "/unit), petrol costs about <b>₹" + pk.toFixed(2) + "/km</b> and electric about <b>₹" + ek.toFixed(2) + "/km</b>. At 25 km a day that's roughly <b>₹" + mo.toLocaleString("en-IN") + " a month</b> saved. Estimates only.", acts: acts(B.page("savings.html", "Use your own numbers")) };
      }
      case "whyev": return { html: "Why riders switch:<ul><li>Much lower running cost than petrol</li><li>Charge at home overnight</li><li>Fire-proof smart lithium phosphate battery with a 3+3 = 6 year warranty</li><li>Quiet, no engine oil changes</li></ul>", acts: acts(B.page("why-ev.html", "Read Why EV"), B.page("savings.html", "Savings calculator")) };
      case "reviews": return { html: "We're rated <b>" + esc(Number(S.googleRating).toFixed(1)) + " on Google</b> from " + esc(S.googleReviewCount) + " reviews: " + (S.reviews || []).map(function (r) { return "\"" + esc(r.text) + "\""; }).join(" and ") + ".", acts: acts(btn(MAPS, "See us on Google", "", true)) };
      case "compare": return { html: "Quick guide (lithium, practical Mumbai range):<ul>" + M.map(function (m) { return "<li><b>" + esc(m.name) + "</b>: " + (m.lithium || []).map(function (v) { return v.rangeKm; }).join(" / ") + " km, from " + inr(from(m, "li")) + "</li>"; }).join("") + "</ul>Tell us your daily distance and we'll suggest one.", acts: acts(B.page("scooters.html#lineup", "Compare models"), B.wa("Hi Nirbhay EV, I ride about __ km a day. Which model suits me?")) };
    }
    return fallback();
  }
  window.NirbhayBot = { answer: answer, classify: classify, FALLBACK: FALLBACK };

  /* ---------- UI ---------- */
  var CHIPS = ["Show models", "Prices", "Lead-acid prices", "Battery types", "Warranty", "Book test ride", "Timings", "Address"];
  /* Waving hand, inline SVG (outline after Lucide "hand", ISC licence) so it renders the same on every device, unlike the emoji. */
  var WAVE = '<svg class="nbc-wave" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="M18 11V6a2 2 0 0 0-4 0"/><path d="M14 10V4a2 2 0 0 0-4 0v2"/><path d="M10 10.5V6a2 2 0 0 0-4 0v8"/><path d="M18 8a2 2 0 1 1 4 0v6a8 8 0 0 1-8 8h-2c-2.8 0-4.5-.86-6-2.34l-3.6-3.6a2 2 0 0 1 2.83-2.82L7 15"/><path class="nbc-wave-l" d="M2.5 6.5a5 5 0 0 1 2-3M1 4a7 7 0 0 1 2-2.5"/></svg>';
  var BOLT = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z"/></svg>';
  function build() {
    var wrap = document.createElement("div"); wrap.className = "nbc"; wrap.innerHTML =
      '<button class="nbc-launch" type="button" aria-expanded="false" aria-controls="nbc-panel" aria-label="Open chat with Nirbhay EV assistant">' +
        '<span class="nbc-ico-chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 01-11.6 7.1L3 21l1.9-6.4A8 8 0 1121 12z"/><path d="M8 11h.01M12 11h.01M16 11h.01"/></svg></span>' +
        '<span class="nbc-ico-x"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></span>' +
        '<span class="nbc-label">Ask Nirbhay</span>' +
        '<span class="nbc-badge" aria-hidden="true">1</span></button>' +
      '<div class="nbc-greet" role="status" hidden><button type="button" class="nbc-greet-x" aria-label="Dismiss message"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
        '<button type="button" class="nbc-greet-msg"><span class="nbc-greet-av"><img src="assets/logos/logo-mark.svg" alt="" width="28" height="28"></span><span><b>Hi! ' + WAVE + '</b> Ask me about prices, range or test rides.</span></button></div>' +
      '<section class="nbc-panel" id="nbc-panel" role="dialog" aria-modal="false" aria-label="Nirbhay EV assistant" hidden>' +
        '<header class="nbc-head"><span class="nbc-av"><img src="assets/logos/logo-mark.svg" alt="" width="30" height="30"></span><span class="nbc-ttl"><b>Nirbhay EV assistant</b><small><i></i>Offline · answers from this website</small></span>' +
        '<button class="nbc-close" type="button" aria-label="Close chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>' +
        '<div class="nbc-log" role="log" aria-live="polite" aria-relevant="additions"></div>' +
        '<div class="nbc-chips" role="group" aria-label="Quick questions"></div>' +
        '<form class="nbc-form" autocomplete="off"><label class="sr-only" for="nbc-in">Type your question</label><input id="nbc-in" type="text" maxlength="200" placeholder="Ask about prices, range, test rides…" enterkeyhint="send">' +
        '<button type="submit" aria-label="Send"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></form>' +
      "</section>";
    document.body.appendChild(wrap);
    return wrap;
  }

  function boot() {
    var wrap = build();
    var launch = wrap.querySelector(".nbc-launch"), panel = wrap.querySelector(".nbc-panel"), log = wrap.querySelector(".nbc-log");
    var chips = wrap.querySelector(".nbc-chips"), form = wrap.querySelector(".nbc-form"), input = wrap.querySelector("#nbc-in");
    var store = { open: false, msgs: [] };
    try { store = JSON.parse(sessionStorage.getItem(KEY)) || store; } catch (e) {}
    function save() { try { sessionStorage.setItem(KEY, JSON.stringify({ open: store.open, msgs: store.msgs.slice(-30) })); } catch (e) {} }
    chips.innerHTML = CHIPS.map(function (c) { return '<button type="button">' + esc(c) + "</button>"; }).join("");

    function add(who, html, actsHtml, instant) {
      var row = document.createElement("div"); row.className = "nbc-msg " + who + (instant || reduce ? "" : " nbc-in");
      row.innerHTML = '<div class="nbc-bub">' + html + "</div>" + (actsHtml || "");
      log.appendChild(row); log.scrollTop = log.scrollHeight;
      return row;
    }
    function botSay(a, instant) {
      if (instant) { add("bot", a.html, a.acts, true); return; }
      var typing = add("bot nbc-typing", '<span class="nbc-dots" aria-label="Assistant is typing"><i></i><i></i><i></i></span>');
      var delay = reduce ? 0 : Math.min(1100, 380 + a.html.length * 2.2);
      setTimeout(function () { typing.remove(); add("bot", a.html, a.acts); store.msgs.push({ w: "bot", h: a.html, a: a.acts || "" }); save(); }, delay);
    }
    function ask(q) {
      q = String(q || "").trim(); if (!q) return;
      add("me", esc(q)); store.msgs.push({ w: "me", h: esc(q) }); save();
      botSay(answer(q));
    }
    function greet() {
      var a = { html: "Namaste! " + WAVE + " I'm the Nirbhay EV assistant. Ask me about our " + M.length + " models, prices (lithium or lead-acid), range, battery types, test rides, timings or directions." };
      botSay(a, true); store.msgs.push({ w: "bot", h: a.html, a: "" }); save();
    }
    /* greeting bubble: once per session, a few seconds after load, never while the chat is open */
    var greetEl = wrap.querySelector(".nbc-greet"), gt = null, gHide = null;
    function greetDone() { try { sessionStorage.setItem(GKEY, "1"); } catch (e) {} }
    function greetSeen() { try { return sessionStorage.getItem(GKEY) === "1"; } catch (e) { return false; } }
    function hideGreet(mark) {
      clearTimeout(gt); clearTimeout(gHide);
      if (mark) greetDone();
      if (greetEl.hidden) return;
      greetEl.classList.remove("show");
      setTimeout(function () { greetEl.hidden = true; }, reduce ? 0 : 300);
    }
    /* Desktop: the bubble sits just above the launcher, which is over the hero's model card on the home page.
       So on wide screens it waits until the first screen (the hero) has scrolled away, and stays up for 8 s instead of 12 s. */
    var wide = window.matchMedia && window.matchMedia("(min-width: 769px)").matches;
    var hero = document.querySelector(".v4-hero, .ph");
    function heroClear() { if (!wide || !hero) return true; return hero.getBoundingClientRect().bottom < window.innerHeight - 140; }
    function showGreet() {
      if (greetSeen() || panel.classList.contains("show") || !greetEl.hidden) return;
      if (!heroClear()) { window.addEventListener("scroll", waitHero, { passive: true }); return; }
      greetEl.hidden = false; requestAnimationFrame(function () { greetEl.classList.add("show"); });
      gHide = setTimeout(function () { hideGreet(true); }, wide ? 8000 : 12000);
    }
    function waitHero() { if (heroClear()) { window.removeEventListener("scroll", waitHero); clearTimeout(gt); gt = setTimeout(showGreet, 600); } }
    if (!greetSeen() && !store.open && !store.msgs.length) gt = setTimeout(showGreet, 3500);
    greetEl.querySelector(".nbc-greet-x").addEventListener("click", function () { hideGreet(true); });
    greetEl.querySelector(".nbc-greet-msg").addEventListener("click", function () { hideGreet(true); wrap.classList.add("nbc-seen"); open(); });
    function open(focus) {
      hideGreet(true);
      panel.hidden = false; wrap.classList.add("nbc-open"); launch.setAttribute("aria-expanded", "true"); launch.setAttribute("aria-label", "Close chat");
      requestAnimationFrame(function () { panel.classList.add("show"); });
      if (!log.children.length) { if (store.msgs.length) store.msgs.forEach(function (m) { add(m.w, m.h, m.a, true); }); else greet(); }
      store.open = true; save();
      log.scrollTop = log.scrollHeight;
      if (focus !== false && window.matchMedia("(hover: hover)").matches) setTimeout(function () { input.focus(); }, 250);
    }
    function close() {
      panel.classList.remove("show"); wrap.classList.remove("nbc-open"); launch.setAttribute("aria-expanded", "false"); launch.setAttribute("aria-label", "Open chat with Nirbhay EV assistant");
      setTimeout(function () { if (!panel.classList.contains("show")) panel.hidden = true; }, reduce ? 0 : 320);
      store.open = false; save();
    }
    launch.addEventListener("click", function () { wrap.classList.add("nbc-seen"); if (panel.classList.contains("show")) close(); else open(); });
    wrap.querySelector(".nbc-close").addEventListener("click", function () { close(); launch.focus(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && panel.classList.contains("show")) { close(); launch.focus(); } });
    chips.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) ask(b.textContent); });
    form.addEventListener("submit", function (e) { e.preventDefault(); var v = input.value; input.value = ""; ask(v); });
    if (store.msgs.length) wrap.classList.add("nbc-seen");
    if (store.open) open(false);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
