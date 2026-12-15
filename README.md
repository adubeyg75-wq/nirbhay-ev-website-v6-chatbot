# Nirbhay EV - Website (v6)

Static website for **Nirbhay EV**, an electric scooter showroom on Achole Road, Nalasopara East, Vasai-Virar.
No build step, no frameworks, no npm install, no external JavaScript libraries. Plain HTML, CSS and vanilla JavaScript.

## Run locally
Double-click any `.html` file (works straight from the folder), or double-click `start.bat`,
which runs a small local server on port 8080:

```bash
python -m http.server 8080      # then open http://localhost:8080
```

## Pages
| Page | What it holds |
|---|---|
| `index.html` | Hero with an 8-model switcher, the owner's lineup with lithium and lead-acid prices, "Lithium or lead-acid: your call", Operator (rent) coming soon, savings calculator, 3-step test-ride, service, reviews, map, FAQ, marquee |
| `scooters.html` | Lineup with filters + compare up to 3, range chart, sticky model spotlight, full spec sheet, **full price list with Lithium / Lead-acid tabs** (`#prices`), Operator rent (`#rent`), buying steps, FAQ |
| `why-ev.html` | Petrol vs EV split, scroll-scrubbed 1,000 km cost odometer, 500/1,000/2,000 km chart, "what changes" cards, CO2 ring, **battery comparison: LFP / Lithium-ion / Lead-acid / NMC** (`#battery`), myths, personas, honest limits |
| `savings.html` | Live slider calculator, KPIs that pulse on change, litres of petrol avoided, 5-year line chart, hidden petrol costs, assumptions |
| `service.html` | What we help with, scroll-drawn 5-step visit timeline, charge curve, battery do/don't, care calendar, warning signs, FAQ |
| `visit.html` | Live IST clock + open/closed countdown, map, route steps, animated "getting here" route diagram, visit tips, Google reviews |
| `test-ride.html` | 3-step booking with progress bar and success state (opens a prefilled WhatsApp message), ride timeline, animated checklist |

Every page also has a **mobile action dock** (Call / WhatsApp / Test ride) on phones, and the
**Ask Nirbhay** chatbot in the chatbot build.

## Where to edit
- **Showroom details, models, prices, reviews:** `js/data.js` (the site reads this, so it works from `file://`). `data/site.json` and `data/models.json` mirror it: keep them in sync (or run `build/mkdata.py`).
- **Phone / WhatsApp:** search for `917767888898` and `77678 88898`.
- **Chatbot answers:** `js/chatbot.js` (offline keyword bot, no API).
- **Colours and fonts:** `css/variables.css`.
- **v3 animations and infographics:** `css/motion.css` + `js/motion.js`.
- **v4 layer (hero switcher, scroll story, rail, spotlight, spec sheet, odometer, timelines, dock):** `css/v4.css` + `js/v4.js`.
- **v6 layer (side-by-side price list, spotlight battery table, plain-words battery comparison, lead-acid-first toggles):** `css/v6.css` + `js/site.js` / `js/v4.js`.
- **v5 layer (price list, battery comparison, rent card, animated hero scene, card tints, form fixes):** `css/v5.css` + `js/scooters.js` / `js/tour.js`.

## Scripts
| File | Job |
|---|---|
| `js/data.js` | Showroom + lineup + both price lists |
| `js/motion.js` | Page curtain/transitions, scroll reveals, split headlines, counters, parallax, tilt, magnetic buttons, ripple, cursor glow, back-to-top ring |
| `js/v4.js` | Character-split hero title, model switcher, pinned story, drag rails, velocity marquee, spotlight, spec sheet, cost odometer, drawn timelines, stepper progress, savings extras, live open pills |
| `js/main.js` | Mobile nav, sticky header, scroll progress bar, toast, copy address |
| `js/site.js` | Model cards, filters, reviews, open-now badges |
| `js/scooters.js` | Compare tray + table, range finder, price list tabs, battery/price widgets |
| `js/savings.js` | Live savings model + charts |
| `js/visit.js` | Live clock, open/closed countdown |
| `js/tour.js` | Test-ride stepper (3 steps, IST slots, WhatsApp handoff) |
| `js/ev-calc.js` | Home quick calculator |
| `js/chatbot.js` | Ask Nirbhay offline chatbot + greeting pop-up |

## Motion and accessibility
- Animations use IntersectionObserver, CSS transitions and requestAnimationFrame only.
- `prefers-reduced-motion: reduce` turns off pinning, autoplay, marquees and reveals; everything shows statically.
- Fail-open: if JavaScript is off or fails, all content is visible (hidden start states only apply after JS runs).
- Google Fonts and the map embed are the only network requests; the site still works without them (system fonts, map links).

## v6 changelog (owner voice notes + screenshots, 15 Dec 2026)
- "Smart lithium" renamed to **smart lithium phosphate (LFP)** across all pages, tabs, toggles, data and the chatbot.
- Base-price / top-range mismatch fixed: the home hero now shows the base battery's range next to the "From" price (labelled with the Ah);
  model spotlight cards list every battery with its range, lead-acid price and lithium phosphate price; spec sheet lists every price beside its range;
  chatbot "from" prices carry their own range.
- Price list opens on **Side by side**: lead-acid on the left, lithium phosphate on the right, same battery option per row. Tabs: Side by side / Lead-acid / Lithium phosphate.
- Lineup cards: Lead-acid button first and selected by default (lithium phosphate for models without a lead-acid price).
- Battery comparison (Why EV): the bar ratings are replaced by a plain-words table (Best / Good / OK / Weak with a short phrase), LFP marked "Our smart battery"; pills animate in.
- Model spotlight: "speed" wording removed; picture/label now always match the card in view (nearest-to-centre on scroll instead of a thin observer band);
  scooter art no longer cropped (contain, smaller); cards no longer leave huge empty space on tall phone screens.
- Test-ride models show "LFP from".
- All existing animations kept (hero scene, wheels, switcher, spotlight, reveals, counters, marquee, chatbot pop-up).

## v5 changelog (short)
- The owner's own 8-model lineup replaces the old EVEY models: Plus, Earg, E4, Alpha, Storm, 2W Loader, 3W Loader, 3W Activa.
- Two price lists: smart lithium (fire-proof, IP64, 3+3 year warranty) and lead-acid (1 year warranty).
- Battery comparison section (LFP / Lithium-ion / Lead-acid / NMC) on Why EV.
- Operator (rent) model marked coming soon with a WhatsApp "Notify me".
- Top speed removed everywhere; licence/registration wording removed pending the owner's confirmation.
- Contact details updated: +91 77678 88898, nirbhayev2026@gmail.com, Shop No. 09, New Shrushti CHS, Gaganvihar Complex, Achole Road, Nalasopara East 401209.
- Test-ride fixes: visible time and details text, live validation, area field, after-hours handling, WhatsApp fallback.
- Ask Nirbhay chatbot with a labelled launcher and a greeting pop-up.
- See `docs/TODO-OWNER.md` before going live.
