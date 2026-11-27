"""M4 Efficiency Frontier: Data Envelopment Analysis, input oriented, variable returns to scale (BCC).

For each country o:  min theta
  s.t.  sum_j lambda_j x_ij <= theta x_io   (inputs)
        sum_j lambda_j y_rj >= y_ro         (outputs)
        sum_j lambda_j = 1, lambda >= 0
A second stage maximises the remaining slacks at the optimal theta. Solved with scipy linprog.
Inputs: spend per person, doctors, nurses and beds per 1,000.
Outputs: ED 4 hour %, 1 / elective wait and 100 minus readmission %, combined into one output score
(each divided by its best value, then averaged). With three separate outputs, half the countries sat on
the frontier (16 of 32), because any country best on one ratio scores 1. One combined output
separates them and matches the scatter shown in the app.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
from scipy.optimize import linprog

from .load import Data, r

INPUTS = ["health_spend_per_capita_usd", "doctors_per_1000", "nurses_per_1000", "beds_per_1000"]
INPUT_LABELS = {"health_spend_per_capita_usd": "Spend per person, USD", "doctors_per_1000": "Doctors per 1,000",
                "nurses_per_1000": "Nurses per 1,000", "beds_per_1000": "Beds per 1,000"}


def outputs(df: pd.DataFrame) -> np.ndarray:
    return np.column_stack([df.ed_4hr_pct, 1 / df.elective_wait_weeks, 100 - df.readmission_30d_pct])


def dea(X: np.ndarray, Y: np.ndarray) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Return theta (n,), lambdas (n, n) and input slacks (n, m)."""
    n, m = X.shape
    s = Y.shape[1]
    thetas, lambdas, slacks = np.zeros(n), np.zeros((n, n)), np.zeros((n, m))
    for o in range(n):
        # stage 1: variables [theta, lambda_1..n]
        c = np.r_[1.0, np.zeros(n)]
        A_in = np.c_[-X[o][:, None], X.T]
        A_out = np.c_[np.zeros((s, 1)), -Y.T]
        res = linprog(c, A_ub=np.r_[A_in, A_out], b_ub=np.r_[np.zeros(m), -Y[o]],
                      A_eq=np.r_[0.0, np.ones(n)][None, :], b_eq=[1.0], bounds=[(0, None)] * (n + 1), method="highs")
        theta = res.x[0]
        # stage 2: variables [lambda, s_in (m), s_out (s)], maximise slacks at fixed theta (scaled by input size)
        scale = np.r_[1 / X[o], 1 / np.maximum(Y[o], 1e-9)]
        c2 = np.r_[np.zeros(n), -scale]
        A_eq = np.r_[np.c_[X.T, np.eye(m), np.zeros((m, s))], np.c_[Y.T, np.zeros((s, m)), -np.eye(s)], np.r_[np.ones(n), np.zeros(m + s)][None, :]]
        b_eq = np.r_[theta * X[o], Y[o], 1.0]
        res2 = linprog(c2, A_eq=A_eq, b_eq=b_eq, bounds=[(0, None)] * (n + m + s), method="highs")
        lam = res2.x[:n] if res2.success else res.x[1:]
        thetas[o], lambdas[o] = theta, lam
        slacks[o] = (1 - theta) * X[o] + (res2.x[n:n + m] if res2.success else 0)
    return np.clip(thetas, 0, 1), lambdas, slacks


def output_score(df: pd.DataFrame) -> np.ndarray:
    """Combined output for the scatter: each output divided by its best value, then averaged (0 to 1)."""
    Y = outputs(df)
    return (Y / Y.max(axis=0)).mean(axis=1)


def upper_hull(x: np.ndarray, y: np.ndarray) -> list[dict]:
    """The VRS frontier in one input, one output: the rising, concave upper envelope from the cheapest system."""
    pts = sorted(zip(x, y))
    hull: list[tuple[float, float]] = []
    for p in pts:
        if hull and p[1] <= hull[-1][1]:
            continue
        while len(hull) >= 2:
            (x1, y1), (x2, y2) = hull[-2], hull[-1]
            if (y2 - y1) * (p[0] - x1) <= (p[1] - y1) * (x2 - x1):
                hull.pop()
            else:
                break
        hull.append(p)
    return [{"x": round(float(a), 1), "y": round(float(b), 4)} for a, b in hull]


def run(df: pd.DataFrame, inputs: list[str] = INPUTS, scale: pd.DataFrame | None = None) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    """Score is always scaled against the best values in `scale` (default: df itself) so groups share one yardstick."""
    ref = outputs(df if scale is None else scale).max(axis=0)
    Y = (outputs(df) / ref).mean(axis=1)[:, None]
    return dea(df[inputs].to_numpy(float), Y)


def build(d: Data) -> dict:
    cy = d.country_year
    now = cy[cy.year == 2024].reset_index(drop=True)
    theta, lam, slack = run(now)
    within = np.zeros(len(now))
    within_peers: dict[int, list[str]] = {}
    for g, idx in now.groupby("income_group").groups.items():
        idx = list(idx)
        t, l, _ = run(now.loc[idx], scale=now)
        within[idx] = t
        for k, i in enumerate(idx):
            within_peers[i] = [now.iso3[idx[j]] for j in np.where(l[k] > 1e-6)[0] if idx[j] != i]
    score = output_score(now)

    countries = []
    for i, row in now.iterrows():
        countries.append({
            "iso3": row.iso3, "name": row.country_name, "income_group": row.income_group,
            "score": round(float(theta[i]), 3), "score_within": round(float(within[i]), 3),
            "peers": [now.iso3[j] for j in np.where(lam[i] > 1e-6)[0] if j != i],
            "peers_within": within_peers[i],
            "spend": round(float(row.health_spend_per_capita_usd)), "output_score": round(float(score[i]), 4),
            "inputs": {k: round(float(row[k]), 2) for k in INPUTS},
            "slack": {k: round(float(slack[i, j]), 2) for j, k in enumerate(INPUTS)},
        })

    # Robustness: drop one input at a time and compare scores.
    robust = []
    for k in INPUTS:
        t, _, _ = run(now, [c for c in INPUTS if c != k])
        robust.append({"dropped": INPUT_LABELS[k], "r": round(r(t, theta), 2), "efficient": int((t > 0.999).sum())})

    trend = []
    for yr, g in cy.groupby("year"):
        t, _, _ = run(g.reset_index(drop=True))
        trend.append({"year": int(yr), "mean": round(float(t.mean()), 3), "efficient": int((t > 0.999).sum())})

    groups = {}
    for g, sub in now.groupby("income_group"):
        groups[g] = upper_hull(sub.health_spend_per_capita_usd.to_numpy(), score[sub.index])

    return {
        "year": 2024, "inputs": [{"key": k, "label": INPUT_LABELS[k]} for k in INPUTS],
        "countries": sorted(countries, key=lambda c: -c["score"]),
        "frontier_global": upper_hull(now.health_spend_per_capita_usd.to_numpy(), score),
        "frontier_within": groups,
        "efficient_global": int((theta > 0.999).sum()), "efficient_within": int((within > 0.999).sum()),
        "efficient_global_three_outputs": int((dea(now[INPUTS].to_numpy(float), outputs(now))[0] > 0.999).sum()),
        "robustness": robust, "trend": trend,
    }
