"""M1 Shock Ledger: the resilience triangle for ED 4 hour % and elective waits.

For each region and each country (population weighted series):
  baseline   = mean of 2018 Q1 to 2019 Q4
  gap        = baseline minus value for ED, value minus baseline for waits (positive is worse)
  depth      = largest gap from 2020 Q2 on; trough = the quarter it happened
  area       = sum of positive gaps 2020 Q2 to 2024 Q4 (point quarters or week quarters)
  unrecovered share = mean 2024 gap / depth
  time to recover   = quarters from trough until the gap first falls to 10% of depth
Status: recovered <= 10%, recovering <= 50%, stalled <= 100%, worse than peak > 100%.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .config import BASELINE_LAST_QUARTER, SHOCK_FIRST_QUARTER
from .load import Data

METRICS = {"ed": ("ed_4hr_pct", -1), "wait": ("elective_wait_weeks", 1)}


def status_for(share: float) -> str:
    if share <= 0.10:
        return "recovered"
    if share <= 0.50:
        return "recovering"
    if share <= 1.00:
        return "stalled"
    return "worse"


def triangle(values: np.ndarray, sign: int) -> dict:
    """values: 28 quarterly values, index 0 = 2018 Q1."""
    baseline = float(values[:BASELINE_LAST_QUARTER].mean())
    gap = sign * (values - baseline)
    post = gap[SHOCK_FIRST_QUARTER - 1:]
    t = int(np.argmax(post))
    depth = float(post[t])
    trough_idx = SHOCK_FIRST_QUARTER - 1 + t
    area = float(np.clip(post, 0, None).sum())
    gap_2024 = float(gap[-4:].mean())
    share = gap_2024 / depth if depth > 0 else 0.0
    recover = None
    if depth > 0:
        after = np.where(gap[trough_idx:] <= 0.1 * depth)[0]
        recover = int(after[0]) if len(after) else None
    return {"baseline": round(baseline, 2), "depth": round(depth, 2), "trough": trough_idx, "area": round(area, 1),
            "unrecovered": round(share, 3), "quarters_to_recover": recover, "status": status_for(share)}


def build(d: Data) -> dict:
    q = d.quarter
    quarters = d.date.sort_values("date_id").year_quarter.tolist()
    out_regions, out_countries = [], []

    for (sid, code, name, iso3), g in q.groupby(["system_id", "system_code", "system_name", "iso3"]):
        g = g.sort_values("date_id")
        row = {"id": code, "name": name, "iso3": iso3}
        for key, (col, sign) in METRICS.items():
            v = g[col].to_numpy()
            row[key] = triangle(v, sign) | {"series": np.round(v, 1).tolist()}
        out_regions.append(row)

    w = q.assign(_w=q.population_thousands)
    cq = (w.groupby(["iso3", "country_name", "income_group", "date_id"])
           .apply(lambda g: pd.Series({c: np.average(g[c], weights=g._w) for c, _ in METRICS.values()}), include_groups=False)
           .reset_index())
    for (iso3, name, inc), g in cq.groupby(["iso3", "country_name", "income_group"]):
        g = g.sort_values("date_id")
        row = {"iso3": iso3, "name": name, "income_group": inc}
        for key, (col, sign) in METRICS.items():
            v = g[col].to_numpy()
            row[key] = triangle(v, sign) | {"series": np.round(v, 2).tolist()}
        out_countries.append(row)

    # Headline region counts use 2024 against 2019 (not the 2018 to 2019 baseline), as in the brief.
    y = d.year
    ed19, ed24 = y[y.year == 2019].set_index("system_id").ed_4hr_pct, y[y.year == 2024].set_index("system_id").ed_4hr_pct
    w19, w24 = y[y.year == 2019].set_index("system_id").elective_wait_weeks, y[y.year == 2024].set_index("system_id").elective_wait_weeks
    status_counts = {k: pd.Series([c[k]["status"] for c in out_countries]).value_counts().to_dict() for k in METRICS}

    return {
        "quarters": quarters,
        "countries": out_countries,
        "regions": out_regions,
        "headline": {
            "regions_ed_within_1pt_of_2019": round(float(((ed19 - ed24) <= 1).mean()), 3),
            "regions_wait_within_5pct_of_2019": round(float((w24 <= w19 * 1.05).mean()), 3),
            "country_status_counts": status_counts,
        },
    }
