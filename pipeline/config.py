"""Paths and constants shared by every module."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
PROCESSED = ROOT / "data" / "processed"
CHARTS = ROOT / "report" / "charts"
WEB_DATA = ROOT / "web" / "public" / "data"

SEED = 42

# Quarter ids from the date table: 1 = 2018 Q1, 8 = 2019 Q4, 9 = 2020 Q1, 10 = 2020 Q2, 28 = 2024 Q4.
BASELINE_LAST_QUARTER = 8
SHOCK_FIRST_QUARTER = 10
YEARS = list(range(2018, 2025))
BASELINE_YEARS = [2018, 2019]

PERF_METRICS = [
    "beds_per_1000", "icu_occupancy_pct", "ed_4hr_pct", "elective_wait_weeks",
    "excess_mortality_per_100k", "mortality_per_1000", "readmission_30d_pct",
    "avg_length_of_stay_days", "cardiovascular_prevalence_pct", "diabetes_prevalence_pct",
    "cancer_incidence_per_100k", "respiratory_illness_pct", "health_spend_per_capita_usd",
]
WF_METRICS = ["doctors_per_1000", "nurses_per_1000", "vacancy_rate_pct", "burnout_index", "international_recruit_pct"]

EXPECTED_ROWS = {"country": 32, "date": 28, "health_system": 212, "health_performance": 5936, "workforce": 1484}
NORDICS_AND_GERMANY = ["SWE", "NOR", "DNK", "FIN", "DEU"]

SYNTHETIC_NOTICE = "Source: 10Alytics Global Hackathon 2026 synthetic dataset. Simulated figures, not real world evidence."
