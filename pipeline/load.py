"""M0 foundation: read the five raw tables, check them, and build the four derived tables.

Rules from the data notes:
  * files carry a byte order mark, so read with utf-8-sig;
  * workforce is annual (Q4 fieldwork) and performance is quarterly, so performance is
    averaged to years before the join. Workforce is never joined to quarters;
  * countries are population weighted roll ups of their regions (population_thousands).
"""
from __future__ import annotations

from dataclasses import dataclass

import numpy as np
import pandas as pd

from .config import BASELINE_LAST_QUARTER, BASELINE_YEARS, EXPECTED_ROWS, PERF_METRICS, PROCESSED, RAW, WF_METRICS


@dataclass
class Data:
    country: pd.DataFrame
    date: pd.DataFrame
    system: pd.DataFrame
    quarter: pd.DataFrame       # panel_region_quarter: 212 regions x 28 quarters
    year: pd.DataFrame          # panel_region_year: 212 regions x 7 years, with workforce
    country_year: pd.DataFrame  # 32 countries x 7 years, population weighted
    baselines: pd.DataFrame     # one row per region, 2018 to 2019 means


def _read(name: str) -> pd.DataFrame:
    df = pd.read_csv(RAW / f"{name}.csv", encoding="utf-8-sig")
    for col in df.columns:
        if df[col].dtype == object and set(df[col].dropna().unique()) <= {"TRUE", "FALSE"}:
            df[col] = df[col].eq("TRUE")
    assert len(df) == EXPECTED_ROWS[name], f"{name}: {len(df)} rows, expected {EXPECTED_ROWS[name]}"
    assert df.notna().all().all(), f"{name} has missing values"
    return df


def weighted_mean(df: pd.DataFrame, by: list[str], cols: list[str], weight: str = "population_thousands") -> pd.DataFrame:
    """Population weighted mean of cols within each group."""
    w = df[weight]
    num = df[cols].mul(w, axis=0).groupby([df[b] for b in by]).sum()
    den = w.groupby([df[b] for b in by]).sum()
    return num.div(den, axis=0).reset_index()


def load() -> Data:
    country, date, system = _read("country"), _read("date"), _read("health_system")
    perf, wf = _read("health_performance"), _read("workforce")
    assert perf["perf_id"].is_unique and wf["workforce_id"].is_unique
    assert not perf.duplicated(["system_id", "date_id"]).any()
    assert not wf.duplicated(["system_id", "survey_year"]).any()

    region_attrs = system[["system_id", "system_code", "system_name", "area_type", "population_thousands"]]
    country_attrs = country[["country_id", "iso3", "country_name", "who_region", "income_group",
                             "is_eu_member", "is_oecd_member", "healthcare_model"]]
    date_attrs = date[["date_id", "year", "quarter", "year_quarter", "pandemic_phase", "is_acute_pandemic"]]

    quarter = (perf.merge(date_attrs, on="date_id", validate="m:1")
                   .merge(region_attrs, on="system_id", validate="m:1")
                   .merge(country_attrs, on="country_id", validate="m:1"))
    assert len(quarter) == EXPECTED_ROWS["health_performance"]

    perf_year = quarter.groupby(["system_id", "year"], as_index=False)[PERF_METRICS].mean()
    wf_year = wf.rename(columns={"survey_year": "year"})[["system_id", "year", *WF_METRICS]]
    year = (perf_year.merge(wf_year, on=["system_id", "year"], validate="1:1", how="inner")
                     .merge(system[["system_id", "country_id"]], on="system_id")
                     .merge(region_attrs, on="system_id")
                     .merge(country_attrs, on="country_id"))
    assert len(year) == EXPECTED_ROWS["workforce"]

    metrics = PERF_METRICS + WF_METRICS
    country_year = weighted_mean(year, ["country_id", "year"], metrics).merge(country_attrs, on="country_id")
    pop = system.groupby("country_id")["population_thousands"].sum().rename("population_thousands")
    country_year = country_year.merge(pop, on="country_id")

    base_perf = quarter[quarter["date_id"] <= BASELINE_LAST_QUARTER].groupby("system_id")[PERF_METRICS].mean()
    base_wf = year[year["year"].isin(BASELINE_YEARS)].groupby("system_id")[WF_METRICS].mean()
    baselines = base_perf.join(base_wf).reset_index()

    return Data(country, date, system, quarter.sort_values(["system_id", "date_id"]).reset_index(drop=True),
                year.sort_values(["system_id", "year"]).reset_index(drop=True),
                country_year.sort_values(["country_id", "year"]).reset_index(drop=True), baselines)


def write_processed(d: Data) -> None:
    PROCESSED.mkdir(parents=True, exist_ok=True)
    d.quarter.to_csv(PROCESSED / "panel_region_quarter.csv", index=False)
    d.year.to_csv(PROCESSED / "panel_region_year.csv", index=False)
    d.country_year.to_csv(PROCESSED / "country_year.csv", index=False)
    d.baselines.to_csv(PROCESSED / "baselines.csv", index=False)


def within(df: pd.DataFrame, cols: list[str], group: str = "system_id") -> pd.DataFrame:
    """Subtract each group's own mean: leaves only change over time inside a region."""
    return df[cols] - df.groupby(group)[cols].transform("mean")


def r(a: pd.Series | np.ndarray, b: pd.Series | np.ndarray) -> float:
    return float(np.corrcoef(np.asarray(a, float), np.asarray(b, float))[0, 1])
