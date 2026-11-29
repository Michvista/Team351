"""Extract WHO-CHOICE cost per bed day (2010 US dollars) for the 32 countries in the dataset.

Source: WHO-CHOICE estimates of cost for inpatient and outpatient health service delivery
(Stenberg et al. 2018, Cost Effectiveness and Resource Allocation 16:11), table "Cost per bed day by
hospital level, Results in 2010 USD, Model prediction". WHO-CHOICE covers the hotel component of a
bed day (staff, capital, food and overheads), not drugs or diagnostic tests, so it is a lower bound.

    pdftotext -layout who-choice-estimates-...pdf who.txt
    python -m pipeline.who_choice who.txt

Writes data/reference/who_choice_bed_day_2010usd.csv. The CSV is committed so the pipeline does not
need the PDF; this script shows exactly how it was made.
"""
from __future__ import annotations

import csv
import re
import sys

from .config import ROOT

PDF_URL = ("https://cdn.who.int/media/docs/default-source/health-economics/"
           "who-choice-estimates-of-cost-for-inpatient-and-outpatient-health-service-delivery.pdf")
OUT = ROOT / "data" / "reference" / "who_choice_bed_day_2010usd.csv"
WHO_NAME = {"United States": "United States of America", "South Korea": "Republic of Korea", "Türkiye": "Turkey"}


def extract(text_path: str) -> dict[str, tuple]:
    lines = open(text_path, encoding="utf-8").read().splitlines()
    start = next(i for i, l in enumerate(lines) if "Cost per bed day by hospital level" in l)
    assert "2010 USD" in lines[start + 1]
    rows: dict[str, tuple] = {}
    num = r"([\d,]+\.\d+)"
    for l in lines[start:]:
        if "Cost per outpatient" in l:
            break
        m = re.match(r"^(.+?)\s{2,}" + r"\s+".join([num] * 3) + r"\s*$", l.strip())
        if m:
            rows[m.group(1).strip()] = tuple(float(x.replace(",", "")) for x in m.groups()[1:])
        elif re.match(r"^(.+?)\s{2,}NA\s+NA\s+NA\s*$", l.strip()):
            rows[re.match(r"^(.+?)\s{2,}NA", l.strip()).group(1).strip()] = (None, None, None)  # not published
    return rows


def main(text_path: str) -> None:
    import pandas as pd
    countries = pd.read_csv(ROOT / "data" / "raw" / "country.csv", encoding="utf-8-sig")
    table = extract(text_path)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    with open(OUT, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["iso3", "country_name", "who_name", "primary_usd_2010", "secondary_usd_2010", "tertiary_usd_2010"])
        for r in countries.itertuples():
            who = WHO_NAME.get(r.country_name, r.country_name)
            p, s, t = table[who]
            w.writerow([r.iso3, r.country_name, who, *("" if v is None else v for v in (p, s, t))])
    print(f"Wrote {OUT.relative_to(ROOT)}")


if __name__ == "__main__":
    main(sys.argv[1])
