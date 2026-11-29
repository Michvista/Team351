"""M6 Early Warning: which regions are most likely to see waits rise or ED performance fall next year.

Each row is a region in year t. The model predicts the CHANGE to year t + 1 (next minus current);
the forecast is the current value plus that change. Predicting change, rather than the level,
stops the model relearning each region's level and lets it focus on movement.
Features: this year's wait, ED, ICU, burnout and vacancy; their one year changes; each one's gap
from the region's own 2018 to 2019 baseline (regions far from normal tend to drift back); nurses,
doctors, beds, log spend; income group and healthcare model (one hot).
Two validation designs, both compared on mean absolute error with persistence (next year equals
this year), a linear model and gradient boosting:
  expanding window: train on targets up to 2023, test on 2024 (the standard design for time series)
  fixed split:      train on targets 2020 to 2022, test on 2023 and 2024 (all training years are shock years)
The boosted model is refit on every year and forecasts 2025. SHAP values explain each forecast.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
import shap
from sklearn.compose import make_column_transformer
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import RidgeCV
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

from .config import SEED
from .load import Data

LEVELS = ["elective_wait_weeks", "ed_4hr_pct", "icu_occupancy_pct", "burnout_index", "vacancy_rate_pct"]
STATIC = ["nurses_per_1000", "doctors_per_1000", "beds_per_1000", "log_spend"]
CATS = ["income_group", "healthcare_model"]
NUMERIC = LEVELS + [f"d_{c}" for c in LEVELS] + [f"gap_{c}" for c in LEVELS] + STATIC
FEATURES: list[str] = []  # numeric features plus one hot columns, filled in by frame()
GROUP: dict[str, str] = {}  # model column -> the feature it explains (one hot columns fold back to their category)
TARGETS = {"wait": "elective_wait_weeks", "ed": "ed_4hr_pct"}
DESIGNS = {
    "expanding": {"label": "Expanding window", "train_max": 2023, "test": [2024], "train_text": "2020 to 2023", "test_text": "2024"},
    "fixed": {"label": "Fixed split", "train_max": 2022, "test": [2023, 2024], "train_text": "2020 to 2022", "test_text": "2023 and 2024"},
}
PRIMARY = "expanding"
NAMES = {
    "elective_wait_weeks": "Elective wait now", "ed_4hr_pct": "ED 4 hour % now", "icu_occupancy_pct": "ICU occupancy now",
    "burnout_index": "Burnout now", "vacancy_rate_pct": "Vacancy rate now",
    "d_elective_wait_weeks": "Change in wait this year", "d_ed_4hr_pct": "Change in ED this year",
    "d_icu_occupancy_pct": "Change in ICU this year", "d_burnout_index": "Change in burnout this year",
    "d_vacancy_rate_pct": "Change in vacancies this year",
    "gap_elective_wait_weeks": "Wait above its own baseline", "gap_ed_4hr_pct": "ED against its own baseline",
    "gap_icu_occupancy_pct": "ICU against its own baseline", "gap_burnout_index": "Burnout above its own baseline",
    "gap_vacancy_rate_pct": "Vacancies above their own baseline",
    "nurses_per_1000": "Nurses per 1,000", "doctors_per_1000": "Doctors per 1,000", "beds_per_1000": "Beds per 1,000",
    "log_spend": "Spend per person", "income_group": "Income group", "healthcare_model": "Healthcare model",
}


def plain_reason(feature: str, r) -> str:
    """One plain clause for a region's top driver. Directions come from the region's own values."""
    def above(v: float, unit: str, what: str, noun: str, big: float) -> str:
        if v > 0:
            return f"{noun} is still {'well ' if v >= big else ''}above its own level before the pandemic"
        return f"{noun} is now below its own level before the pandemic, and such regions tend to drift back"
    v = getattr(r, feature)
    m = {
        "gap_elective_wait_weeks": lambda: above(v, "weeks", "wait", "its wait", 2),
        "gap_ed_4hr_pct": lambda: (f"its ED performance is still {'well ' if v <= -5 else ''}below its own level before the pandemic" if v < 0
                                   else "its ED performance is above its own level before the pandemic, and such regions tend to drift back"),
        "gap_icu_occupancy_pct": lambda: above(v, "points", "icu", "its intensive care use", 3),
        "gap_burnout_index": lambda: above(v, "points", "burnout", "staff burnout", 5),
        "gap_vacancy_rate_pct": lambda: above(v, "points", "vacancy", "its vacancy rate", 2),
        "elective_wait_weeks": lambda: f"its wait is already {v:.1f} weeks",
        "ed_4hr_pct": lambda: f"only {v:.1f}% of its ED patients are seen within four hours",
        "icu_occupancy_pct": lambda: f"its intensive care beds are {v:.1f}% full",
        "burnout_index": lambda: f"staff burnout stands at {v:.1f} on the index",
        "vacancy_rate_pct": lambda: f"{v:.1f}% of its funded posts are empty",
        "d_elective_wait_weeks": lambda: f"its wait {'rose' if v > 0 else 'fell'} by {abs(v):.1f} weeks this year",
        "d_ed_4hr_pct": lambda: f"its ED performance {'rose' if v > 0 else 'fell'} by {abs(v):.1f} points this year",
        "d_icu_occupancy_pct": lambda: f"its intensive care use {'rose' if v > 0 else 'fell'} by {abs(v):.1f} points this year",
        "d_burnout_index": lambda: f"staff burnout {'rose' if v > 0 else 'fell'} by {abs(v):.1f} points this year",
        "d_vacancy_rate_pct": lambda: f"its vacancy rate {'rose' if v > 0 else 'fell'} by {abs(v):.1f} points this year",
        "nurses_per_1000": lambda: f"its nurse staffing is {v:.1f} per 1,000 people",
        "doctors_per_1000": lambda: f"its doctor staffing is {v:.1f} per 1,000 people",
        "beds_per_1000": lambda: f"its bed supply is {v:.1f} per 1,000 people",
        "log_spend": lambda: f"its spending is {np.exp(v):,.0f} USD per person",
        "income_group": lambda: "systems in its income group have tended to move this way",
        "healthcare_model": lambda: "systems funded the same way have tended to move this way",
    }
    return m[feature]()


def frame(d: Data) -> pd.DataFrame:
    y = d.year.sort_values(["system_id", "year"]).merge(d.baselines[["system_id", *LEVELS]], on="system_id", suffixes=("", "_base"))
    y["log_spend"] = np.log(y.health_spend_per_capita_usd)
    for c in LEVELS:
        y[f"d_{c}"] = y.groupby("system_id")[c].diff()
        y[f"gap_{c}"] = y[c] - y[f"{c}_base"]
    for k, c in TARGETS.items():
        y[f"target_{k}"] = y.groupby("system_id")[c].shift(-1)
        y[f"delta_{k}"] = y[f"target_{k}"] - y[c]
    # One hot categories. Native categorical splits are not read correctly by the SHAP tree explainer,
    # so explanations would not add up to the forecast; plain 0/1 columns keep SHAP exact.
    dummies = pd.get_dummies(y[CATS], prefix=CATS, dtype=float)
    y = pd.concat([y, dummies], axis=1)
    FEATURES[:] = NUMERIC + list(dummies.columns)
    GROUP.clear()
    GROUP.update({f: f for f in NUMERIC} | {c: next(k for k in CATS if c.startswith(k + "_")) for c in dummies.columns})
    return y[y.year >= 2019]


def boosted() -> HistGradientBoostingRegressor:
    return HistGradientBoostingRegressor(max_iter=300, learning_rate=0.05, max_depth=4, min_samples_leaf=20,
                                         l2_regularization=1.0, random_state=SEED)


def linear():
    pre = make_column_transformer((StandardScaler(), NUMERIC), remainder="passthrough")
    return make_pipeline(pre, RidgeCV(alphas=np.logspace(-2, 3, 20)))


def split(df: pd.DataFrame, key: str, design: str) -> tuple[pd.DataFrame, pd.DataFrame]:
    data = df.dropna(subset=[f"target_{key}"])
    cfg = DESIGNS[design]
    return data[data.year + 1 <= cfg["train_max"]], data[(data.year + 1).isin(cfg["test"])]


def evaluate(df: pd.DataFrame, key: str, design: str) -> dict:
    """Fit on the training targets' change, forecast = current + predicted change, score on the levels."""
    train, test = split(df, key, design)
    target, cur, delta = f"target_{key}", TARGETS[key], f"delta_{key}"
    lin = linear().fit(train[FEATURES], train[delta])
    gb = boosted().fit(train[FEATURES], train[delta])
    pred = test[cur] + gb.predict(test[FEATURES])
    mae = {"persistence": mean_absolute_error(test[target], test[cur]),
           "linear": mean_absolute_error(test[target], test[cur] + lin.predict(test[FEATURES])),
           "boosted": mean_absolute_error(test[target], pred)}
    out = {"label": DESIGNS[design]["label"], "train_targets": DESIGNS[design]["train_text"], "test_targets": DESIGNS[design]["test_text"],
           "train_rows": int(len(train)), "test_rows": int(len(test)),
           "mae": {k: round(float(v), 3) for k, v in mae.items()}, "best": min(mae, key=mae.get),
           "beats_persistence": bool(mae["boosted"] < mae["persistence"]),
           "improvement_vs_persistence": round(float(1 - mae["boosted"] / mae["persistence"]), 3)}
    if 2024 in DESIGNS[design]["test"]:
        last = test[test.year + 1 == 2024]
        out["holdout_2024"] = [{"id": r.system_code, "actual": round(float(a), 2), "persistence": round(float(p_), 2), "model": round(float(m), 2)}
                               for r, a, p_, m in zip(last.itertuples(), last[target], last[cur], last[cur] + gb.predict(last[FEATURES]))]
    return out


def build(d: Data) -> dict:
    df = frame(d)
    now = df[df.year == 2024].copy()
    cards, forecasts, importance, checks = {}, {}, {}, {}
    for key in TARGETS:
        designs = {name: evaluate(df, key, name) for name in DESIGNS}
        primary = designs[PRIMARY]
        cards[key] = {**{k: v for k, v in primary.items() if k != "label"}, "designs": [designs[n] for n in DESIGNS]}
        train = df.dropna(subset=[f"target_{key}"])
        model = boosted().fit(train[FEATURES], train[f"delta_{key}"])
        delta_pred = model.predict(now[FEATURES])
        pred = now[TARGETS[key]].to_numpy() + delta_pred
        explainer = shap.TreeExplainer(model)
        sv = explainer.shap_values(now[FEATURES])
        # Checks the app shows: SHAP values add up to each forecast, training never sees a test year,
        # and refitting with the same seed gives the same forecasts.
        base = float(np.ravel(explainer.expected_value)[0])
        # SHAP explains the predicted change, so expected value plus SHAP must equal the change exactly.
        additivity = float(np.max(np.abs(base + sv.sum(axis=1) - delta_pred)))
        tr, te = split(df, key, PRIMARY)
        refit = boosted().fit(train[FEATURES], train[f"delta_{key}"]).predict(now[FEATURES])
        checks[key] = {
            "shap_additivity_max_error": round(additivity, 6),
            "train_target_years": sorted({int(y) + 1 for y in tr.year}),
            "test_target_years": sorted({int(y) + 1 for y in te.year}),
            "no_overlap": bool(tr.year.max() + 1 < te.year.min() + 1),
            "deterministic": bool(np.allclose(refit, delta_pred)),
            "forecasts_finite": bool(np.isfinite(pred).all()),
            "expected_value": round(base, 3),
        }
        # Fold one hot columns back into their category: a feature's SHAP value is the sum over its columns.
        feats = list(dict.fromkeys(GROUP[f] for f in FEATURES))
        fold = np.zeros((len(FEATURES), len(feats)))
        for i, f in enumerate(FEATURES):
            fold[i, feats.index(GROUP[f])] = 1
        sv = sv @ fold
        importance[key] = sorted(({"feature": NAMES[f], "value": round(float(v), 3)}
                                  for f, v in zip(feats, np.abs(sv).mean(axis=0))), key=lambda x: -x["value"])
        # A driver pushes towards trouble: up for waits, down for ED.
        risk_sign = 1 if key == "wait" else -1
        forecasts[key] = (pred, sv * risk_sign)

    FEATS = list(dict.fromkeys(GROUP[f] for f in FEATURES))
    wait_pred, wait_sv = forecasts["wait"]
    ed_pred, ed_sv = forecasts["ed"]
    now["wait_2025"], now["ed_2025"] = wait_pred, ed_pred
    now["wait_change"] = (wait_pred - now.elective_wait_weeks) / now.elective_wait_weeks
    now["ed_change"] = ed_pred - now.ed_4hr_pct
    # Risk rank: average of the two ranks (worse wait rise and worse ED fall rank first).
    now["risk"] = (now.wait_change.rank(ascending=False) + now.ed_change.rank(ascending=True)) / 2
    now = now.reset_index(drop=True)
    now["risk_rank"] = now.risk.rank(method="first").astype(int)

    def drivers(i: int) -> list[dict]:
        combined = wait_sv[i] / max(now.elective_wait_weeks.std(), 1e-9) + ed_sv[i] / max(now.ed_4hr_pct.std(), 1e-9)
        top = np.argsort(-combined)[:3]
        return [{"feature": NAMES[FEATS[j]], "push": round(float(combined[j]), 3)} for j in top if combined[j] > 0]

    def top_driver(svs: np.ndarray, i: int) -> str | None:
        j = int(np.argmax(svs[i]))
        return FEATS[j] if svs[i][j] > 0 else None

    def entry(i: int, r, key: str, svs: np.ndarray) -> dict:
        cur, nxt = (r.elective_wait_weeks, r.wait_2025) if key == "wait" else (r.ed_4hr_pct, r.ed_2025)
        f = top_driver(svs, i)
        return {"id": r.system_code, "name": r.system_name, "iso3": r.iso3,
                "now": round(float(cur), 2), "next": round(float(nxt), 2), "change": round(float(nxt - cur), 2),
                "driver": NAMES[f] if f else None,
                "sentence": f"Mainly because {plain_reason(f, r)}." if f else "No single input stands out."}

    rows = list(now.iterrows())
    wait_rise = sorted((entry(i, r, "wait", wait_sv) for i, r in rows if r.wait_2025 > r.elective_wait_weeks), key=lambda e: -e["change"])
    ed_fall = sorted((entry(i, r, "ed", ed_sv) for i, r in rows if r.ed_2025 < r.ed_4hr_pct), key=lambda e: e["change"])
    watch = {"year": 2025, "wait_rise": wait_rise, "ed_fall": ed_fall}

    regions = [{
        "id": r.system_code, "name": r.system_name, "iso3": r.iso3, "rank": int(r.risk_rank),
        "wait_2024": round(float(r.elective_wait_weeks), 1), "wait_2025": round(float(r.wait_2025), 1),
        "ed_2024": round(float(r.ed_4hr_pct), 1), "ed_2025": round(float(r.ed_2025), 1),
        "drivers": drivers(i),
    } for i, r in now.iterrows()]

    return {
        "model_card": {
            "model": "HistGradientBoostingRegressor (scikit learn), one per target, predicting next year's change",
            "rows": "Region by year; features in year t, target is the change to year t + 1",
            "features": [NAMES[f] for f in dict.fromkeys(GROUP[f] for f in FEATURES)],
            "validation": "Expanding window: train on targets up to 2023, test on 2024. The fixed split (train 2020 to 2022, test 2023 and 2024) is reported alongside.",
            "wait": cards["wait"], "ed": cards["ed"],
            "explain": "SHAP values from the tree explainer, explaining the predicted change. A positive push moves a region towards trouble.",
            "seed": SEED,
        },
        "importance": importance,
        "checks": checks,
        "regions": sorted(regions, key=lambda r: r["rank"]),
        "watch": watch,
    }
