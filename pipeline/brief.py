"""M0 Brief baseline: every guiding item in the five analysis areas, each with a number.

"Overall" figures are means across regions (each region counts once). Country figures
are population weighted. Both are labelled in the output.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .config import NORDICS_AND_GERMANY
from .load import Data, r, within


def _slope(x: pd.Series, y: pd.Series) -> float:
    return float(np.polyfit(np.asarray(x, float), np.asarray(y, float), 1)[0])


def build(d: Data) -> dict:
    q, y, cy = d.quarter, d.year, d.country_year
    by_q = q.groupby(["date_id", "year_quarter", "pandemic_phase"], as_index=False)

    # Area 1: the pandemic shock in acute care
    icu_phase = q.groupby("pandemic_phase")["icu_occupancy_pct"].mean()
    cq = q.assign(w=q.population_thousands)
    icu_country = (cq[cq.pandemic_phase.isin(["Pre-Pandemic", "Acute Pandemic"])]
                   .groupby(["iso3", "country_name", "pandemic_phase"])
                   .apply(lambda g: np.average(g.icu_occupancy_pct, weights=g.w), include_groups=False)
                   .unstack())
    icu_country = icu_country.assign(change=icu_country["Acute Pandemic"] - icu_country["Pre-Pandemic"]).sort_values("change")

    ed_q = by_q["ed_4hr_pct"].mean()
    ed_low = ed_q.loc[ed_q.ed_4hr_pct.idxmin()]
    ed_2019 = q[q.year == 2019].ed_4hr_pct.mean()
    # worst quarter per country (population weighted country series), counted by phase
    ed_country_q = (cq.groupby(["iso3", "date_id", "year_quarter", "pandemic_phase"])
                    .apply(lambda g: np.average(g.ed_4hr_pct, weights=g.w), include_groups=False).rename("ed").reset_index())
    worst = ed_country_q.loc[ed_country_q.groupby("iso3").ed.idxmin()]
    worst_by_phase = worst.pandemic_phase.value_counts().to_dict()

    resp_q = by_q["respiratory_illness_pct"].mean()
    # Quarterly means for the replay on the front page, plus how many regions sat worse than their own baseline.
    replay = by_q[["icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks"]].mean()
    qb = q.merge(d.baselines[["system_id", "ed_4hr_pct", "elective_wait_weeks"]], on="system_id", suffixes=("", "_base"))
    qb["ed_worse"] = qb.ed_4hr_pct < qb.ed_4hr_pct_base - 1
    qb["wait_worse"] = qb.elective_wait_weeks > qb.elective_wait_weeks_base * 1.05
    worse_q = qb.groupby("date_id")[["ed_worse", "wait_worse"]].sum()
    resp_base = q[q.year.isin([2018, 2019])].respiratory_illness_pct.mean()
    resp_peak = resp_q.loc[resp_q.respiratory_illness_pct.idxmax()]
    after_peak = resp_q[(resp_q.date_id > resp_peak.date_id) & ((resp_q.respiratory_illness_pct - resp_base).abs() <= 0.1)]
    resp_return = after_peak.iloc[0].year_quarter if len(after_peak) else None
    resp_phase = q.groupby("pandemic_phase")["respiratory_illness_pct"].mean()

    # Area 2: the elective backlog
    wait_year = y.groupby("year")["elective_wait_weeks"].mean()
    w = cy.pivot(index="iso3", columns="year", values="elective_wait_weeks")
    change = (w[2021] - w[2019]).sort_values()
    med, sd = change.median(), change.std()
    similar = change[(change - med).abs() <= sd]
    nordic_q = (cq[cq.iso3.isin(NORDICS_AND_GERMANY) & (cq.year >= 2021)]
                .groupby(["iso3", "date_id", "year_quarter"])
                .apply(lambda g: np.average(g.elective_wait_weeks, weights=g.w), include_groups=False)
                .rename("wait").reset_index())
    excess_left = ((w[2024] - w[2019]) / (w[2021] - w[2019]))
    uk = y[y.iso3 == "GBR"].groupby("year")
    eu = y[y.is_eu_member].groupby("year")
    uk_wait, eu_wait = uk.elective_wait_weeks.mean(), eu.elective_wait_weeks.mean()

    # Area 3: spending
    uk_spend_year, eu_spend_year = uk.health_spend_per_capita_usd.mean(), eu.health_spend_per_capita_usd.mean()

    # Area 4: workforce
    burn_year = y.groupby("year")["burnout_index"].mean()
    vb = within(y, ["vacancy_rate_pct", "burnout_index"])
    fit = np.polyfit(y.vacancy_rate_pct, y.burnout_index, 1)
    hi = y[(y.income_group == "High income") & (y.iso3 != "GBR")].groupby("year").burnout_index.mean()
    ukb = uk.burnout_index.mean()

    # Area 5: disease trends, population weighted by WHO region
    from .load import weighted_mean
    who = weighted_mean(y, ["who_region", "year"], ["cardiovascular_prevalence_pct", "diabetes_prevalence_pct"])
    inc = weighted_mean(y[y.income_group.isin(["High income", "Low income"])], ["income_group", "year"], ["cancer_incidence_per_100k"])

    def series(s: pd.Series, nd: int = 1) -> list[dict]:
        return [{"x": (int(k) if isinstance(k, (int, np.integer)) else k), "y": round(float(v), nd)} for k, v in s.items()]

    return {
        "shock": {
            "icu_by_phase": {k: round(float(v), 1) for k, v in icu_phase.items()},
            "icu_by_country": [
                {"iso3": i, "name": n, "before": round(float(r_["Pre-Pandemic"]), 1), "acute": round(float(r_["Acute Pandemic"]), 1)}
                for (i, n), r_ in icu_country.iterrows()
            ],
            "ed_by_quarter": [{"q": r_.year_quarter, "phase": r_.pandemic_phase, "v": round(float(r_.ed_4hr_pct), 1)} for r_ in ed_q.itertuples()],
            "ed_low": {"quarter": ed_low.year_quarter, "value": round(float(ed_low.ed_4hr_pct), 1), "mean_2019": round(float(ed_2019), 1)},
            "ed_worst_quarter_by_phase": {k: int(v) for k, v in worst_by_phase.items()},
            "resp_by_quarter": [{"q": r_.year_quarter, "phase": r_.pandemic_phase, "v": round(float(r_.respiratory_illness_pct), 2)} for r_ in resp_q.itertuples()],
            "resp_by_phase": {k: round(float(v), 2) for k, v in resp_phase.items()},
            "resp_baseline": round(float(resp_base), 2),
            "resp_peak": {"quarter": resp_peak.year_quarter, "value": round(float(resp_peak.respiratory_illness_pct), 2)},
            "resp_returned": resp_return,
            "replay": [{"q": r_.year_quarter, "phase": r_.pandemic_phase, "icu": round(float(r_.icu_occupancy_pct), 2),
                        "ed": round(float(r_.ed_4hr_pct), 2), "wait": round(float(r_.elective_wait_weeks), 2),
                        "ed_worse": int(worse_q.loc[r_.date_id, "ed_worse"]), "wait_worse": int(worse_q.loc[r_.date_id, "wait_worse"])}
                       for r_ in replay.itertuples()],
        },
        "backlog": {
            "wait_by_year": series(wait_year),
            "change_2019_2021": [{"iso3": k, "change": round(float(v), 1)} for k, v in change.items()],
            "change_median": round(float(med), 2), "change_sd": round(float(sd), 2),
            "countries_similar_change": int(len(similar)), "countries_total": int(len(change)),
            "nordics_germany_quarterly": [{"iso3": r_.iso3, "q": r_.year_quarter, "v": round(float(r_.wait), 1)} for r_ in nordic_q.itertuples()],
            "excess_left_2024": {k: round(float(v), 3) for k, v in excess_left.items()},
            "uk_vs_eu": [{"year": int(k), "uk": round(float(uk_wait[k]), 1), "eu": round(float(eu_wait[k]), 1)} for k in uk_wait.index],
            "uk_2019": round(float(uk_wait[2019]), 1),
        },
        "spending": {
            "uk_mean": round(float(y[y.iso3 == "GBR"].health_spend_per_capita_usd.mean())),
            "eu_mean": round(float(y[y.is_eu_member].health_spend_per_capita_usd.mean())),
            "by_year": [{"year": int(k), "uk": round(float(uk_spend_year[k])), "eu": round(float(eu_spend_year[k]))} for k in uk_spend_year.index],
        },
        "workforce": {
            "burnout_by_year": series(burn_year),
            "burnout_peak": {"year": int(burn_year.idxmax()), "value": round(float(burn_year.max()), 1)},
            "vacancy_burnout_r": round(r(y.vacancy_rate_pct, y.burnout_index), 2),
            "vacancy_burnout_r_within": round(r(vb.vacancy_rate_pct, vb.burnout_index), 2),
            "vacancy_burnout_fit": {"slope": round(float(fit[0]), 3), "intercept": round(float(fit[1]), 2)},
            "uk_vacancy_mean": round(float(y[y.iso3 == "GBR"].vacancy_rate_pct.mean()), 1),
            "eu_vacancy_mean": round(float(y[y.is_eu_member].vacancy_rate_pct.mean()), 1),
            "vacancy_by_year": [{"year": int(k), "uk": round(float(uk.vacancy_rate_pct.mean()[k]), 1), "eu": round(float(eu.vacancy_rate_pct.mean()[k]), 1)} for k in uk_wait.index],
            "burnout_after_2022": [{"year": int(k), "uk": round(float(ukb[k]), 1), "other_high_income": round(float(hi[k]), 1)} for k in ukb.index],
        },
        "disease": {
            "cvd_by_who": [{"region": a, "year": int(b), "v": round(float(c), 2)} for a, b, c in who[["who_region", "year", "cardiovascular_prevalence_pct"]].itertuples(index=False)],
            "diabetes_by_who": [{"region": a, "year": int(b), "v": round(float(c), 2)} for a, b, c in who[["who_region", "year", "diabetes_prevalence_pct"]].itertuples(index=False)],
            "cvd_slope_per_year": {g: round(_slope(s.year, s.cardiovascular_prevalence_pct), 3) for g, s in who.groupby("who_region")},
            "diabetes_slope_per_year": {g: round(_slope(s.year, s.diabetes_prevalence_pct), 3) for g, s in who.groupby("who_region")},
            "cancer_by_income": [{"group": a, "year": int(b), "v": round(float(c), 1)} for a, b, c in inc.itertuples(index=False)],
            "cancer_slope_per_year": {g: round(_slope(s.year, s.cancer_incidence_per_100k), 2) for g, s in inc.groupby("income_group")},
        },
        "flat": {
            "los_by_year": series(y.groupby("year").avg_length_of_stay_days.mean(), 2),
            "readmission_by_year": series(y.groupby("year").readmission_30d_pct.mean(), 2),
        },
    }
