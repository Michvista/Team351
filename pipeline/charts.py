"""Static report charts (PNG at 2x) in the Ward Paper theme.

Every chart: the finding as its title, the measure and period as its subtitle, labelled axes
with units, palette colours only, and the synthetic data footer. Run after export:
    python -m pipeline.charts
"""
from __future__ import annotations

import json
import textwrap

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
import numpy as np  # noqa: E402
from matplotlib import font_manager as fm  # noqa: E402

from .config import CHARTS, NORDICS_AND_GERMANY, ROOT, SYNTHETIC_NOTICE, WEB_DATA  # noqa: E402

FONTS = ROOT / "report" / "fonts"
STATIC = FONTS / "static"
# The app's fonts ship as variable fonts; matplotlib cannot pick a weight inside one, so cut fixed
# instances once: Zodiak for titles, Schibsted Grotesk for text, Martian Mono for figures.
INSTANCES = {
    "Zodiak-Medium.ttf": ("Zodiak-Variable.ttf", {"wght": 500}),
    "SchibstedGrotesk-Regular.ttf": ("SchibstedGrotesk.ttf", {"wght": 400}),
    "SchibstedGrotesk-SemiBold.ttf": ("SchibstedGrotesk.ttf", {"wght": 600}),
    "SchibstedGrotesk-Italic.ttf": ("SchibstedGrotesk-Italic.ttf", {"wght": 400}),
    "MartianMono-Regular.ttf": ("MartianMono.ttf", {"wght": 400, "wdth": 100}),
}


def ensure_static_fonts() -> None:
    from fontTools.ttLib import TTFont
    from fontTools.varLib.instancer import instantiateVariableFont
    STATIC.mkdir(exist_ok=True)
    families = {"Zodiak": "Allostat Display", "Schibsted": "Allostat Sans", "Martian": "Allostat Mono"}
    for out, (src, axes) in INSTANCES.items():
        if (STATIC / out).exists():
            continue
        font = instantiateVariableFont(TTFont(FONTS / src), axes)
        family = next(v for k, v in families.items() if out.startswith(k))
        style = "Italic" if "Italic" in out else "Regular"
        font["OS/2"].usWeightClass = int(axes["wght"])
        for rec in font["name"].names:
            if rec.nameID in (1, 16):
                rec.string = family
            elif rec.nameID in (2, 17):
                rec.string = style
            elif rec.nameID in (4, 6):
                rec.string = out.removesuffix(".ttf")
        if style == "Italic":
            font["OS/2"].fsSelection |= 1
            font["head"].macStyle |= 2
        font.save(STATIC / out)
    for f in STATIC.glob("*.ttf"):
        fm.fontManager.addfont(str(f))


ensure_static_fonts()
DISPLAY = fm.FontProperties(fname=str(STATIC / "Zodiak-Medium.ttf")).get_name()
MONO = fm.FontProperties(fname=str(STATIC / "MartianMono-Regular.ttf")).get_name()
SANS = fm.FontProperties(fname=str(STATIC / "SchibstedGrotesk-Regular.ttf")).get_name()

INK, SLATE, MUTED, LINE, PAPER = "#0E3B43", "#5B6770", "#8A949B", "#D9D4CA", "#F6F4EF"
TEAL, TEAL100, CORAL, CORAL300, AMBER, SAGE, PLUM, OLIVE, SLATE200 = "#1F6F78", "#DBE8E9", "#D9573B", "#EBA899", "#C98321", "#3A8F6B", "#6B4E71", "#7A8B3A", "#CBCED1"
# Colour vision safe steps of the same hue families, validated for all pairs on the paper surface.
INCOME = {"High income": "#1295B4", "Upper middle income": "#773B84", "Lower middle income": "#707519", "Low income": "#C58227"}

plt.rcParams.update({
    "font.family": SANS, "font.size": 10, "text.color": INK, "axes.labelcolor": SLATE,
    "axes.edgecolor": LINE, "axes.linewidth": 0.8, "xtick.color": SLATE, "ytick.color": SLATE,
    "xtick.major.size": 0, "ytick.major.size": 0, "axes.grid": True, "axes.grid.axis": "y",
    "grid.color": LINE, "grid.linewidth": 0.6, "axes.spines.top": False, "axes.spines.right": False,
    "axes.spines.left": False, "figure.facecolor": "white", "axes.facecolor": "white", "savefig.dpi": 200,
    "axes.unicode_minus": True,
})


def frame(title: str, subtitle: str, size=(8, 4.6)):
    fig, ax = plt.subplots(figsize=size)
    fig.subplots_adjust(top=0.80, bottom=0.17, left=0.09, right=0.97)
    fig.add_artist(plt.Line2D([0.09, 0.13], [0.955, 0.955], color=INK, linewidth=3, transform=fig.transFigure))
    fig.text(0.09, 0.905, title, fontsize=14, fontfamily=DISPLAY, color=INK, va="center")
    lines = textwrap.wrap(subtitle, width=int(size[0] * 13.5))
    for i, line in enumerate(lines[:2]):
        fig.text(0.09, 0.858 - i * 0.04 * (4.6 / size[1]), line, fontsize=9.5, color=SLATE, va="center")
    if len(lines) > 1:
        fig.subplots_adjust(top=0.80 - 0.04 * (4.6 / size[1]))
    fig.text(0.09, 0.03, SYNTHETIC_NOTICE, fontsize=8, color=MUTED, style="italic")
    return fig, ax


def save(fig, name: str):
    CHARTS.mkdir(parents=True, exist_ok=True)
    fig.savefig(CHARTS / f"{name}.png")
    plt.close(fig)


def load(name: str) -> dict:
    return json.loads((WEB_DATA / f"{name}.json").read_text(encoding="utf-8"))


def main():
    b, led, lp, ld, fr, ws = (load(n) for n in ["brief_answers", "ledger", "loop", "load", "frontier", "waste"])
    s, bk, wk = b["shock"], b["backlog"], b["workforce"]

    # M0 Area 1: ED by quarter, low marked
    q = [r["q"] for r in s["ed_by_quarter"]]
    v = [r["v"] for r in s["ed_by_quarter"]]
    fig, ax = frame("The emergency department broke after the pandemic, not during it",
                    "ED patients seen within 4 hours, mean of 212 regions, by quarter, 2018 to 2024")
    ax.axvspan(9, 14, color=TEAL100, lw=0)
    ax.text(11.5, max(v) + 0.6, "Acute phase", ha="center", fontsize=8.5, color=SLATE)
    ax.plot(range(len(v)), v, color=INK, lw=2.5)
    i = int(np.argmin(v))
    ax.scatter([i], [v[i]], color=CORAL, zorder=3, s=40)
    ax.annotate(f"{s['ed_low']['quarter']}: {v[i]:.1f}%", (i, v[i]), xytext=(i + 0.6, v[i] - 1.6), fontsize=9.5, color=CORAL)
    ax.set_xticks(range(0, 28, 4), [x[:4] for x in q[::4]])
    ax.set_ylabel("Seen within 4 hours, %")
    ax.set_ylim(min(v) - 4, max(v) + 2.5)
    save(fig, "m0_ed_by_quarter")

    # M0 Area 1: ICU dumbbell by country
    rows = sorted(s["icu_by_country"], key=lambda r: r["acute"] - r["before"])
    fig, ax = frame("Every system's intensive care filled up in the acute phase",
                    "ICU occupancy, population weighted, Pre-Pandemic phase against Acute Pandemic phase", size=(8, 7.2))
    fig.subplots_adjust(top=0.87, bottom=0.10, left=0.22)
    for k, r in enumerate(rows):
        ax.plot([r["before"], r["acute"]], [k, k], color=SLATE200, lw=2)
        ax.scatter(r["before"], k, color=TEAL, s=22, zorder=3)
        ax.scatter(r["acute"], k, color=CORAL, s=22, zorder=3)
    ax.set_yticks(range(len(rows)), [r["name"] for r in rows], fontsize=8.5)
    ax.grid(axis="x"); ax.grid(axis="y", visible=False)
    ax.set_xlabel("ICU beds occupied, %")
    ax.text(rows[-1]["before"], len(rows) - 0.2, "before ", color=TEAL, ha="right", fontsize=9)
    ax.text(rows[-1]["acute"], len(rows) - 0.2, " acute", color=CORAL, fontsize=9)
    save(fig, "m0_icu_by_country")

    # M0 Area 1: respiratory illness
    rv = [r["v"] for r in s["resp_by_quarter"]]
    fig, ax = frame("Respiratory illness went back to normal by 2023",
                    "Population with a recorded respiratory consultation, mean of regions, by quarter")
    ax.axhline(s["resp_baseline"], color=TEAL, lw=1.5)
    ax.text(27, s["resp_baseline"] + 0.08, "2018 to 2019 level", ha="right", fontsize=8.5, color=TEAL)
    ax.plot(range(len(rv)), rv, color=INK, lw=2.5)
    ax.set_xticks(range(0, 28, 4), [x[:4] for x in q[::4]]); ax.set_ylabel("Share of population, %")
    save(fig, "m0_respiratory")

    # M0 Area 2: UK against 2019 and EU
    yrs = [r["year"] for r in bk["uk_vs_eu"]]
    fig, ax = frame("The United Kingdom is the only system whose waits rose after 2021",
                    "Median elective wait, weeks, mean of regions: United Kingdom against EU members")
    ax.plot(yrs, [r["eu"] for r in bk["uk_vs_eu"]], color=SLATE200, lw=1.5)
    ax.plot(yrs, [r["uk"] for r in bk["uk_vs_eu"]], color=CORAL, lw=2.5)
    ax.axhline(bk["uk_2019"], color=TEAL, lw=1, ls="-")
    ax.text(yrs[-1] + 0.1, bk["uk_vs_eu"][-1]["uk"], "UK", color=CORAL, va="center")
    ax.text(yrs[-1] + 0.1, bk["uk_vs_eu"][-1]["eu"], "EU", color=SLATE, va="center")
    ax.text(yrs[0], bk["uk_2019"] - 0.7, "UK 2019 level", color=TEAL, fontsize=8.5)
    ax.set_ylabel("Weeks"); ax.set_xlim(yrs[0] - 0.2, yrs[-1] + 0.6)
    save(fig, "m0_uk_waits_vs_eu")

    # M0 Area 2: Nordics and Germany quarterly
    fig, ax = frame("Germany and the Nordics cleared their backlog by 2024",
                    "Median elective wait, weeks, population weighted, by quarter from 2021")
    for iso in NORDICS_AND_GERMANY:
        pts = [r for r in bk["nordics_germany_quarterly"] if r["iso3"] == iso]
        ax.plot(range(len(pts)), [p["v"] for p in pts], lw=2, color=[TEAL, PLUM, OLIVE, AMBER, INK][NORDICS_AND_GERMANY.index(iso)])
        ax.text(len(pts) - 0.8, pts[-1]["v"], f" {iso}", fontsize=8.5, va="center", color=SLATE)
    ax.set_xticks(range(0, 16, 4), ["2021", "2022", "2023", "2024"]); ax.set_ylabel("Weeks")
    save(fig, "m0_nordics_germany")

    # M0 Area 3: spending
    sp = b["spending"]["by_year"]
    fig, ax = frame("The United Kingdom spends less per person than the EU every year",
                    f"Health spending per person, USD, mean of regions. Whole period: UK {b['spending']['uk_mean']:,}, EU {b['spending']['eu_mean']:,}")
    x = np.arange(len(sp))
    ax.bar(x - 0.2, [r["uk"] for r in sp], 0.4, color=CORAL, label="United Kingdom")
    ax.bar(x + 0.2, [r["eu"] for r in sp], 0.4, color=SLATE200, label="EU members")
    ax.set_xticks(x, [r["year"] for r in sp]); ax.set_ylabel("USD per person")
    ax.legend(frameon=False, loc="upper left", ncol=2)
    save(fig, "m0_spending")

    # M0 Area 4: burnout by year, and vacancy against burnout
    by = wk["burnout_by_year"]
    fig, ax = frame(f"Staff burnout peaked in {wk['burnout_peak']['year']}",
                    "Burnout index, 0 to 100, mean of regions, by survey year")
    ax.plot([p["x"] for p in by], [p["y"] for p in by], color=INK, lw=2.5, marker="o", ms=4)
    ax.annotate(f"{wk['burnout_peak']['value']:.1f}", (wk["burnout_peak"]["year"], wk["burnout_peak"]["value"]), xytext=(0, 8), textcoords="offset points", ha="center", color=CORAL)
    ax.set_ylabel("Index points")
    save(fig, "m0_burnout_by_year")

    sc = lp["scatter"]
    fig, ax = frame("When posts sit empty, burnout is higher",
                    f"Vacancy rate against burnout, 1,484 region survey years. r = {wk['vacancy_burnout_r']:.2f}, within regions r = {wk['vacancy_burnout_r_within']:.2f}")
    ax.scatter([p["v"] for p in sc], [p["b"] for p in sc], s=6, color=INK, alpha=0.35, lw=0)
    xs = np.array([min(p["v"] for p in sc), max(p["v"] for p in sc)])
    ax.plot(xs, wk["vacancy_burnout_fit"]["intercept"] + wk["vacancy_burnout_fit"]["slope"] * xs, color=CORAL, lw=2.5)
    ax.set_xlabel("Vacancy rate, %"); ax.set_ylabel("Burnout index"); ax.grid(axis="x")
    save(fig, "m0_vacancy_burnout")

    # M0 Area 5: disease trends
    d = b["disease"]
    fig, ax = frame("Recorded cardiovascular disease rose slowly in every WHO region",
                    "Recorded cardiovascular prevalence, % of population, population weighted. Crude rates, not age standardised")
    regs = sorted({r["region"] for r in d["cvd_by_who"]})
    for k, reg in enumerate(regs):
        pts = [r for r in d["cvd_by_who"] if r["region"] == reg]
        ax.plot([p["year"] for p in pts], [p["v"] for p in pts], lw=2, color=[TEAL, PLUM, OLIVE, AMBER, INK, CORAL][k])
        ax.text(2024.1, pts[-1]["v"], reg.replace(" Region", "").replace("Region of the ", ""), fontsize=8, va="center", color=SLATE)
    ax.set_xlim(2018, 2026.3); ax.set_ylabel("%")
    save(fig, "m0_cardiovascular")

    fig, ax = frame("Recorded cancer rose in high income systems and fell in low income ones",
                    "Recorded new cancers per 100,000 a year, population weighted. Low recording, not low incidence, explains part of the gap")
    for g, col in [("High income", TEAL), ("Low income", AMBER)]:
        pts = [r for r in d["cancer_by_income"] if r["group"] == g]
        ax.plot([p["year"] for p in pts], [p["v"] for p in pts], lw=2.5, color=col)
        ax.text(2024.1, pts[-1]["v"], g, fontsize=9, va="center", color=col)
    ax.set_xlim(2018, 2025.3); ax.set_ylabel("Per 100,000 a year")
    save(fig, "m0_cancer")

    # M1 resilience triangle, UK waits
    uk = next(c for c in led["countries"] if c["iso3"] == "GBR")["wait"]
    ser = np.array(uk["series"])
    fig, ax = frame("The UK queue barely turned: 95% of the shock is still there",
                    "UK median elective wait, weeks, population weighted, by quarter. Shaded: lost capacity against the 2018 to 2019 baseline")
    ax.axvspan(0, 7, color=TEAL100, lw=0)
    ax.axhline(uk["baseline"], color=TEAL, lw=1.5)
    xx = np.arange(len(ser))
    ax.fill_between(xx[9:], uk["baseline"], ser[9:], where=ser[9:] > uk["baseline"], color=CORAL300, lw=0)
    ax.plot(xx, ser, color=INK, lw=2.5)
    ax.set_xticks(range(0, 28, 4), [x[:4] for x in led["quarters"][::4]]); ax.set_ylabel("Weeks")
    ax.text(15, uk["baseline"] + 1.5, f"Lost capacity: {uk['area']:.0f} week quarters", color=CORAL, fontsize=9.5)
    save(fig, "m1_uk_triangle")

    # M2 recovery drivers
    rc = lp["recovery"]["correlations"]
    fig, ax = frame("Across countries, the staff link rests mainly on the UK",
                    "Correlation with the share of the 2021 backlog still present in 2024, 32 countries, UK included", size=(8, 3.8))
    fig.subplots_adjust(left=0.36, top=0.76, bottom=0.2)
    ax.barh(range(len(rc)), [r["r"] for r in rc], color=[CORAL if abs(r["r"]) >= 0.3 else SLATE200 for r in rc], height=0.55)
    ax.set_yticks(range(len(rc)), [r["label"] for r in rc]); ax.invert_yaxis()
    ax.axvline(0, color=SLATE, lw=0.8); ax.set_xlim(-1, 1); ax.grid(axis="x"); ax.grid(axis="y", visible=False)
    for k, r in enumerate(rc):
        ax.text(r["r"] + (0.03 if r["r"] >= 0 else -0.03), k, f"{r['r']:.2f}", va="center", ha="left" if r["r"] >= 0 else "right", fontsize=9)
    ax.set_xlabel("Correlation r")
    save(fig, "m2_recovery_drivers")

    # M3 load ranking
    cs = ld["countries"]
    keys = [c["key"] for c in ld["components"]]
    cols = {"wait": CORAL, "ed": AMBER, "icu": PLUM, "burnout": TEAL, "vacancy": OLIVE}
    fig, ax = frame("The United Kingdom carries the most accumulated strain",
                    "2024 strain against each region's own 2018 to 2019 level, weights 0.2 each", size=(8, 8))
    fig.subplots_adjust(top=0.89, bottom=0.08, left=0.2)
    for k, c in enumerate(cs):
        pos = neg = 0.0
        for key in keys:
            val = c["now"][key] * 0.2
            if val >= 0:
                ax.barh(k, val, left=pos, color=cols[key], height=0.7); pos += val
            else:
                ax.barh(k, val, left=neg, color=cols[key], height=0.7, alpha=0.45); neg += val
    ax.set_yticks(range(len(cs)), [c["name"] for c in cs], fontsize=8.5); ax.invert_yaxis()
    ax.axvline(0, color=SLATE, lw=0.8); ax.grid(axis="x"); ax.grid(axis="y", visible=False)
    for key in keys:
        ax.barh([], [], color=cols[key], label=next(x["label"] for x in ld["components"] if x["key"] == key))
    ax.legend(frameon=False, loc="lower right", fontsize=8.5); ax.set_xlabel("Weighted strain")
    save(fig, "m3_load_ranking")

    # M4 frontier
    fig, ax = frame("More money did not buy more care",
                    "Spend per person (log scale) against the combined care score, 2024. Filled: efficiency score of 1")
    for c in fr["countries"]:
        col = INCOME[c["income_group"]]
        ax.scatter(c["spend"], c["output_score"], s=34, color=col if c["score"] >= 0.999 else "white", edgecolor=col, lw=1.5, zorder=3)
        if c["score"] >= 0.999 or c["iso3"] in ("GBR", "DEU"):
            ax.text(c["spend"] * 1.08, c["output_score"], c["iso3"], fontsize=7.5, color=SLATE, va="center", fontfamily=MONO)
    hull = fr["frontier_global"]
    ax.plot([p["x"] for p in hull], [p["y"] for p in hull], color=INK, lw=1.8)
    ax.set_xscale("log"); ax.set_xlabel("Spend per person, USD, log scale"); ax.set_ylabel("Care score")
    for g, col in INCOME.items():
        ax.scatter([], [], color=col, label=g, s=30)
    ax.legend(frameon=False, fontsize=8, loc="lower right")
    save(fig, "m4_frontier")

    # M5 waterfall, UK
    w = next(c for c in ws["countries"] if c["iso3"] == "GBR")
    fig, ax = frame("A fifth of UK bed days are avoidable against its peers",
                    "2024 occupied bed days at 85% occupancy, against the best quarter of high income regions", size=(8, 3.8))
    fig.subplots_adjust(left=0.3, top=0.76, bottom=0.2)
    steps = [("All occupied bed days", 0, w["total_bed_days"], SLATE200),
             ("Avoidable readmissions", w["total_bed_days"] - w["avoidable_bed_days"], w["readmission_bed_days"], CORAL),
             ("Stays longer than peers", w["total_bed_days"] - w["excess_stay_bed_days"], w["excess_stay_bed_days"], AMBER),
             ("Avoidable bed days", w["total_bed_days"] - w["avoidable_bed_days"], w["avoidable_bed_days"], "#A3412C")]
    for k, (lab, left, val, col) in enumerate(steps):
        ax.barh(k, val / 1e6, left=left / 1e6, color=col, height=0.6)
        ax.text((left + val) / 1e6 + 0.4, k, f"{val / 1e6:.1f}m", va="center", fontsize=9)
    ax.set_yticks(range(4), [s_[0] for s_ in steps]); ax.invert_yaxis(); ax.grid(axis="x"); ax.grid(axis="y", visible=False)
    ax.set_xlabel("Million bed days a year"); ax.set_xlim(0, w["total_bed_days"] / 1e6 * 1.12)
    save(fig, "m5_uk_waterfall")
    # M2 context: doctors trained abroad, 2024 levels by country (no causal claim)
    rec = lp["recruitment"]
    top = rec["countries"][:10] + [c for c in rec["countries"] if c["iso3"] in ("NGA", "EGY", "IND")]
    fig, ax = frame("Some of the best staffed systems rely on doctors trained abroad",
                    f"Share of practising doctors trained abroad, {rec['year']}. Levels only: the share moved {rec['mean_abs_change_2019_2024']:.2f} points on average from 2019 to 2024", size=(8, 5.2))
    fig.subplots_adjust(left=0.2)
    ax.barh(range(len(top)), [c["share"] for c in top], color=[INCOME[c["income_group"]] for c in top], height=0.62)
    ax.set_yticks(range(len(top)), [c["name"] for c in top]); ax.invert_yaxis(); ax.grid(axis="x"); ax.grid(axis="y", visible=False)
    for k, c in enumerate(top):
        ax.text(c["share"] + 0.6, k, f"{c['share']:.1f}%", va="center", fontsize=8.5, fontfamily=MONO)
    for g, col in INCOME.items():
        ax.barh([], [], color=col, label=g)
    ax.legend(frameon=False, fontsize=8, loc="lower right"); ax.set_xlabel("Doctors trained abroad, %")
    save(fig, "m2_recruitment")

    # M6: predicted against actual on the held out year, model and persistence side by side
    ew = load("early_warning")
    h = ew["model_card"]["wait"]["holdout_2024"]
    mc = ew["model_card"]["wait"]
    fig, axes = plt.subplots(1, 2, figsize=(8, 4.4), sharey=True)
    fig.subplots_adjust(top=0.78, bottom=0.17, left=0.09, right=0.97, wspace=0.08)
    fig.add_artist(plt.Line2D([0.09, 0.13], [0.955, 0.955], color=INK, linewidth=3, transform=fig.transFigure))
    fig.text(0.09, 0.905, "Trained on every earlier year, the model beats the simple rule on 2024", fontsize=14, fontfamily=DISPLAY, color=INK, va="center")
    fig.text(0.09, 0.855, f"Elective wait in 2024, predicted against actual, 212 regions held out. Average miss: model {mc['mae']['boosted']:.2f} weeks, rule {mc['mae']['persistence']:.2f}", fontsize=9.5, color=SLATE, va="center")
    fig.text(0.09, 0.03, SYNTHETIC_NOTICE, fontsize=8, color=MUTED, style="italic")
    lo = min(min(p["actual"], p["model"], p["persistence"]) for p in h) - 0.5
    hi = max(max(p["actual"], p["model"], p["persistence"]) for p in h) + 0.5
    for ax, key, name in ((axes[0], "model", "Early warning model"), (axes[1], "persistence", "Next year equals this year")):
        ax.plot([lo, hi], [lo, hi], color=TEAL, lw=1)
        ax.scatter([p["actual"] for p in h], [p[key] for p in h], s=9, color=INK, alpha=0.45, lw=0)
        ax.set_title(name, fontsize=10, color=INK, loc="left"); ax.set_xlim(lo, hi); ax.set_ylim(lo, hi)
        ax.set_xlabel("Actual 2024, weeks"); ax.grid(axis="x")
    axes[0].set_ylabel("Predicted, weeks")
    save(fig, "m6_holdout")
    print(f"Charts written to {CHARTS}")


if __name__ == "__main__":
    main()
