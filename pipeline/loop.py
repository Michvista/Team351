"""M2 The Loop: what kept systems from recovering, and in what order pressure moves.

Step 1  within region correlations (each region's own mean removed).
Step 2  lead and lag: this year's change in one measure against next year's change in another.
Step 3  fixed effects regression: region and year effects, errors clustered by country.
Plus    country level drivers of the unrecovered backlog share (2024 excess over 2019 / 2021 excess).
Associations in simulated data, not proof of cause.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
import statsmodels.formula.api as smf

from .load import Data, r, within

REGRESSORS = ["vacancy_rate_pct", "burnout_index", "nurses_per_1000", "doctors_per_1000",
              "beds_per_1000", "log_spend", "excess_mortality_per_100k"]
LABELS = {
    "vacancy_rate_pct": "Vacancy rate, per point", "burnout_index": "Burnout index, per point",
    "nurses_per_1000": "Nurses per 1,000, per nurse", "doctors_per_1000": "Doctors per 1,000, per doctor",
    "beds_per_1000": "Beds per 1,000, per bed", "log_spend": "Spend per person, log",
    "excess_mortality_per_100k": "Excess deaths per 100,000",
}


def panel(d: Data) -> pd.DataFrame:
    y = d.year.copy()
    y["log_spend"] = np.log(y.health_spend_per_capita_usd)
    return y


def fixed_effects(y: pd.DataFrame, outcome: str):
    formula = f"{outcome} ~ {' + '.join(REGRESSORS)} + C(system_id) + C(year)"
    return smf.ols(formula, data=y).fit(cov_type="cluster", cov_kwds={"groups": y["country_id"]})


def coef_table(fit) -> list[dict]:
    ci = fit.conf_int(alpha=0.10)
    return [{"term": t, "label": LABELS[t], "coef": round(float(fit.params[t]), 4), "lo": round(float(ci.loc[t, 0]), 4),
             "hi": round(float(ci.loc[t, 1]), 4), "p": round(float(fit.pvalues[t]), 3)} for t in REGRESSORS]


def stability(y: pd.DataFrame, outcome: str) -> dict:
    """Refit without each country in turn; report the range of each coefficient and whether its sign ever flips."""
    rows = []
    for iso in sorted(y.iso3.unique()):
        f = fixed_effects(y[y.iso3 != iso], outcome)
        rows.append({t: f.params[t] for t in REGRESSORS})
    df = pd.DataFrame(rows)
    return {t: {"min": round(float(df[t].min()), 4), "max": round(float(df[t].max()), 4),
                "sign_stable": bool((np.sign(df[t]) == np.sign(df[t].iloc[0])).all())} for t in REGRESSORS}


def lead_lag(y: pd.DataFrame) -> list[dict]:
    y = y.sort_values(["system_id", "year"]).copy()
    for c in ["elective_wait_weeks", "burnout_index", "vacancy_rate_pct"]:
        y[f"d_{c}"] = y.groupby("system_id")[c].diff()
        y[f"next_d_{c}"] = y.groupby("system_id")[f"d_{c}"].shift(-1)
    pairs = [
        ("queue_to_burnout", "Queue change, then next year's burnout change", "d_elective_wait_weeks", "next_d_burnout_index"),
        ("burnout_to_queue", "Burnout change, then next year's queue change", "d_burnout_index", "next_d_elective_wait_weeks"),
        ("burnout_to_vacancy", "Burnout change, then next year's vacancy change", "d_burnout_index", "next_d_vacancy_rate_pct"),
        ("vacancy_to_burnout", "Vacancy change, then next year's burnout change", "d_vacancy_rate_pct", "next_d_burnout_index"),
    ]
    out = []
    for key, label, a, b in pairs:
        s = y[[a, b]].dropna()
        out.append({"key": key, "label": label, "r": round(r(s[a], s[b]), 2), "n": int(len(s))})
    return out


RECOVERY_DRIVERS = {
    "vacancy_rise": "Rise in vacancy rate, 2019 to 2024", "burnout_rise": "Rise in burnout, 2019 to 2024",
    "spend_level": "Spend per person in 2024, USD", "beds_change": "Change in beds per 1,000, 2019 to 2024",
}


def recovery_frame(d: Data) -> pd.DataFrame:
    """One row per country: the share of the 2021 backlog left in 2024 and the four candidate drivers."""
    cy = d.country_year.pivot(index="iso3", columns="year")
    W = cy.elective_wait_weeks
    return pd.DataFrame({
        "share": (W[2024] - W[2019]) / (W[2021] - W[2019]),
        "vacancy_rise": cy.vacancy_rate_pct[2024] - cy.vacancy_rate_pct[2019],
        "burnout_rise": cy.burnout_index[2024] - cy.burnout_index[2019],
        "spend_level": cy.health_spend_per_capita_usd[2024],
        "beds_change": cy.beds_per_1000[2024] - cy.beds_per_1000[2019],
    })


def recovery_drivers(d: Data) -> dict:
    """Country level: which changes since 2019 travel with the share of the 2021 backlog still present in 2024."""
    cy = d.country_year.pivot(index="iso3", columns="year")
    share = (cy.elective_wait_weeks[2024] - cy.elective_wait_weeks[2019]) / (cy.elective_wait_weeks[2021] - cy.elective_wait_weeks[2019])
    drivers = {
        "vacancy_rise": ("Rise in vacancy rate, 2019 to 2024", cy.vacancy_rate_pct[2024] - cy.vacancy_rate_pct[2019]),
        "burnout_rise": ("Rise in burnout, 2019 to 2024", cy.burnout_index[2024] - cy.burnout_index[2019]),
        "spend_level": ("Spend per person in 2024, USD", cy.health_spend_per_capita_usd[2024]),
        "beds_change": ("Change in beds per 1,000, 2019 to 2024", cy.beds_per_1000[2024] - cy.beds_per_1000[2019]),
    }
    corr = [{"key": k, "label": lab, "r": round(r(v, share), 2)} for k, (lab, v) in drivers.items()]
    points = [{"iso3": i, "share": round(float(share[i]), 3),
               **{k: round(float(v[i]), 2) for k, (_, v) in drivers.items()}} for i in share.index]
    return {"correlations": corr, "points": points}


def recruitment(d: Data) -> dict:
    """Share of practising doctors trained abroad, 2024, as levels only. The share barely moves over time
    within a country, so it is reported as context for ethical recruitment, never as a cause of recovery."""
    cy = d.country_year
    now = cy[cy.year == 2024]
    by_group = (now.assign(w=now.population_thousands).groupby("income_group")
                   .apply(lambda g: np.average(g.international_recruit_pct, weights=g.w), include_groups=False))
    by_group_simple = now.groupby("income_group").international_recruit_pct.mean()
    wide = cy.pivot(index="iso3", columns="year", values="international_recruit_pct")
    return {
        "year": 2024,
        "by_income_group": [{"group": g, "weighted": round(float(by_group[g]), 1), "mean": round(float(by_group_simple[g]), 1)} for g in by_group.index],
        "countries": sorted([{"iso3": r.iso3, "name": r.country_name, "income_group": r.income_group, "share": round(float(r.international_recruit_pct), 1)}
                             for r in now.itertuples()], key=lambda x: -x["share"]),
        "mean_abs_change_2019_2024": round(float((wide[2024] - wide[2019]).abs().mean()), 2),
    }


def build(d: Data) -> dict:
    y = panel(d)
    cols = ["elective_wait_weeks", "ed_4hr_pct", "burnout_index", "vacancy_rate_pct", "nurses_per_1000", "beds_per_1000"]
    wd = within(y, cols)
    links = {
        "burnout_wait": round(r(wd.burnout_index, wd.elective_wait_weeks), 2),
        "burnout_ed": round(r(wd.burnout_index, wd.ed_4hr_pct), 2),
        "vacancy_burnout": round(r(wd.vacancy_rate_pct, wd.burnout_index), 2),
        "vacancy_wait": round(r(wd.vacancy_rate_pct, wd.elective_wait_weeks), 2),
        "vacancy_ed": round(r(wd.vacancy_rate_pct, wd.ed_4hr_pct), 2),
        "vacancy_burnout_overall": round(r(y.vacancy_rate_pct, y.burnout_index), 2),
    }
    fe_wait, fe_ed = fixed_effects(y, "elective_wait_weeks"), fixed_effects(y, "ed_4hr_pct")
    return {
        "within_region": links,
        "lead_lag": lead_lag(y),
        "models": {
            "wait": {"outcome": "Elective wait, weeks", "n": int(fe_wait.nobs), "r2_within_note": "Region and year effects absorbed",
                     "coefficients": coef_table(fe_wait), "stability": stability(y, "elective_wait_weeks")},
            "ed": {"outcome": "ED 4 hour %", "n": int(fe_ed.nobs), "r2_within_note": "Region and year effects absorbed",
                   "coefficients": coef_table(fe_ed), "stability": stability(y, "ed_4hr_pct")},
        },
        "recovery": recovery_drivers(d),
        "recruitment": recruitment(d),
        "scatter": [{"v": round(float(a), 1), "b": round(float(b), 1), "y": int(c), "c": i, "r": code}
                    for a, b, c, i, code in y[["vacancy_rate_pct", "burnout_index", "year", "iso3", "system_code"]].itertuples(index=False)],
    }
