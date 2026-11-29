"""Tests for the Allostat pipeline. Run from the repository root: python -m pytest -q"""
import warnings

import numpy as np
import pandas as pd
import pytest

warnings.filterwarnings("ignore")

from pipeline import early_warning, frontier, ledger, load_index, loop, robustness, simulator, waste  # noqa: E402
from pipeline.load import load  # noqa: E402


@pytest.fixture(scope="session")
def d():
    return load()


@pytest.fixture(scope="session")
def ew(d):
    return early_warning.build(d)


# Data layer
def test_row_counts_after_joins(d):
    assert len(d.quarter) == 5936 and len(d.year) == 1484
    assert len(d.country_year) == 32 * 7 and len(d.baselines) == 212


def test_workforce_never_joined_to_quarters(d):
    assert not d.year.duplicated(["system_id", "year"]).any()


# M1 resilience triangle on a hand made series
def test_triangle_hand_example():
    v = np.array([10.0] * 8 + [10, 14, 18, 16, 14] + [12] * 15)  # waits; baseline 10, peak 18
    t = ledger.triangle(v, sign=1)
    assert t["baseline"] == 10 and t["depth"] == 8
    assert t["area"] == pytest.approx(4 + 8 + 6 + 4 + 2 * 15)
    assert t["unrecovered"] == pytest.approx(2 / 8) and t["status"] == "recovering"


def test_status_bands():
    assert [ledger.status_for(x) for x in (0.05, 0.3, 0.8, 1.2)] == ["recovered", "recovering", "stalled", "worse"]


def test_ledger_reference_countries(d):
    c = {x["iso3"]: x for x in ledger.build(d)["countries"]}
    assert c["DEU"]["wait"]["status"] == "recovered"
    assert c["GBR"]["wait"]["unrecovered"] > 0.9


# M2
def test_loop_headline_numbers(d):
    out = loop.build(d)
    ll = {x["key"]: x["r"] for x in out["lead_lag"]}
    assert out["within_region"]["burnout_wait"] == pytest.approx(0.68, abs=0.01)
    assert ll["queue_to_burnout"] == pytest.approx(0.46, abs=0.01) and ll["burnout_to_queue"] < ll["queue_to_burnout"]


# M3
def test_load_index_is_linear_in_weights(d):
    s = load_index.strains(d)
    w1 = {k: 0.2 for k in load_index.COMPONENTS}
    w2 = {k: 0.4 for k in load_index.COMPONENTS}
    assert np.allclose(load_index.score(s, w2), 2 * load_index.score(s, w1))


# M4 DEA on a toy case: B uses twice A's input for the same output, so B scores 0.5
def test_dea_toy():
    X = np.array([[1.0], [2.0], [1.5]])
    Y = np.array([[1.0], [1.0], [1.2]])
    theta, _, slack = frontier.dea(X, Y)
    assert theta[0] == pytest.approx(1) and theta[1] == pytest.approx(0.5) and theta[2] == pytest.approx(1)
    assert slack[1][0] == pytest.approx(1.0)


def test_dea_scores_bounded(d):
    f = frontier.build(d)
    assert all(0 <= c["score"] <= 1 and 0 <= c["score_within"] <= 1 for c in f["countries"])
    assert f["efficient_global"] >= 1


# M5 recomputed by hand for one region
def test_waste_hand_calculation(d):
    y = waste.regions_2024(d)
    r = y[y.system_code == "GBR-R01"].iloc[0]
    beds = r.beds_per_1000 * r.population_thousands
    adm = beds * 365 * 0.85 / r.avg_length_of_stay_days
    readm = adm * max(0, r.readmission_30d_pct - r.readmission_30d_pct_p25) / 100 * r.avg_length_of_stay_days
    stay = adm * max(0, r.avg_length_of_stay_days - r.avg_length_of_stay_days_p25)
    assert r.avoidable_bed_days == pytest.approx(readm + stay)


# M6 early warning
def test_m6_no_leakage(ew):
    for k in ("wait", "ed"):
        c = ew["checks"][k]
        assert max(c["train_target_years"]) < min(c["test_target_years"]) and c["no_overlap"]


def test_m6_shap_adds_up_to_forecast(ew):
    for k in ("wait", "ed"):
        assert ew["checks"][k]["shap_additivity_max_error"] < 1e-6


def test_m6_deterministic_and_finite(ew):
    assert all(ew["checks"][k]["deterministic"] and ew["checks"][k]["forecasts_finite"] for k in ("wait", "ed"))


def test_m6_persistence_baseline_is_honest(d, ew):
    """The persistence error the app reports must equal a hand computed 'next year equals this year' error."""
    df = early_warning.frame(d)
    data = df.dropna(subset=["target_wait"])
    for design, years in (("Expanding window", [2024]), ("Fixed split", [2023, 2024])):
        test = data[(data.year + 1).isin(years)]
        manual = float(np.mean(np.abs(test.target_wait - test.elective_wait_weeks)))
        card = next(x for x in ew["model_card"]["wait"]["designs"] if x["label"] == design)
        assert card["mae"]["persistence"] == pytest.approx(manual, abs=1e-3)
    h = pd.DataFrame(ew["model_card"]["wait"]["holdout_2024"])
    assert len(h) == 212 and float(np.mean(np.abs(h.actual - h.persistence))) > 0


def test_m6_reports_whether_it_beats_baseline(ew):
    for k in ("wait", "ed"):
        for m in [ew["model_card"][k], *ew["model_card"][k]["designs"]]:
            assert m["beats_persistence"] == (m["mae"]["boosted"] < m["mae"]["persistence"])


def test_m6_forecast_is_current_plus_change(d, ew):
    """The model predicts change; every 2025 forecast must equal the 2024 value plus a finite change."""
    now = d.year[d.year.year == 2024].set_index("system_code")
    for r in ew["regions"][:20]:
        assert np.isfinite(r["wait_2025"]) and abs(r["wait_2025"] - now.loc[r["id"], "elective_wait_weeks"]) < 10


def test_m6_expanding_window_trains_before_it_tests(ew):
    c = ew["checks"]["wait"]
    assert c["train_target_years"] == [2020, 2021, 2022, 2023] and c["test_target_years"] == [2024]


def test_recruitment_levels_only(d):
    rec = loop.build(d)["recruitment"]
    assert rec["mean_abs_change_2019_2024"] < 3  # flat over time, so we never claim it drove recovery
    assert len(rec["countries"]) == 32


def test_m6_forecasts_cover_every_region(ew):
    ranks = sorted(r["rank"] for r in ew["regions"])
    assert ranks == list(range(1, 213))


# M8
def test_simulator_uses_m2_coefficients(d):
    lp = loop.build(d)
    sim = simulator.build(d, lp)
    w = {c["term"]: c["coef"] for c in lp["models"]["wait"]["coefficients"]}
    assert sim["coefficients"]["wait"]["vacancy_rate_pct"]["coef"] == w["vacancy_rate_pct"]
    assert sim["beds_gate"]["wait_benefit"] is False


# Glossary: one source of truth shared by the app and the README
def test_glossary_matches_readme_and_style():
    import json
    import re
    from pathlib import Path
    root = Path(__file__).resolve().parents[1]
    g = json.loads((root / "web" / "lib" / "glossary.json").read_text(encoding="utf-8"))
    readme = (root / "README.md").read_text(encoding="utf-8")
    assert len(g) == 28
    for x in g:
        assert f"| {x['term']} | {x['plain']} |" in readme, x["term"]
        assert len(re.findall(r"[.!?](\s|$)", x["plain"])) <= 2, x["term"]  # one or two sentences
        assert not re.search(r"[—–]| - |[\U0001F300-\U0001FAFF☀-➿]", x["plain"] + x["term"]), x["term"]


# 2025 watch lists
def test_watch_lists_only_hold_regions_getting_worse(ew):
    w = ew["watch"]
    assert all(e["next"] > e["now"] and e["change"] > 0 for e in w["wait_rise"])
    assert all(e["next"] < e["now"] and e["change"] < 0 for e in w["ed_fall"])
    assert [e["change"] for e in w["wait_rise"]] == sorted((e["change"] for e in w["wait_rise"]), reverse=True)
    assert [e["change"] for e in w["ed_fall"]] == sorted(e["change"] for e in w["ed_fall"])


def test_watch_sentences_are_plain(ew):
    import re
    for e in ew["watch"]["wait_rise"] + ew["watch"]["ed_fall"]:
        s = e["sentence"]
        assert s.startswith(("Mainly because", "No single input")) and s.endswith(".")
        assert "_" not in s and not re.search(r"[—–]| - ", s)


def test_every_feature_has_a_plain_phrase(d):
    df = early_warning.frame(d)
    row = df[df.year == 2024].iloc[0].copy()
    row["log_spend"] = np.log(row["health_spend_per_capita_usd"])
    for f in dict.fromkeys(early_warning.GROUP[c] for c in early_warning.FEATURES):
        assert early_warning.plain_reason(f, row)


# Money and the SDG 12 consumption ledger
@pytest.fixture(scope="session")
def wst(d):
    return waste.build(d)


def test_uk_cost_range_uses_cited_bed_day_costs(wst):
    uk = next(c for c in wst["consumption"] if c["iso3"] == "GBR")
    assert uk["year"] == 2024 and uk["avoidable_bed_days"] == pytest.approx(10_249_168, abs=1)
    nhs = uk["cost"]["nhs"]
    assert (nhs["per_day_low"], nhs["per_day_high"]) == (346, 562)
    assert nhs["low"] == pytest.approx(10_249_168 * 346, abs=1) and nhs["high"] == pytest.approx(10_249_168 * 562, abs=1)
    assert 3.5e9 < nhs["low"] < 3.6e9 and 5.7e9 < nhs["high"] < 5.8e9
    assert all(wst["costs"]["uk"][k]["url"].startswith("https://") for k in ("low_source", "high_source"))


def test_who_choice_costs_are_lower_bounds_and_missing_when_not_published(wst):
    c = {x["iso3"]: x for x in wst["consumption"]}
    assert wst["costs"]["who"]["lower_bound"] and wst["costs"]["who"]["price_year"] == 2010
    assert c["FRA"]["cost"]["who"] is None and c["EGY"]["cost"]["who"] is None
    gbr = c["GBR"]["cost"]["who"]
    assert gbr["per_day_low"] == pytest.approx(586.89) and gbr["per_day_high"] == pytest.approx(791.21)
    assert all("nhs" not in x["cost"] for x in wst["consumption"] if x["iso3"] != "GBR")


def test_consumption_ledger_uk_numbers(wst):
    uk = next(c for c in wst["consumption"] if c["iso3"] == "GBR")
    assert uk["hazardous_waste_t"] == pytest.approx(10_249_168 * 0.5 / 1000, abs=0.05)
    assert uk["co2e_t"] == pytest.approx(10_249_168 * 37.9 / 1000, abs=0.5)
    assert round(uk["hazardous_waste_t"]) == 5125 and round(uk["co2e_t"]) == 388_443
    assert uk["beds_worth"] == pytest.approx(10_249_168 / (365 * 0.85), abs=0.5)
    assert len(wst["consumption"]) == 32


# Robustness: is the finding real?
@pytest.fixture(scope="session")
def rob(d):
    return robustness.build(d)


def test_robustness_is_deterministic(d, rob):
    assert robustness.build(d) == rob


def test_robustness_correlations_match_the_loop_page(d, rob):
    drivers = {x["key"]: x["r"] for x in loop.recovery_drivers(d)["correlations"]}
    r = {c["key"]: c["permutation"]["r"] for c in rob["checks"]}
    assert r["vacancy_rise"] == pytest.approx(0.46, abs=0.01) and r["burnout_rise"] == pytest.approx(0.36, abs=0.01)
    assert r["spend_level"] == pytest.approx(-0.20, abs=0.01) and r["beds_change"] == pytest.approx(0.05, abs=0.01)
    for k, v in r.items():
        assert drivers[k] == pytest.approx(v, abs=0.01)


def test_permutation_p_values(rob):
    p = {c["key"]: c["permutation"] for c in rob["checks"]}
    assert p["vacancy_rise"]["n"] == 1000 and p["vacancy_rise"]["p_two_sided"] < 0.05
    assert p["spend_level"]["p_two_sided"] > 0.05 and p["beds_change"]["p_two_sided"] > 0.05
    for c in p.values():
        assert c["p_two_sided"] == pytest.approx((c["as_strong"] + 1) / 1001, abs=1e-4)
        assert sum(c["null_hist"]) <= 1000


def test_bootstrap_intervals_contain_the_estimate(rob):
    for c in rob["checks"]:
        assert c["bootstrap"]["lo"] <= c["permutation"]["r"] <= c["bootstrap"]["hi"]


def test_direction_waits_lead_burnout(rob):
    x = rob["direction"]
    assert x["waits_then_burnout"] == pytest.approx(0.46, abs=0.01) and x["burnout_then_waits"] == pytest.approx(0.18, abs=0.01)
    assert x["lo"] > 0 and x["lo"] <= x["difference"] <= x["hi"] and x["regions"] == 212


def test_leave_one_country_out(rob):
    x = rob["leave_one_out"]
    assert len(x["rows"]) == 32 and x["min"] <= 0.463 <= x["max"] and x["all_positive"]


def test_carbon_range_uses_both_cited_factors(wst):
    uk = next(c for c in wst["consumption"] if c["iso3"] == "GBR")
    carbon = next(f for f in wst["factors"] if f["key"] == "carbon_kg")
    assert carbon["value"] == 37.9 and any("45 kg" in s["note"] for s in carbon["sources"])
    assert uk["co2e_t_high"] == pytest.approx(10_249_168 * 45 / 1000, abs=0.5) and uk["co2e_t_high"] > uk["co2e_t"]


# Is it just the UK?
def test_uk_check_country_level(rob):
    u = rob["uk_check"]
    assert u["country_weighted"]["all"]["vacancy_rise"] == pytest.approx(0.463, abs=0.001)
    assert u["country_weighted"]["without_gbr"]["vacancy_rise"] == pytest.approx(rob["leave_one_out"]["min"], abs=0.001)
    assert u["country_unweighted"]["all"]["vacancy_rise"] == pytest.approx(0.435, abs=0.001)
    assert u["country_unweighted"]["without_gbr"]["vacancy_rise"] == pytest.approx(0.103, abs=0.001)


def test_uk_check_region_level(d, rob):
    u = rob["uk_check"]
    assert u["region"]["n"] == 212 and u["region_without_gbr"]["n"] == 200
    v, v0 = u["region"]["drivers"]["vacancy_rise"], u["region_without_gbr"]["drivers"]["vacancy_rise"]
    assert v["r"] == pytest.approx(0.30, abs=0.005) and v["p_two_sided"] < 0.05 and v["excludes_zero"]
    assert v0["r"] == pytest.approx(0.078, abs=0.005) and v0["p_two_sided"] > 0.05 and not v0["excludes_zero"]
    f = robustness.region_frame(d)
    assert f.share.notna().all() and (f.vacancy_rise.std() > 0)
    for block in (u["region"], u["region_without_gbr"]):
        for x in block["drivers"].values():
            assert x["lo"] <= x["r"] <= x["hi"] and x["p_two_sided"] == pytest.approx((x["as_strong"] + 1) / 1001, abs=1e-4)


def test_uk_check_fixed_effects(d, rob):
    fe = rob["uk_check"]["fe_vacancy"]
    wait = {c["term"]: c for c in loop.build(d)["models"]["wait"]["coefficients"]}["vacancy_rate_pct"]
    assert fe["coef"] == pytest.approx(wait["coef"], abs=1e-4) and fe["coef"] == pytest.approx(0.0666, abs=1e-4)
    assert fe["loo_min"] <= fe["coef_without_gbr"] <= fe["loo_max"] and fe["loo_min"] > 0
    assert fe["p_without_gbr"] == pytest.approx(0.088, abs=0.001) and not fe["loo_all_p_below_05"]
