"""M6 Early Warning: which regions are most likely to see waits rise or ED performance fall next year.

Each row is a region in year t; the targets are its elective wait and ED 4 hour % in year t + 1.
Features: this year's wait, ED, ICU, burnout, vacancy, their one year changes, nurses, doctors,
beds, log spend, income group and healthcare model.
Validation is by time: train on targets 2020 to 2022 (the first year with a one year change is 2019),
test on targets 2023 and 2024. Three models are compared on mean absolute error:
  persistence (next year equals this year), a linear model, and gradient boosting.
The boosted model is refit on every year and forecasts 2025. SHAP values explain each forecast.
"""
from __future__ import annotations

import numpy as np
import pandas as pd
import shap
from sklearn.ensemble import HistGradientBoostingRegressor
from sklearn.linear_model import RidgeCV
from sklearn.metrics import mean_absolute_error
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.compose import make_column_transformer

from .config import SEED
from .load import Data

LEVELS = ["elective_wait_weeks", "ed_4hr_pct", "icu_occupancy_pct", "burnout_index", "vacancy_rate_pct"]
STATIC = ["nurses_per_1000", "doctors_per_1000", "beds_per_1000", "log_spend"]
CATS = ["income_group", "healthcare_model"]
FEATURES = LEVELS + [f"d_{c}" for c in LEVELS] + STATIC + CATS
TARGETS = {"wait": "elective_wait_weeks", "ed": "ed_4hr_pct"}
NAMES = {
    "elective_wait_weeks": "Elective wait now", "ed_4hr_pct": "ED 4 hour % now", "icu_occupancy_pct": "ICU occupancy now",
    "burnout_index": "Burnout now", "vacancy_rate_pct": "Vacancy rate now",
    "d_elective_wait_weeks": "Change in wait this year", "d_ed_4hr_pct": "Change in ED this year",
    "d_icu_occupancy_pct": "Change in ICU this year", "d_burnout_index": "Change in burnout this year",
    "d_vacancy_rate_pct": "Change in vacancies this year", "nurses_per_1000": "Nurses per 1,000",
    "doctors_per_1000": "Doctors per 1,000", "beds_per_1000": "Beds per 1,000", "log_spend": "Spend per person",
    "income_group": "Income group", "healthcare_model": "Healthcare model",
}


def frame(d: Data) -> pd.DataFrame:
    y = d.year.sort_values(["system_id", "year"]).copy()
    y["log_spend"] = np.log(y.health_spend_per_capita_usd)
    for c in LEVELS:
        y[f"d_{c}"] = y.groupby("system_id")[c].diff()
    for k, c in TARGETS.items():
        y[f"target_{k}"] = y.groupby("system_id")[c].shift(-1)
    for c in CATS:  # integer codes: the tree explainer needs a plain numeric matrix
        y[c] = y[c].astype("category").cat.codes
    return y[y.year >= 2019]


def boosted() -> HistGradientBoostingRegressor:
    return HistGradientBoostingRegressor(max_iter=300, learning_rate=0.05, max_depth=4, min_samples_leaf=20,
                                         l2_regularization=1.0, categorical_features=[FEATURES.index(c) for c in CATS], random_state=SEED)


def linear():
    num = [f for f in FEATURES if f not in CATS]
    pre = make_column_transformer((StandardScaler(), num), (OneHotEncoder(handle_unknown="ignore"), CATS))
    return make_pipeline(pre, RidgeCV(alphas=np.logspace(-2, 3, 20)))


def evaluate(df: pd.DataFrame, key: str) -> dict:
    target = f"target_{key}"
    data = df.dropna(subset=[target])
    train, test = data[data.year + 1 <= 2022], data[data.year + 1 >= 2023]
    persistence = mean_absolute_error(test[target], test[TARGETS[key]])
    lin = linear().fit(train[FEATURES], train[target])
    gb = boosted().fit(train[FEATURES], train[target])
    mae = {"persistence": persistence,
           "linear": mean_absolute_error(test[target], lin.predict(test[FEATURES])),
           "boosted": mean_absolute_error(test[target], gb.predict(test[FEATURES]))}
    best = min(mae, key=mae.get)
    return {"mae": {k: round(float(v), 3) for k, v in mae.items()}, "best": best,
            "beats_persistence": bool(mae["boosted"] < mae["persistence"]),
            "train_rows": int(len(train)), "test_rows": int(len(test)),
            "train_targets": "2020 to 2022", "test_targets": "2023 and 2024"}


def build(d: Data) -> dict:
    df = frame(d)
    now = df[df.year == 2024].copy()
    cards, forecasts, importance = {}, {}, {}
    for key in TARGETS:
        cards[key] = evaluate(df, key)
        train = df.dropna(subset=[f"target_{key}"])
        model = boosted().fit(train[FEATURES], train[f"target_{key}"])
        pred = model.predict(now[FEATURES])
        explainer = shap.TreeExplainer(model)
        sv = explainer.shap_values(now[FEATURES])
        importance[key] = sorted(({"feature": NAMES[f], "value": round(float(v), 3)}
                                  for f, v in zip(FEATURES, np.abs(sv).mean(axis=0))), key=lambda x: -x["value"])
        # A driver pushes towards trouble: up for waits, down for ED.
        risk_sign = 1 if key == "wait" else -1
        forecasts[key] = (pred, sv * risk_sign)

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
        return [{"feature": NAMES[FEATURES[j]], "push": round(float(combined[j]), 3)} for j in top if combined[j] > 0]

    regions = [{
        "id": r.system_code, "name": r.system_name, "iso3": r.iso3, "rank": int(r.risk_rank),
        "wait_2024": round(float(r.elective_wait_weeks), 1), "wait_2025": round(float(r.wait_2025), 1),
        "ed_2024": round(float(r.ed_4hr_pct), 1), "ed_2025": round(float(r.ed_2025), 1),
        "drivers": drivers(i),
    } for i, r in now.iterrows()]

    return {
        "model_card": {
            "model": "HistGradientBoostingRegressor (scikit learn), one per target",
            "rows": "Region by year; features in year t, target in year t + 1",
            "features": [NAMES[f] for f in FEATURES],
            "validation": "Time split. Train on targets 2020 to 2022, test on targets 2023 and 2024.",
            "wait": cards["wait"], "ed": cards["ed"],
            "explain": "SHAP values from the tree explainer. A positive push moves a region towards trouble.",
            "seed": SEED,
        },
        "importance": importance,
        "regions": sorted(regions, key=lambda r: r["rank"]),
    }
