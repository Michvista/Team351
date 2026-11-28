"""M5 Hidden Waste ledger: capacity already paid for and lost to avoidable bed days, and its footprint.

The dataset has no supply or waste columns, so this is derived with stated formulas and assumptions.
Per region, 2024 means:
  beds                 = beds_per_1000 * population_thousands
  admissions           = beds * 365 * occupancy / length_of_stay        (occupancy is an assumption, default 85%)
  avoidable readmits   = admissions * max(0, readmission% - income group P25) / 100
  readmission bed days = avoidable readmits * length_of_stay
  excess stay bed days = admissions * max(0, length_of_stay - income group P25)
  beds freed           = avoidable bed days / (365 * occupancy)
  patients served      = avoidable bed days / income group P25 length of stay
  footprint            = avoidable bed days * factor   (factors below, each with a source)
Japan and South Korea are flagged: long stays there include long term care.
"""
from __future__ import annotations

import pandas as pd

from .load import Data

OCCUPANCY = 0.85
FLAGGED = {"JPN": "Long stays here include long term care, so excess stay is overstated.",
           "KOR": "Long stays here include long term care, so excess stay is overstated."}

# Per occupied bed day. Every factor carries its value, unit, source and year.
# Clinical waste uses the WHO income split: 0.5 kg in high income countries, 0.2 kg elsewhere.
FACTORS = [
    {"key": "waste_kg", "label": "Hazardous clinical waste", "unit": "kg per bed day", "value": 0.5, "value_lower_income": 0.2,
     "sources": [
         {"name": "WHO fact sheet: Health care waste", "year": 2024, "url": "https://www.who.int/news-room/fact-sheets/detail/health-care-waste",
          "note": "High income countries generate on average up to 0.5 kg of hazardous waste per hospital bed per day; low income countries 0.2 kg."},
     ]},
    {"key": "energy_kwh", "label": "Energy", "unit": "kWh per bed day", "value": 64.1,
     "sources": [
         {"name": "Gonzalez Gonzalez, Garcia Sanz Calcedo, Salgado. Evaluation of energy consumption in German hospitals. Energies 11(9)", "year": 2018,
          "url": "https://doi.org/10.3390/en11092279", "note": "23.41 MWh per bed per year across 23 public hospitals, divided by 365."},
     ]},
    {"key": "water_l", "label": "Water", "unit": "litres per bed day", "value": 282,
     "sources": [
         {"name": "Gonzalez, Garcia Sanz Calcedo, Salgado. Quantitative analysis of water consumption in German hospitals. Sustainability 10(4)", "year": 2018,
          "url": "https://doi.org/10.3390/su10040932", "note": "103 cubic metres per bed per year, divided by 365."},
         {"name": "HSE Ireland water benchmark fact sheet", "year": 2015,
          "url": "https://www.hse.ie/eng/about/who/climate-and-health/water-conservation/water-benchmark-fact-sheet.pdf",
          "note": "Acute hospitals: below 200 litres per bed day is good practice, above 400 is poor."},
     ]},
    {"key": "carbon_kg", "label": "Carbon", "unit": "kg CO2e per bed day", "value": 37.9,
     "sources": [
         {"name": "Virtual ward bed day versus inpatient bed day carbon study, BMJ Innovations", "year": 2024,
          "url": "https://bmjgroup.com/virtual-ward-bed-uses-4-times-less-carbon-than-traditional-inpatient-bed/",
          "note": "Inpatient bed day in an English acute trust: 37.9 kg CO2e."},
         {"name": "Prasad et al. Environmental footprint of regular and intensive inpatient care in a large US hospital. Int J Life Cycle Assess 27", "year": 2022,
          "url": "https://doi.org/10.1007/s11367-021-01998-8", "note": "Acute care unit: 45 kg CO2e per hospitalisation day."},
     ]},
]


def factor_value(f: dict, income_group: str) -> float:
    if income_group != "High income" and "value_lower_income" in f:
        return f["value_lower_income"]
    return f["value"]


def regions_2024(d: Data, occupancy: float = OCCUPANCY) -> pd.DataFrame:
    y = d.year[d.year.year == 2024].copy()
    p25 = (y.groupby("income_group")[["readmission_30d_pct", "avg_length_of_stay_days"]].quantile(0.25)
             .add_suffix("_p25").reset_index())
    y = y.merge(p25, on="income_group", how="left")
    y["beds"] = y.beds_per_1000 * y.population_thousands
    y["admissions"] = y.beds * 365 * occupancy / y.avg_length_of_stay_days
    y["avoidable_readmissions"] = y.admissions * (y.readmission_30d_pct - y.readmission_30d_pct_p25).clip(lower=0) / 100
    y["readmission_bed_days"] = y.avoidable_readmissions * y.avg_length_of_stay_days
    y["excess_stay_bed_days"] = y.admissions * (y.avg_length_of_stay_days - y.avg_length_of_stay_days_p25).clip(lower=0)
    y["total_bed_days"] = y.beds * 365 * occupancy
    y["avoidable_bed_days"] = y.readmission_bed_days + y.excess_stay_bed_days
    return y


def build(d: Data) -> dict:
    y = regions_2024(d)
    sums = ["beds", "admissions", "total_bed_days", "avoidable_readmissions", "readmission_bed_days", "excess_stay_bed_days", "avoidable_bed_days"]
    c = y.groupby(["iso3", "country_name", "income_group"], as_index=False)[sums].sum()
    # Peer stay length for converting bed days into patients is the group P25, so take it back from the regions.
    p25_los = y.groupby("income_group").avg_length_of_stay_days_p25.first()
    countries = []
    for r in c.itertuples():
        countries.append({
            "iso3": r.iso3, "name": r.country_name, "income_group": r.income_group,
            # Raw inputs for the in browser recompute with a different occupancy (everything scales with it).
            "beds": round(r.beds), "admissions": round(r.admissions), "total_bed_days": round(r.total_bed_days),
            "readmission_bed_days": round(r.readmission_bed_days), "excess_stay_bed_days": round(r.excess_stay_bed_days),
            "avoidable_bed_days": round(r.avoidable_bed_days),
            "avoidable_share": round(r.avoidable_bed_days / r.total_bed_days, 4),
            "peer_los": round(float(p25_los[r.income_group]), 2),
            "flag": FLAGGED.get(r.iso3),
        })
    peers = (y.groupby("income_group")[["readmission_30d_pct_p25", "avg_length_of_stay_days_p25"]].first().round(2)
               .rename(columns={"readmission_30d_pct_p25": "readmission_p25", "avg_length_of_stay_days_p25": "los_p25"}))
    return {
        "year": 2024, "occupancy_default": OCCUPANCY, "factors": FACTORS,
        "peer_benchmarks": [{"income_group": g, **v} for g, v in peers.to_dict("index").items()],
        "countries": sorted(countries, key=lambda x: -x["avoidable_bed_days"]),
    }
