# Allostat

A health system command centre that measures how much strain each system carried through the pandemic, why most never recovered, and how to win back capacity from people instead of procurement.

**The finding in one breath.** The pandemic left a queue. The queue wore out the workforce. The workforce, not the money and not the beds, decided which health systems recovered. So the cheapest, greenest capacity a board can buy is the staff it already has: **retain before you buy**.

- Live app: https://team351-allostat.vercel.app
- Written report (PDF, 16 pages): [report/Allostat_Report.pdf](report/Allostat_Report.pdf)
- Demo video: _add the link after upload_
- Team 351, 10Alytics Global Data Hackathon 2026, Track 1: Health (Healthcare Capacity, Supplies and Waste, SDG 12)

> **Synthetic data notice.** The dataset was simulated for the hackathon. Country names and reference attributes (WHO region, income group, OECD and EU membership, population) are real; every performance, workforce and spending figure is simulated and the health system regions are fictional. Every chart carries a synthetic data footer. Do not cite these figures as real world evidence.

| Front Door | Shock Ledger | Retain vs Buy |
| :-- | :-- | :-- |
| ![Front Door](docs/screenshots/front-door.png) | ![Shock Ledger](docs/screenshots/shock-ledger.png) | ![Retain vs Buy](docs/screenshots/retain-vs-buy.png) |

## What it answers

The brief asks how providers can increase patient capacity and keep essential supplies available while cutting waste, unnecessary procurement and environmental impact. Allostat answers four questions for a regional health authority board:

1. **Which systems are most under strain, and which recovered?** Shock Ledger and Load Index. Intensive care healed (72.3% occupancy before, 81.8% acute, 72.2% after). The emergency department hit its low of 64.6% in 2022 Q3, after the acute phase, and no region is back within one point of its 2019 score. Only 16.5% of regions are back within 5% of their 2019 elective wait.
2. **What kept systems from recovering?** The Loop. Inside each region burnout moved with waits (r = 0.68). The queue moved first: queue growth went with next year's burnout rise (r = 0.46, against 0.18 the other way). Recovery across countries tracked the rise in vacancies (r = 0.46) and burnout (r = 0.36), not spend (r = minus 0.20) or beds (r = 0.05).
3. **Who uses resources most efficiently?** Efficiency Frontier (Data Envelopment Analysis) and Hidden Waste. 8 of 32 systems sit on the frontier; the UK scores 0.30. Against the best quarter of their income peers, 20.7% of UK bed days are avoidable.
4. **What should the board do first?** Retain vs Buy. Refilling vacant posts and keeping nurses is associated with shorter waits and has no new material footprint. Added beds show no measurable wait benefit in this data and bring a yearly carbon, waste, energy and water footprint.

Every guiding question in the five analysis areas is answered with its number on the app's Method page and in the notebook.

## Repository structure

```
README.md                 this guide
LICENSE                   MIT for the code
validation_log.md         every check, as last run
requirements.txt          pinned Python packages
data/
  DATA_DICTIONARY.md      the organisers' dictionary
  raw/                    the five CSVs exactly as supplied
  processed/              panel_region_quarter, panel_region_year, country_year, baselines
notebooks/
  allostat_analysis.ipynb the whole analysis, top to bottom, with outputs
pipeline/
  config.py load.py       paths, constants, loading, joins and the four derived tables
  brief.py                M0 every guiding question
  ledger.py               M1 Shock Ledger (resilience triangle)
  loop.py                 M2 The Loop (within region links, lead and lag, fixed effects)
  load_index.py           M3 Allostatic Load Index
  frontier.py             M4 Efficiency Frontier (DEA with linprog)
  waste.py                M5 Hidden Waste ledger and footprint factors with sources
  early_warning.py        M6 Early Warning (gradient boosting, SHAP)
  archetypes.py           M7 Archetypes (KMeans)
  simulator.py            M8 Retain vs Buy coefficients
  validation.py           M9 checks, writes validation_log.md
  export.py               runs everything and writes web/public/data/*.json
  charts.py               report charts
report/
  Allostat_Report.pdf     the written analytical report
  build_report.py         builds the PDF from the JSON exports
  template.html report.css
  charts/                 PNG charts with the synthetic footer
  fonts/                  Zodiak, Schibsted Grotesk and Martian Mono for the charts and report
web/                      the Next.js app
  app/                    one folder per route
  components/             icons, charts, layout and UI parts
  lib/                    types, data loading, formatters, simulator and waste maths
  public/data/            JSON written by export.py
docs/screenshots/         images used in this README
```

## Architecture

One pipeline feeds every output. The Python pipeline reads the five raw tables, does all the maths once and writes ten small JSON files (about 410 KB in total). The web app is a static export: at build time each page reads only the JSON it needs and renders to HTML, and interactive parts (map, sliders, drawers) receive only their slice. There is no server, database or API key, so the app is fast, cheap to host and cannot break during a pitch. The two in browser calculations (simulator and occupancy assumption) live in `web/lib/` as small pure functions.

```
data/raw/*.csv  ->  pipeline (pandas, statsmodels, scipy, scikit-learn, shap)  ->  web/public/data/*.json  ->  Next.js static pages
                                                                              ->  report/charts/*.png
                                                                              ->  validation_log.md
```

## Interface

- **Everything moves with the data, and only with the data.** The front page replays the pandemic quarter by quarter across three linked charts; the Shock Ledger map replays the shock spreading and receding; 212 regions travel year by year on the vacancy and burnout chart; the Load Index races through 2018 to 2024 with rows swapping places; the frontier draws each system's benchmark links; the simulator and waste ledger tween as you drag. Drag any chart or track to scrub time. Built with Framer Motion, with every animation off when the reader asks for reduced motion.
- **How it works page:** every module from M0 to M9 explained with the idea, the real code, a live worked example you can change, and a short answer for judges. M7 Archetypes and the M6 model tests are shown here.
- **Guide:** a ten step tour opens on the first visit and from the Guide button in the top bar, starting at the step for the page you are on.
- **Type:** Zodiak (Indian Type Foundry, via Fontshare, free for commercial use) for headlines, Schibsted Grotesk for text, Martian Mono for figures.
- **Icons:** custom glyphs for everything specific to Allostat (pulse, ledger, loop, load, frontier, bed, footprint, the four recovery statuses), with Iconoir for generic interface icons, both at a 1.6px stroke.
- **Colour:** the Ward Paper palette. The income group and Load Index colours were re-stepped within the same hue families until they passed a colour vision deficiency check (adjacent and all pairs, light surface).

## Run the analysis

Python 3.11 or newer (tested on 3.13).

```bash
python -m venv .venv
source .venv/bin/activate            # Windows: .venv\Scripts\activate
pip install -r requirements.txt
python -m pipeline.export            # M0 to M9, JSON for the app, validation_log.md
python -m pipeline.charts            # report charts
jupyter notebook notebooks/allostat_analysis.ipynb
```

`pipeline.export` exits with an error if any validation check fails or the JSON passes 1.5 MB. Random seeds are fixed, so a rerun gives the same numbers.

Run the automated tests (17, about 20 seconds):

```bash
python -m pytest -q tests
```

They check the joins, the resilience triangle on a hand made series, DEA on a toy case, the waste arithmetic by hand, and the early warning model: no leakage between training and test years, SHAP values that add up exactly to each forecast, repeatable results, and an honest comparison with "next year equals this year".

## Build the report

The written report is generated from the same JSON the app reads; no number is typed by hand.

```bash
python -m pipeline.export            # data the report reads
python -m pipeline.charts            # charts in the app fonts
playwright install chromium          # once, if Chromium is not installed
python report/build_report.py        # writes report/Allostat_Report.pdf
```

`report/template.html` (Jinja2) and `report/report.css` hold the layout; fonts are in `report/fonts` under the SIL Open Font License (Schibsted Grotesk, Martian Mono) and the ITF Free Font License (Zodiak).

## Run the app locally

Node 18.17 or newer (tested on Node 22).

```bash
cd web
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in web/out
```

## Deploy on Vercel

1. Fork this repository on GitHub.
2. In Vercel choose **Add New, Project** and import the fork.
3. Set **Root Directory** to `web`. Vercel detects Next.js; keep the default build command (`next build`) and install command.
4. Optional: add the environment variable `NEXT_PUBLIC_SITE_URL` with your final URL so share images resolve.
5. Deploy. Every push to `main` redeploys. To refresh the numbers, run `python -m pipeline.export` locally and commit `web/public/data`.

## Methods summary

| Module | Method |
| :-- | :-- |
| M1 Shock Ledger | Baseline 2018 Q1 to 2019 Q4. Depth, lost capacity area, share still present in 2024, quarters to recover. |
| M2 The Loop | Within region correlations, one year lead and lag, fixed effects OLS with region and year effects, errors clustered by country, leave one country out refits. |
| M3 Load Index | Five strains against each region's own baseline, weights 0.2 each and adjustable, tertile tiers, weight sensitivity check. |
| M4 Frontier | Input oriented DEA with variable returns to scale, global and within income group, input slacks, drop one input robustness. |
| M5 Hidden Waste | Avoidable bed days against the income group 25th percentile; footprint from sourced factors per bed day. |
| M6 Early Warning | HistGradientBoostingRegressor against a linear model and persistence, time split validation, SHAP explanations. |
| M7 Archetypes | KMeans on seven standardised country features, silhouette scores for k = 3 to 6. |
| M8 Retain vs Buy | M2 coefficients with 90% ranges, footprint of new beds. |
| M9 Validation | Row counts, second route to every headline number from raw files, stability checks. |

Formulas, assumptions and the full validation log are on the app's Method page.

## Data

The raw tables and their dictionary are in `data/`. Processed tables are in `data/processed/`. Every JSON file the app reads can be downloaded from the Method page or from `web/public/data/`.

## Limitations

- Every figure is simulated; patterns show how the scenario was built.
- All relationships are associations, not proof of cause.
- Disease rates are crude, except diabetes; older countries look sicker.
- Readmissions stand in for failed or unsafe stays; there is no infection or hygiene data.
- There are no supply or waste columns; Hidden Waste uses stated formulas and published footprint factors.
- Japan and South Korea report long stays that include long term care.
- The early warning model beats "next year equals this year" by about 40% on waits and 31% on ED when tested on 2024 after training on every earlier year, but loses when trained only on the shock years 2020 to 2022. With one recovery cycle in the data this is promising, not proven; we report both designs and present a watch list, not a promise.
- By its own formula the UK's elective waits read as Stalled (95% of the shock still present), not Worse than peak: its 2024 average is just under its worst quarter.

## Team and roles

- **Michelle Nifemi Olumide**, team lead: clinical framing, analysis, product and pitch.
- **Ifeoma**: number checks, brief answers, footprint source hunt, proofreading, method and limitations slides.

## How we used AI

An AI coding assistant helped write the pipeline and app code, draft chart and page copy, and research footprint factor sources. The team set the questions, framing and design rules, and checked every headline number against an independent recomputation (see `validation_log.md`).

## Licence

Code is released under the MIT licence (see `LICENSE`). The dataset belongs to the 10Alytics Global Hackathon 2026 organisers and is included for reproducibility. Fonts in `report/fonts`: Schibsted Grotesk and Martian Mono under the SIL Open Font License, Zodiak under the ITF Free Font License.
