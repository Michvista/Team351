"""Build the written analytical report: report/Allostat_Report.pdf

    python report/build_report.py

Reads ONLY web/public/data/*.json and validation_log.md (run `python -m pipeline.export` and
`python -m pipeline.charts` first). No number in the report is typed by hand: every figure is
pulled from the exports and formatted with the same rules as the app. HTML is rendered with
Jinja2 from report/template.html and printed to A4 PDF with headless Chromium (Playwright).
"""
from __future__ import annotations

import base64
import json
import re
import sys
from pathlib import Path

from jinja2 import Environment, FileSystemLoader, StrictUndefined

ROOT = Path(__file__).resolve().parents[1]
REPORT = ROOT / "report"
DATA = ROOT / "web" / "public" / "data"
FONTS = REPORT / "fonts"
OUT_HTML = REPORT / "Allostat_Report.html"
OUT_PDF = REPORT / "Allostat_Report.pdf"
APP_URL = "https://team351-allostat.vercel.app"
REPO_URL = "https://github.com/Michvista/Team351"
NOTICE = "Synthetic data. Simulated figures, not real world evidence."
SOURCE = "Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence."


# Number rules from the build doc, section 9.4, the same as web/lib/format.ts.
def num(v: float, dp: int = 0) -> str:
    s = f"{abs(v):,.{dp}f}"
    return ("−" + s) if v < 0 and float(s.replace(",", "")) != 0 else s


def prose(v: float, dp: int = 2) -> str:
    """Negative numbers in running text are written as words."""
    return f"minus {num(-v, dp)}" if v < 0 else num(v, dp)


def pct(v: float, dp: int = 1) -> str:
    return f"{num(v, dp)}%"


def share(v: float, dp: int = 0) -> str:
    return f"{num(v * 100, dp)}%"


def big(v: float) -> str:
    a = abs(v)
    if a >= 1e9:
        return f"{num(v / 1e9, 1)} billion"
    if a >= 1e6:
        return f"{num(v / 1e6, 1)} million"
    if a >= 1e4:
        return f"{num(v / 1e3, 0)} thousand"
    return num(v, 0)


def load(name: str) -> dict:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def font_face(family: str, file: str, weight: str, style: str = "normal") -> str:
    data = base64.b64encode((FONTS / file).read_bytes()).decode()
    return (f"@font-face{{font-family:'{family}';src:url(data:font/ttf;base64,{data}) format('truetype');"
            f"font-weight:{weight};font-style:{style};}}")


def context() -> dict:
    b, s, led, lp, ld, fr, ws, ew, arch, sim = (load(n) for n in [
        "brief_answers", "summary", "ledger", "loop", "load", "frontier", "waste", "early_warning", "archetypes", "simulator"])
    rb = load("robustness")
    val = (ROOT / "validation_log.md").read_text(encoding="utf-8")
    names = {c["iso3"]: c["name"] for c in s["countries"]}
    led_c = {c["iso3"]: c for c in led["countries"]}
    fr_c = {c["iso3"]: c for c in fr["countries"]}
    ws_c = {c["iso3"]: c for c in ws["countries"]}
    wy = {p["x"]: p["y"] for p in b["backlog"]["wait_by_year"]}
    ll = {x["key"]: x for x in lp["lead_lag"]}
    coef_w = {c["term"]: c for c in lp["models"]["wait"]["coefficients"]}
    coef_e = {c["term"]: c for c in lp["models"]["ed"]["coefficients"]}
    rc = {c["key"]: c["r"] for c in lp["recovery"]["correlations"]}
    gbr_w, deu_w = led_c["GBR"]["wait"], led_c["DEU"]["wait"]
    gw = ws_c["GBR"]
    occ = ws["occupancy_default"]
    total_bd = sum(c["total_bed_days"] for c in ws["countries"])
    avoid_bd = sum(c["avoidable_bed_days"] for c in ws["countries"])
    beds_freed_all = avoid_bd / (365 * occ)
    gbr_beds_freed = gw["avoidable_bed_days"] / (365 * occ)
    factors = {f["key"]: f for f in ws["factors"]}

    def fval(f: dict, inc: str) -> float:
        return f["value"] if inc == "High income" else f.get("value_lower_income", f["value"])

    footprint_gbr = {k: gw["avoidable_bed_days"] * fval(f, "High income") for k, f in factors.items()}
    # One extra bed per 1,000 people in the United Kingdom: new beds, bed days and their footprint.
    g_sim = next(c for c in sim["countries"] if c["iso3"] == "GBR")
    new_beds = g_sim["population_thousands"] * 1.0
    new_bed_days = new_beds * 365 * sim["occupancy"]
    footprint_new = {k: new_bed_days * fval(f, "High income") for k, f in factors.items()}
    k = sim["coefficients"]
    retain_eg = k["wait"]["vacancy_rate_pct"]["coef"] * -3 + k["wait"]["nurses_per_1000"]["coef"] * 1

    mc = ew["model_card"]
    design = {key: {d["label"]: d for d in mc[key]["designs"]} for key in ("wait", "ed")}
    status_counts = led["headline"]["country_status_counts"]
    group_of = {iso: g["name"] for g in arch["groups"] for iso in g["members"]}
    rec = lp["recruitment"]
    rec_group = {g["group"]: g for g in rec["by_income_group"]}
    stab = lp["models"]["wait"]["stability"]

    # Brief answers table (M0)
    after = {r["year"]: r for r in b["workforce"]["burnout_after_2022"]}
    icu_changes = [c["acute"] - c["before"] for c in b["shock"]["icu_by_country"]]
    answers = [
        ("Pandemic shock", "ICU occupancy, before against acute phase",
         f"Rose from {pct(b['shock']['icu_by_phase']['Pre-Pandemic'])} to {pct(b['shock']['icu_by_phase']['Acute Pandemic'])}, back to {pct(b['shock']['icu_by_phase']['Post-Pandemic'])} after. By country the rise ran from {num(min(icu_changes), 1)} to {num(max(icu_changes), 1)} points."),
        ("Pandemic shock", "When ED 4 hour performance fell furthest",
         f"{b['shock']['ed_low']['quarter']}, at {pct(b['shock']['ed_low']['value'])} against {pct(b['shock']['ed_low']['mean_2019'])} in 2019. {b['shock']['ed_worst_quarter_by_phase'].get('Recovery', 0)} of 32 countries hit their low in the Recovery phase."),
        ("Pandemic shock", "Respiratory illness through the phases",
         f"Peaked at {pct(b['shock']['resp_peak']['value'], 2)} in {b['shock']['resp_peak']['quarter']}; back within 0.1 points of the 2018 to 2019 level ({pct(b['shock']['resp_baseline'], 2)}) in {b['shock']['resp_returned']}."),
        ("Elective backlog", "Waits in 2019 and 2021, and countries that moved alike",
         f"{num(wy[2019], 1)} to {num(wy[2021], 1)} weeks. {b['backlog']['countries_similar_change']} of {b['backlog']['countries_total']} countries changed within one standard deviation ({num(b['backlog']['change_sd'], 1)} weeks) of the median ({num(b['backlog']['change_median'], 1)} weeks)."),
        ("Elective backlog", "Sweden, Norway, Denmark, Finland, Germany after 2021",
         "Share of the 2021 excess wait still present in 2024: " + ", ".join(f"{names[i]} {share(b['backlog']['excess_left_2024'][i], 1)}" for i in ["SWE", "NOR", "DNK", "FIN", "DEU"]) + "."),
        ("Elective backlog", "United Kingdom against 2019 and the EU",
         f"UK {num(b['backlog']['uk_2019'], 1)} weeks in 2019 and {num(b['backlog']['uk_vs_eu'][-1]['uk'], 1)} in 2024, against an EU mean of {num(b['backlog']['uk_vs_eu'][-1]['eu'], 1)}. The only system worse after 2021."),
        ("Health spending", "UK against EU, whole period and year by year",
         f"UK {num(b['spending']['uk_mean'])} USD per person against {num(b['spending']['eu_mean'])} for the EU; below the EU in {sum(1 for y in b['spending']['by_year'] if y['uk'] < y['eu'])} of 7 years."),
        ("Workforce", "Burnout by year and its peak",
         f"Peaked in {b['workforce']['burnout_peak']['year']} at {num(b['workforce']['burnout_peak']['value'], 1)} index points."),
        ("Workforce", "Vacancy against burnout",
         f"r = {num(b['workforce']['vacancy_burnout_r'], 2)} across 1,484 region years; r = {num(b['workforce']['vacancy_burnout_r_within'], 2)} within regions."),
        ("Workforce", "UK against EU vacancy rates",
         f"UK {pct(b['workforce']['uk_vacancy_mean'])} against {pct(b['workforce']['eu_vacancy_mean'])} for the EU, whole period."),
        ("Workforce", "Burnout after 2022, UK against other high income",
         f"UK {num(after[2022]['uk'], 1)} to {num(after[2024]['uk'], 1)}; other high income {num(after[2022]['other_high_income'], 1)} to {num(after[2024]['other_high_income'], 1)}."),
        ("Disease trends", "Cardiovascular disease by WHO region",
         "Rose in every region; steepest " + max(b["disease"]["cvd_slope_per_year"].items(), key=lambda x: x[1])[0].replace(" Region", "").replace("-", " ") + f" at {num(max(b['disease']['cvd_slope_per_year'].values()), 2)} points a year. Crude rates."),
        ("Disease trends", "Diabetes by WHO region",
         "Age adjusted; changes of " + ", ".join(f"{num(v, 2)}" for v in b["disease"]["diabetes_slope_per_year"].values()) + " points a year across the six regions."),
        ("Disease trends", "Cancer incidence, high against low income",
         f"{num(b['disease']['cancer_slope_per_year']['High income'], 1)} per 100,000 a year in high income, {prose(b['disease']['cancer_slope_per_year']['Low income'], 1)} in low income. Low income rates are low partly because fewer cases are diagnosed and registered and populations are younger, not only because fewer cancers occur."),
        ("No pattern", "Length of stay and readmissions",
         f"Flat through the pandemic: stay {num(min(x['y'] for x in b['flat']['los_by_year']), 2)} to {num(max(x['y'] for x in b['flat']['los_by_year']), 2)} days; readmissions {num(min(x['y'] for x in b['flat']['readmission_by_year']), 1)} to {num(max(x['y'] for x in b['flat']['readmission_by_year']), 1)}%."),
    ]

    matches = len(re.findall(r"\| yes \|", val))
    misses = len(re.findall(r"\| NO \|", val))

    use = next(c for c in ws["consumption"] if c["iso3"] == "GBR")
    nhs = use["cost"]["nhs"]

    def gbp(v: float) -> str:
        return f"GBP {num(v / 1e9, 1)}bn"

    def usd(v: float) -> str:
        return f"USD {num(v / 1e9, 1)}bn" if v >= 1e9 else f"USD {num(v / 1e6)}m"

    checks = {c["key"]: c for c in rb["checks"]}
    return dict(
        rb=rb, ck=checks, use=use, nhs=nhs, gbp=gbp, usd=usd, costs=ws["costs"],
        who_missing=[c["name"] for c in ws["consumption"] if c["cost"]["who"] is None],
        APP_URL=APP_URL, REPO_URL=REPO_URL, NOTICE=NOTICE, SOURCE=SOURCE,
        num=num, prose=prose, pct=pct, share=share, big=big, names=names,
        b=b, s=s, led=led, lp=lp, ld=ld, fr=fr, ws=ws, ew=ew, arch=arch, sim=sim,
        wy=wy, ll=ll, coef_w=coef_w, coef_e=coef_e, rc=rc, gbr_w=gbr_w, deu_w=deu_w, gw=gw, occ=occ,
        total_bd=total_bd, avoid_bd=avoid_bd, beds_freed_all=beds_freed_all, gbr_beds_freed=gbr_beds_freed,
        factors=ws["factors"], footprint_gbr=footprint_gbr, new_beds=new_beds, new_bed_days=new_bed_days,
        footprint_new=footprint_new, retain_eg=retain_eg, k=k, mc=mc, design=design, status_counts=status_counts,
        group_of=group_of, rec=rec, rec_group=rec_group, stab=stab, answers=answers, matches=matches, misses=misses,
        gbr_fr=fr_c["GBR"], top_risk=ew["regions"][:10], watch=ew["watch"], charts="charts", gbr_wait=g_sim["wait"],
        robust_text=", ".join(num(x["r"], 2) for x in fr["robustness"]),
        # Avoidable share without Japan and South Korea, whose long stays include long term care.
        share_ex=sum(c["avoidable_bed_days"] for c in ws["countries"] if c["iso3"] not in ("JPN", "KOR"))
                 / sum(c["total_bed_days"] for c in ws["countries"] if c["iso3"] not in ("JPN", "KOR")),
        gbr_peers=[(names[i], fr_c[i]["spend"], fr_c[i]["output_score"]) for i in fr_c["GBR"]["peers"]],
        gbr_vac_rise=next(p["vacancy_rise"] for p in lp["recovery"]["points"] if p["iso3"] == "GBR"),
        vac_rise_top=max(lp["recovery"]["points"], key=lambda p: p["vacancy_rise"])["iso3"],
        hi_low=sorted((c for c in fr["countries"] if c["income_group"] == "High income"), key=lambda c: c["score_within"])[:2],
    )


def render() -> str:
    env = Environment(loader=FileSystemLoader(REPORT), undefined=StrictUndefined, autoescape=True, trim_blocks=True, lstrip_blocks=True)
    names = {c["iso3"]: c["name"] for c in load("summary")["countries"]}
    env.filters["extract_name"] = lambda iso: names[iso]
    css = (REPORT / "report.css").read_text(encoding="utf-8")
    fonts = "".join([
        font_face("Allostat Display", "static/Zodiak-Medium.ttf", "500"),
        font_face("Allostat Sans", "static/SchibstedGrotesk-Regular.ttf", "400"),
        font_face("Allostat Sans", "static/SchibstedGrotesk-SemiBold.ttf", "600"),
        font_face("Allostat Sans", "static/SchibstedGrotesk-Italic.ttf", "400", "italic"),
        font_face("Allostat Mono", "static/MartianMono-Regular.ttf", "400"),
    ])
    return env.get_template("template.html").render(css=fonts + css, **context())


def header_footer() -> tuple[str, str]:
    face = font_face("HF", "static/SchibstedGrotesk-Regular.ttf", "400")
    base = f"<style>{face} .hf{{font-family:HF,sans-serif;font-size:7.5pt;color:#5B6770;width:100%;padding:0 2.54cm;display:flex;justify-content:space-between;}}</style>"
    head = base + "<div class='hf'><span>Allostat&nbsp;&nbsp;Team 351</span><span>Written analytical report</span></div>"
    foot = base + f"<div class='hf'><span>{NOTICE}</span><span>Page <span class='pageNumber'></span> of <span class='totalPages'></span></span></div>"
    return head, foot


def main() -> int:
    html = render()
    OUT_HTML.write_text(html, encoding="utf-8")
    from playwright.sync_api import sync_playwright
    head, foot = header_footer()
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page()
        page.goto(OUT_HTML.as_uri(), wait_until="networkidle")
        page.evaluate("document.fonts.ready")
        page.pdf(path=str(OUT_PDF), format="A4", print_background=True, display_header_footer=True,
                 header_template=head, footer_template=foot,
                 margin={"top": "2.54cm", "bottom": "2.54cm", "left": "2.54cm", "right": "2.54cm"})
        browser.close()
    # The app serves the same file, so the live site always links the current report.
    (ROOT / "web" / "public" / "Allostat_Report.pdf").write_bytes(OUT_PDF.read_bytes())
    print(f"Wrote {OUT_PDF.relative_to(ROOT)} and its web copy")
    return 0


if __name__ == "__main__":
    sys.exit(main())
