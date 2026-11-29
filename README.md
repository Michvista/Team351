# Allostat

**[Read the full report (PDF, 16 pages)](https://github.com/Michvista/Team351/blob/main/report/Allostat_Report.pdf)**

A health system command centre that measures how much strain each system carried through the pandemic, why most never recovered, and how to win back capacity from people instead of procurement.

**The finding in one breath.** Extra beds did not bring systems back. Beds show no benefit for recovery in any test. Inside each region, each extra vacancy point goes with about 0.07 weeks longer waits (0.05 to 0.08, whichever country is left out). Across countries the staff link rests mainly on the UK, the only system still getting worse; without it, higher spending is the clearest link. So the cheapest, greenest capacity a board can buy is the staff it already has: **retain before you buy**.

- Live app: https://team351-allostat.vercel.app
- Written report (PDF, 16 pages): [report/Allostat_Report.pdf](report/Allostat_Report.pdf)
- Demo video: _add the link after upload_
- Team 351, 10Alytics Global Data Hackathon 2026, Track 1: Health (Healthcare Capacity, Supplies and Waste, SDG 12)

## Start here

The front page opens with three steps. Everything else sits under "Deeper analysis" in the menu.

1. **ICU recovered, emergency care did not.** [Shock Ledger](https://team351-allostat.vercel.app/ledger/).
2. **Inside each region, staff gaps go with longer waits.** [The Loop](https://team351-allostat.vercel.app/loop/), then [Is the finding real?](https://team351-allostat.vercel.app/robustness/).
3. **Retain before you buy, and what it saves.** [Retain vs Buy](https://team351-allostat.vercel.app/simulate/) and the SDG 12 consumption ledger on the front page.

## SDG 12 consumption ledger and cost

Every avoidable bed day consumes staff time, energy, linen and supplies and produces waste. Keeping staff shortens stays, so the same system serves more patients while consuming less. The front page and every country brief show, for 2024 at 85% occupancy: avoidable bed days, beds' worth, hazardous waste, carbon and cost.

United Kingdom, 2024: 10,249,168 avoidable bed days, 33,035 beds' worth, 5,125 t of hazardous waste, 388,443 t CO2e (461,213 t at the high factor), and **GBP 3.5bn to GBP 5.8bn** a year.

| Factor | Low | High | Sources |
| :-- | :-- | :-- | :-- |
| UK cost per bed day | GBP 346 (2017/18 prices) | GBP 562 (2025/26) | Low: NHS Improvement reference costs 2017/18, cost per excess bed day, as reported by [Age UK, December 2019](https://www.ageuk.org.uk/latest-press/articles/2019/december/lack-of-social-care-has-led-to-2.5-million-lost-bed-days-in-the-nhs-between-the-last-election-and-this-one/). High: The King's Fund analysis reported by [LocalGov, "Delayed discharge costs rise to 2.7bn"](https://www.localgov.co.uk/Delayed-discharge-costs-rise-to-2.7bn/64637). |
| Other countries, cost per bed day | Primary hospital | Tertiary hospital | [WHO-CHOICE](https://cdn.who.int/media/docs/default-source/health-economics/who-choice-estimates-of-cost-for-inpatient-and-outpatient-health-service-delivery.pdf) (Stenberg et al. 2018), 2010 US dollars, hotel costs only, so a **lower bound**. France and Egypt are not published. Extracted to `data/reference/who_choice_bed_day_2010usd.csv` by `pipeline/who_choice.py`. |
| Carbon per bed day | 37.9 kg CO2e | 45 kg CO2e | BMJ Innovations 2024 (English acute trust); Prasad et al. 2022 (US acute care unit). |
| Hazardous waste per bed day | 0.2 kg (lower income) | 0.5 kg (high income) | WHO fact sheet, Health care waste, 2024. |

Prices are not adjusted to 2024. As a cross check, WHO-CHOICE gives the UK USD 587 to USD 791 per bed day in 2010 prices, or USD 6.0bn to USD 8.1bn for the same bed days.

## Robustness: is the finding real?

The [robustness page](https://team351-allostat.vercel.app/robustness/) and `pipeline/robustness.py` test the country level finding that recovery tracked the rise in vacancies (r = 0.46, 32 countries). Fixed seed 42, so every number repeats.

| Check | Result | Passes? |
| :-- | :-- | :-- |
| a. Permutation, 1,000 shuffles of each measure across countries | Vacancy: 12 of 1,000 as strong, p = 0.013 (one sided 0.009). Burnout: p = 0.070 (one sided 0.027). | Yes for vacancy |
| b. Bootstrap 95% intervals, 2,000 redraws of countries | Vacancy 0.46 (minus 0.16 to 0.75); burnout 0.36 (minus 0.41 to 0.75); spend minus 0.20 (minus 0.57 to 0.04); beds 0.05 (minus 0.18 to 0.37). | **No.** Every interval crosses zero. The direction is clear; the size is not. |
| c. Direction, 1,060 region year pairs, regions redrawn 2,000 times | Waits then burnout 0.46; burnout then waits 0.18; difference 0.28 (0.20 to 0.35). | Yes. Waits come first. |
| d. Leave one country out, 32 runs | Vacancy r ranges from 0.15 (without the UK) to 0.55 (without Sweden). Never negative. | Yes |
| e. Placebo on spend and beds | Spend p = 0.309, beds p = 0.751. | Yes, neither passes |
| f. Is it just the UK? | See the table below. | **No.** The cross country link rests on the UK |

### Is it just the UK?

The UK had the largest vacancy rise and the only waits that got worse after 2021, so it can pull a 32 point correlation on its own. Correlation with the share of the waits shock still present in 2024 (region level: p from 1,000 shuffles, 95% interval from 2,000 redraws, seed 42):

| Version | Vacancy rise | Burnout rise | Spend 2024 | Beds change |
| :-- | --: | --: | --: | --: |
| 32 countries, population weighted (main result) | 0.46 | 0.36 | minus 0.20 | 0.05 |
| 32 countries, plain average of regions | 0.44 | 0.40 | minus 0.20 | minus 0.01 |
| 31 countries without the UK, weighted | 0.15 | minus 0.04 | minus 0.38 | 0.05 |
| 31 countries without the UK, plain average | 0.10 | 0.04 | minus 0.37 | minus 0.06 |
| 212 regions | 0.30 (p 0.001; 0.13 to 0.45) | 0.25 (p 0.003; 0.11 to 0.37) | minus 0.16 (p 0.028; minus 0.23 to minus 0.10) | minus 0.02 (p 0.767) |
| 200 regions without the UK | 0.08 (p 0.282; minus 0.07 to 0.22) | 0.05 (p 0.440) | minus 0.26 (p 0.002; minus 0.35 to minus 0.17) | minus 0.13 (p 0.082) |

Fixed effects waits model, vacancy coefficient: 0.0666 weeks per point (p = 0.049) with all 32; 0.0691 (p = 0.088) without the UK; 0.0491 (without Malawi, p = 0.092) to 0.0784 (without China, p = 0.018) across the 32 leave one country out refits.

What it shows: across countries and regions the staff link to recovery rests largely on the UK, and without it higher spend is the clearest link to less backlog left. Inside each region over time the vacancy effect keeps its size, but without the UK it is no longer significant at the 5% level. Region level p values treat regions as independent, so they are optimistic.

The data is synthetic, so these checks show the pattern is not chance, but across countries it rests largely on one country, the United Kingdom. They cannot prove cause. On real data, this page is the first thing a health board should rerun.

## Key terms in plain words

| Term | Plain meaning |
| :-- | :-- |
| ED 4 hour % | The share of emergency department patients admitted, transferred or sent home within four hours of arriving. Higher is better. |
| Elective wait | How many weeks patients wait for planned hospital treatment, such as a hip replacement. Lower is better. |
| ICU occupancy | The share of intensive care beds in use. When it is very high, there is little room for the next critically ill patient. |
| Baseline | A region's own average for 2018 and 2019, before the pandemic. We measure every change against it, not against other countries. |
| Region vs country | Each of the 32 countries is split into fictional regions, 212 in all. Country figures combine their regions, weighted by how many people live in each. |
| Bed day | One hospital bed used by one patient for one day. |
| Avoidable bed day | A bed day that would not be needed if a region matched the best quarter of similar regions on readmissions and length of stay. |
| r (correlation) | How closely two measures rise and fall together, on a scale from minus 1 to 1. Close to 0 means no link, and a link does not prove that one causes the other. |
| Within region | Comparing a region with its own average over time, so that fixed differences between places do not distort the result. |
| Lead and lag | Checking whether a change in one measure tends to come a year before a change in another. |
| Fixed effects regression | A model that compares each region with itself over time and removes shocks that hit every region in the same year. |
| Coefficient | How much one measure changes when another goes up by one unit, with everything else in the model held steady. |
| p value | How likely a result this strong would be by chance if there were no real link. Below 0.05 is the usual bar for calling it significant. |
| 90% interval | The range the true value most likely falls in. Ranges made this way catch the true value nine times out of ten. |
| Resilience triangle | The shape a chart makes when performance falls in a crisis and then climbs back. Its area is the total capacity lost. |
| Allostatic load | The wear a body builds up under stress that never switches off. We use it for the strain a health system carries over years. |
| Load Index | One strain score per system, adding up how far waits, emergency times, intensive care use, burnout and vacancies sit from their own levels before the pandemic. |
| DEA efficiency score | A score from 0 to 1 for how much care a system delivers for the money, staff and beds it uses. A score of 0.8 means the same results were possible with 20% less of every input. |
| Input slack | Resources, such as beds or spending, sitting above what a system's results need. |
| Gradient boosting | The early warning model. It builds many small decision rules one after another, each one correcting the mistakes of the last. |
| Persistence baseline | The simplest forecast there is: next year will be the same as this year. A model is only worth using if it beats it. |
| SHAP | A way of showing which inputs pushed a forecast up or down, and by how much. The pieces add up exactly to the forecast. |
| Archetypes | Groups of countries that behaved alike through the pandemic, so each group can share one prescription. |
| Synthetic data | Data made up for the hackathon. Country names are real, but every performance, staff and spending figure is simulated. |
| SDG 12 | The United Nations goal on responsible consumption and production. Here it means getting more care from what is already paid for before buying more. |
| Retain vs Buy | The choice between keeping and refilling staff posts and buying new beds. The simulator compares the two side by side. |
| Permutation test | Shuffling one measure between countries many times to see how strong a link chance alone produces. If the real link beats nearly all the shuffles, chance is an unlikely explanation. |
| Bootstrap interval | Redrawing the countries at random, with repeats, thousands of times and recomputing the result each time. The middle 95% of those results is the interval. |

The same definitions appear in the app at [/glossary](https://team351-allostat.vercel.app/glossary/) and as info tooltips where each term first appears.

> **Synthetic data notice.** The dataset was simulated for the hackathon. Country names and reference attributes (WHO region, income group, OECD and EU membership, population) are real; every performance, workforce and spending figure is simulated and the health system regions are fictional. Every chart carries a synthetic data footer. Do not cite these figures as real world evidence.

| Front Door | Shock Ledger | Retain vs Buy |
| :-- | :-- | :-- |
| ![Front Door](docs/screenshots/front-door.png) | ![Shock Ledger](docs/screenshots/shock-ledger.png) | ![Retain vs Buy](docs/screenshots/retain-vs-buy.png) |

## What it answers

The brief asks how providers can increase patient capacity and keep essential supplies available while cutting waste, unnecessary procurement and environmental impact. Allostat answers four questions for a regional health authority board:

1. **Which systems are most under strain, and which recovered?** Shock Ledger and Load Index. Intensive care healed (72.3% occupancy before, 81.8% acute, 72.2% after). The emergency department hit its low of 64.6% in 2022 Q3, after the acute phase, and no region is back within one point of its 2019 score. Only 16.5% of regions are back within 5% of their 2019 elective wait.
2. **What kept systems from recovering?** The Loop. Inside each region burnout moved with waits (r = 0.68). The queue moved first: queue growth went with next year's burnout rise (r = 0.46, against 0.18 the other way). Each extra vacancy point goes with about 0.07 weeks longer waits inside each region (0.05 to 0.08, whichever country is left out). Across countries recovery tracked the rise in vacancies (r = 0.46) and burnout (r = 0.36), not beds (r = 0.05), but the staff link rests mainly on the UK; without it, higher spending is the clearest link (r = minus 0.26 across 200 regions).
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
  reference/              WHO-CHOICE cost per bed day by country, 2010 US dollars
notebooks/
  allostat_analysis.ipynb the whole analysis, top to bottom, with outputs
pipeline/
  config.py load.py       paths, constants, loading, joins and the four derived tables
  brief.py                M0 every guiding question
  ledger.py               M1 Shock Ledger (resilience triangle)
  loop.py                 M2 The Loop (within region links, lead and lag, fixed effects)
  load_index.py           M3 Allostatic Load Index
  frontier.py             M4 Efficiency Frontier (DEA with linprog)
  waste.py                M5 Hidden Waste ledger, footprint factors and cost ranges with sources
  who_choice.py           extracts the WHO-CHOICE cost table from its published PDF
  robustness.py           Is the finding real? permutation, bootstrap, direction, leave one out, placebo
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
- **2025 forecast page:** two watch lists, regions whose waits are forecast to rise and regions whose ED performance is forecast to fall, each ranked by its own change with one plain sentence from its strongest SHAP driver, plus the model card and its 2024 track record. Each country brief shows how many of its regions are on either list.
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

Run the automated tests (37, about 40 seconds):

```bash
python -m pytest -q tests
```

They check the joins, the resilience triangle on a hand made series, DEA on a toy case, the waste arithmetic by hand, and the early warning model: no leakage between training and test years, SHAP values that add up exactly to each forecast, repeatable results, and an honest comparison with "next year equals this year". Newer tests check the cost range against the cited bed day costs, the consumption ledger, and every robustness number: the permutation p values, the intervals, the direction test and the leave one out range, plus that the checks repeat exactly.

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
| Robustness | Permutation test, bootstrap intervals, direction test, leave one country out and placebo on the recovery correlations. |
| M9 Validation | Row counts, second route to every headline number from raw files, stability checks. |

Formulas, assumptions and the full validation log are on the app's Method page.

## Data

The raw tables and their dictionary are in `data/`. Processed tables are in `data/processed/`. Every JSON file the app reads can be downloaded from the Method page or from `web/public/data/`.

## Limitations

- Every figure is simulated; patterns show how the scenario was built.
- All relationships are associations, not proof of cause. With 32 countries, the bootstrap intervals for the recovery correlations all cross zero, and without the UK the staff link to recovery across countries mostly disappears.
- Costs per bed day come from different years than the simulated 2024 bed days and are not inflation adjusted. WHO-CHOICE figures are 2010 model estimates and lower bounds.
- Disease rates are crude, except diabetes; older countries look sicker.
- Readmissions stand in for failed or unsafe stays; there is no infection or hygiene data.
- There are no supply or waste columns; Hidden Waste uses stated formulas and published footprint factors.
- Japan and South Korea report long stays that include long term care.
- The early warning model beats "next year equals this year" by about 40% on waits and 31% on ED when tested on 2024 after training on every earlier year, but loses when trained only on the shock years 2020 to 2022. With one recovery cycle in the data this is promising, not proven; we report both designs and present a watch list, not a promise.
- By its own formula the UK's elective waits read as Stalled (95% of the shock still present), not Worse than peak: its 2024 average is just under its worst quarter.

## Team and roles

- **Michelle Nifemi Olumide**: clinical framing, analysis, product, report and pitch.

## How we used AI

An AI coding assistant helped write the pipeline and app code, draft chart and page copy, and research footprint factor sources. I set the questions, framing and design rules, and checked every headline number against an independent recomputation (see `validation_log.md`).

## Licence

Code is released under the MIT licence (see `LICENSE`). The dataset belongs to the 10Alytics Global Hackathon 2026 organisers and is included for reproducibility. Fonts in `report/fonts`: Schibsted Grotesk and Martian Mono under the SIL Open Font License, Zodiak under the ITF Free Font License.
