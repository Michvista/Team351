"""M3 Allostatic Load Index: accumulated strain, each region measured against its own 2018 to 2019 baseline.

  strain_wait    = (wait - base) / base          strain_icu     = (icu - base) / base
  strain_ed      = (base - ed) / base            strain_burnout = (burnout - base) / base
  strain_vacancy = (vacancy - base) / base
  yearly load = sum(weight * strain), default weights 0.2 each
  cumulative  = sum of yearly load, 2020 to 2024
Tiers come from tertiles of the 2024 load across regions.
The index is linear in the weights, so the app can reweight from the stored components.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .load import Data, weighted_mean

COMPONENTS = {
    "wait": ("elective_wait_weeks", 1), "ed": ("ed_4hr_pct", -1), "icu": ("icu_occupancy_pct", 1),
    "burnout": ("burnout_index", 1), "vacancy": ("vacancy_rate_pct", 1),
}
LABELS = {"wait": "Elective wait", "ed": "ED shortfall", "icu": "ICU occupancy", "burnout": "Burnout", "vacancy": "Vacancy"}
DEFAULT_W = {k: 0.2 for k in COMPONENTS}


def strains(d: Data) -> pd.DataFrame:
    y = d.year.merge(d.baselines, on="system_id", suffixes=("", "_base"))
    out = y[["system_id", "system_code", "system_name", "iso3", "country_name", "year", "population_thousands"]].copy()
    for k, (col, sign) in COMPONENTS.items():
        out[k] = sign * (y[col] - y[f"{col}_base"]) / y[f"{col}_base"]
    return out


def score(df: pd.DataFrame, w: dict[str, float]) -> pd.Series:
    return sum(df[k] * w[k] for k in COMPONENTS)


def build(d: Data) -> dict:
    s = strains(d)
    s["load"] = score(s, DEFAULT_W)
    post = s[s.year >= 2020]
    cum = post.groupby("system_id")[list(COMPONENTS)].sum()
    now = s[s.year == 2024].set_index("system_id")
    t1, t2 = np.quantile(now.load, [1 / 3, 2 / 3])

    def tier(v: float) -> str:
        return "high" if v > t2 else "elevated" if v > t1 else "contained"

    # Country components: population weighted means of region strains.
    cs = weighted_mean(s, ["iso3", "year"], list(COMPONENTS))
    names = d.country.set_index("iso3").country_name
    countries = []
    for iso, g in cs.groupby("iso3"):
        g = g.sort_values("year")
        now_c = g[g.year == 2024].iloc[0]
        cum_c = g[g.year >= 2020][list(COMPONENTS)].sum()
        load_now = float(sum(now_c[k] * DEFAULT_W[k] for k in COMPONENTS))
        countries.append({
            "iso3": iso, "name": names[iso],
            "now": {k: round(float(now_c[k]), 4) for k in COMPONENTS},
            "cumulative": {k: round(float(cum_c[k]), 4) for k in COMPONENTS},
            "yearly": [{"year": int(r.year), **{k: round(float(getattr(r, k)), 4) for k in COMPONENTS}} for r in g.itertuples()],
            "load": round(load_now, 4), "tier": tier(load_now),
        })

    regions = [{
        "id": r.system_code, "name": r.system_name, "iso3": r.iso3,
        "now": {k: round(float(getattr(r, k)), 4) for k in COMPONENTS},
        "cumulative": {k: round(float(cum.loc[sid, k]), 4) for k in COMPONENTS},
        "load": round(float(r.load), 4), "tier": tier(float(r.load)),
    } for sid, r in now.iterrows()]

    return {
        "components": [{"key": k, "label": LABELS[k]} for k in COMPONENTS],
        "default_weights": DEFAULT_W,
        "tier_thresholds": {"elevated_above": round(float(t1), 4), "high_above": round(float(t2), 4)},
        "countries": sorted(countries, key=lambda c: -c["load"]),
        "regions": sorted(regions, key=lambda c: -c["load"]),
        "sensitivity": sensitivity(cs),
    }


def sensitivity(cs: pd.DataFrame) -> dict:
    """Move each weight by plus or minus 0.1 (others unchanged) and record how far the top five countries move."""
    now = cs[cs.year == 2024].set_index("iso3")
    base_rank = score(now, DEFAULT_W).rank(ascending=False)
    top5 = base_rank.nsmallest(5).index
    worst = 0
    for k in COMPONENTS:
        for delta in (-0.1, 0.1):
            w = DEFAULT_W | {k: DEFAULT_W[k] + delta}
            rk = score(now, w).rank(ascending=False)
            worst = max(worst, int((rk[top5] - base_rank[top5]).abs().max()))
    return {"top5": list(top5), "max_rank_shift": worst, "passes": worst <= 2}
