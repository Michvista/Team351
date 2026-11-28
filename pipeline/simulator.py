"""M8 Retain vs Buy: if a board has one decision, should it refill staff posts or add beds?

Uses the M2 fixed effects coefficients (within region change over time) with 90% intervals:
  change in wait = b_vacancy * d_vacancy + b_nurses * d_nurses + b_beds * d_beds   (same for ED)
Resource side: extra beds add occupied bed days and the M5 footprint; retained staff add no new
material footprint. Patient weeks: change in wait times yearly admissions.
Decision gate: if the beds coefficient is positive (for waits) or its interval crosses zero,
the app shows "no measurable benefit in this data" for beds.
The maths runs in the browser; this module only exports coefficients and baselines.
"""
from __future__ import annotations

from .load import Data
from .waste import FACTORS, OCCUPANCY, regions_2024

LEVERS = ["vacancy_rate_pct", "nurses_per_1000", "beds_per_1000"]


def build(d: Data, loop: dict) -> dict:
    coefs = {}
    for outcome in ("wait", "ed"):
        rows = {c["term"]: c for c in loop["models"][outcome]["coefficients"]}
        coefs[outcome] = {k: {"coef": rows[k]["coef"], "lo": rows[k]["lo"], "hi": rows[k]["hi"], "p": rows[k]["p"]} for k in LEVERS}

    beds_wait = coefs["wait"]["beds_per_1000"]
    beds_ed = coefs["ed"]["beds_per_1000"]
    beds_gate = {
        "wait_benefit": bool(beds_wait["hi"] < 0),   # more beds would need a negative coefficient to cut waits
        "ed_benefit": bool(beds_ed["lo"] > 0 and beds_ed["p"] < 0.05),  # usual bar: p < 0.05
        "note": "In this data, regions that added beds did not see shorter waits: the beds coefficient for waits is positive, "
                "which reflects beds and waits both falling over the same years. The simulator therefore shows no measurable "
                "wait benefit from beds.",
    }

    cy = d.country_year[d.country_year.year == 2024]
    adm = regions_2024(d).groupby("iso3").admissions.sum()
    countries = [{
        "iso3": r.iso3, "name": r.country_name, "income_group": r.income_group,
        "population_thousands": int(r.population_thousands),
        "wait": round(float(r.elective_wait_weeks), 2), "ed": round(float(r.ed_4hr_pct), 2),
        "vacancy": round(float(r.vacancy_rate_pct), 2), "nurses": round(float(r.nurses_per_1000), 2),
        "beds": round(float(r.beds_per_1000), 2), "admissions": round(float(adm[r.iso3])),
    } for r in cy.itertuples()]

    return {
        "coefficients": coefs, "beds_gate": beds_gate, "occupancy": OCCUPANCY,
        "factors": [{"key": f["key"], "label": f["label"], "unit": f["unit"], "value": f["value"],
                     "value_lower_income": f.get("value_lower_income", f["value"])} for f in FACTORS],
        "countries": sorted(countries, key=lambda c: c["name"]),
    }
