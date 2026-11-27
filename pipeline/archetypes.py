"""M7 Archetypes: which systems behave alike, so one prescription fits each group.

Country features (standardised): cumulative load, unrecovered wait share, ED gap in 2024,
DEA score, log spend, burnout change since 2019, vacancy change since 2019.
KMeans for k = 3 to 6. Silhouette scores are close (about 0.21 to 0.25, a weak structure at every k),
so k is fixed at 4: the highest k at which each group still reads as one plain sentence. At k = 3 the
fully recovered Nordics and Germany are merged with fifteen slower systems. Names and prescriptions are written from
each group's profile (see NAMING below) and are reviewed by the team before the pitch.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
from sklearn.preprocessing import StandardScaler

from .config import SEED
from .load import Data

CHOSEN_K = 4

FEATURES = {
    "cumulative_load": "Accumulated strain, 2020 to 2024",
    "wait_unrecovered": "Share of wait shock still present",
    "ed_gap": "ED points below baseline, 2024",
    "efficiency": "Efficiency score",
    "log_spend": "Spend per person (log)",
    "burnout_change": "Burnout change since 2019",
    "vacancy_change": "Vacancy change since 2019",
}


def features(d: Data, ledger: dict, load: dict, frontier: dict) -> pd.DataFrame:
    cy = d.country_year.pivot(index="iso3", columns="year")
    rows = {}
    led = {c["iso3"]: c for c in ledger["countries"]}
    ld = {c["iso3"]: c for c in load["countries"]}
    fr = {c["iso3"]: c for c in frontier["countries"]}
    for iso in cy.index:
        rows[iso] = {
            "cumulative_load": sum(0.2 * v for v in ld[iso]["cumulative"].values()),
            "wait_unrecovered": led[iso]["wait"]["unrecovered"],
            "ed_gap": led[iso]["ed"]["baseline"] - float(np.mean(led[iso]["ed"]["series"][-4:])),
            "efficiency": fr[iso]["score"],
            "log_spend": float(np.log(cy.health_spend_per_capita_usd[2024][iso])),
            "burnout_change": float(cy.burnout_index[2024][iso] - cy.burnout_index[2019][iso]),
            "vacancy_change": float(cy.vacancy_rate_pct[2024][iso] - cy.vacancy_rate_pct[2019][iso]),
        }
    return pd.DataFrame.from_dict(rows, orient="index")


def name_group(profile: pd.Series) -> tuple[str, str]:
    """Plain names from the standardised profile. The rule: the strongest signal names the group."""
    if profile.wait_unrecovered > 1.0 or profile.cumulative_load > 1.0:
        return ("Stuck in the loop", "Stabilise the workforce first: refill vacant posts and cut burnout before adding beds.")
    if profile.log_spend < -0.5:
        return ("Lean and stretched", "Protect scarce staff and target avoidable readmissions; new spend goes to people, not buildings.")
    if profile.efficiency < -0.5:
        return ("High cost, slow return", "Recover avoidable bed days and release idle beds before buying more.")
    if profile.wait_unrecovered < -0.5:
        return ("Bounced back", "Keep doing what worked; share the staffing model with peers.")
    return ("Recovering slowly", "Clear the remaining queue by retaining staff and recovering avoidable bed days.")


def build(d: Data, ledger: dict, load: dict, frontier: dict) -> dict:
    X = features(d, ledger, load, frontier)
    Z = StandardScaler().fit_transform(X)
    scores = {}
    fits = {}
    for k in range(3, 7):
        km = KMeans(n_clusters=k, n_init=50, random_state=SEED).fit(Z)
        scores[k] = float(silhouette_score(Z, km.labels_))
        fits[k] = km
    k = CHOSEN_K
    labels = fits[k].labels_
    Zdf = pd.DataFrame(Z, index=X.index, columns=X.columns)
    groups = []
    names_used: dict[str, int] = {}
    for g in range(k):
        members = X.index[labels == g].tolist()
        prof = Zdf.loc[members].mean()
        name, rx = name_group(prof)
        names_used[name] = names_used.get(name, 0) + 1
        if names_used[name] > 1:
            name = f"{name} {names_used[name]}"
        groups.append({
            "id": int(g), "name": name, "prescription": rx, "members": sorted(members),
            "profile": {f: round(float(prof[f]), 2) for f in FEATURES},
            "means": {f: round(float(X.loc[members, f].mean()), 3) for f in FEATURES},
        })
    return {
        "k": k, "silhouette": {str(kk): round(v, 3) for kk, v in scores.items()},
        "features": [{"key": f, "label": lab} for f, lab in FEATURES.items()],
        "groups": sorted(groups, key=lambda g: -g["profile"]["cumulative_load"]),
        "countries": {iso: int(labels[i]) for i, iso in enumerate(X.index)},
    }
