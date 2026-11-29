"""Is the finding real? Five checks on the claim that recovery travelled with the workforce.

All checks use a fixed seed, so every number is reproducible.
  a) Permutation: shuffle each driver across the 32 countries 1,000 times and count how often a shuffled
     correlation with the backlog left in 2024 is at least as strong as the real one. That share is a p value.
  b) Bootstrap: resample the 32 countries with replacement 2,000 times for a 95% interval on each correlation.
  c) Direction: inside regions, this year's change in waits against next year's change in burnout (0.46),
     and the reverse order (0.18). Regions are resampled 2,000 times for a 95% interval on the difference.
  d) Leave one country out: the vacancy correlation recomputed 32 times, each time without one country.
  e) Placebo: the same permutation and bootstrap for spend and beds, which should not pass.
The data is synthetic, so passing shows the pattern is consistent and not driven by one country or by chance.
It cannot prove cause.
"""
from __future__ import annotations

import numpy as np
import pandas as pd

from .config import SEED
from .load import Data
from .loop import RECOVERY_DRIVERS, panel, recovery_frame

N_PERM = 1000
N_BOOT = 2000


def corr(a: np.ndarray, b: np.ndarray) -> float:
    return float(np.corrcoef(a, b)[0, 1])


def permutation(x: np.ndarray, y: np.ndarray, rng: np.random.Generator) -> dict:
    real = corr(x, y)
    null = np.array([corr(rng.permutation(x), y) for _ in range(N_PERM)])
    as_strong = int((np.abs(null) >= abs(real)).sum())          # two sided: as strong in either direction
    same_side = int((null >= real).sum() if real >= 0 else (null <= real).sum())
    hist, edges = np.histogram(null, bins=24, range=(-0.8, 0.8))
    return {"r": round(real, 3), "p_two_sided": round((as_strong + 1) / (N_PERM + 1), 4),
            "p_one_sided": round((same_side + 1) / (N_PERM + 1), 4), "as_strong": as_strong, "n": N_PERM,
            "null_hist": [int(h) for h in hist], "null_edges": [round(float(e), 3) for e in edges]}


def bootstrap(x: np.ndarray, y: np.ndarray, rng: np.random.Generator) -> dict:
    n = len(x)
    vals = []
    for _ in range(N_BOOT):
        i = rng.integers(0, n, n)
        if np.std(x[i]) > 0 and np.std(y[i]) > 0:
            vals.append(corr(x[i], y[i]))
    lo, hi = np.percentile(vals, [2.5, 97.5])
    return {"lo": round(float(lo), 3), "hi": round(float(hi), 3), "excludes_zero": bool(lo > 0 or hi < 0), "n": N_BOOT}


def direction(d: Data, rng: np.random.Generator) -> dict:
    y = panel(d).sort_values(["system_id", "year"]).copy()
    for c in ["elective_wait_weeks", "burnout_index"]:
        y[f"d_{c}"] = y.groupby("system_id")[c].diff()
        y[f"next_d_{c}"] = y.groupby("system_id")[f"d_{c}"].shift(-1)
    pairs = y[["system_id", "d_elective_wait_weeks", "next_d_burnout_index", "d_burnout_index", "next_d_elective_wait_weeks"]].dropna()
    groups = {k: g.to_numpy()[:, 1:] for k, g in pairs.groupby("system_id")}
    ids = np.array(sorted(groups))

    def both(rows: np.ndarray) -> tuple[float, float]:
        return corr(rows[:, 0], rows[:, 1]), corr(rows[:, 2], rows[:, 3])

    q2b, b2q = both(pairs.to_numpy()[:, 1:])
    diffs = []
    for _ in range(N_BOOT):
        rows = np.vstack([groups[k] for k in rng.choice(ids, len(ids), replace=True)])
        a, b = both(rows)
        diffs.append(a - b)
    lo, hi = np.percentile(diffs, [2.5, 97.5])
    return {"waits_then_burnout": round(q2b, 3), "burnout_then_waits": round(b2q, 3), "difference": round(q2b - b2q, 3),
            "lo": round(float(lo), 3), "hi": round(float(hi), 3), "excludes_zero": bool(lo > 0 or hi < 0),
            "pairs": int(len(pairs)), "regions": int(len(ids)), "n": N_BOOT}


def leave_one_out(f: pd.DataFrame, names: dict) -> dict:
    rows = [{"iso3": iso, "name": names[iso], "r": round(corr(f.drop(iso).vacancy_rise.to_numpy(), f.drop(iso).share.to_numpy()), 3)}
            for iso in f.index]
    lo, hi = min(rows, key=lambda x: x["r"]), max(rows, key=lambda x: x["r"])
    return {"min": lo["r"], "min_without": lo["name"], "max": hi["r"], "max_without": hi["name"], "all_positive": all(x["r"] > 0 for x in rows), "rows": rows}


def build(d: Data) -> dict:
    rng = np.random.default_rng(SEED)
    f = recovery_frame(d)
    names = d.country.set_index("iso3").country_name.to_dict()
    y = f.share.to_numpy()
    checks = []
    for key, label in RECOVERY_DRIVERS.items():
        x = f[key].to_numpy()
        checks.append({"key": key, "label": label, "placebo": key in ("spend_level", "beds_change"),
                       "permutation": permutation(x, y, rng), "bootstrap": bootstrap(x, y, rng)})
    return {"countries": int(len(f)), "seed": SEED, "checks": checks, "direction": direction(d, rng),
            "leave_one_out": leave_one_out(f, names)}
