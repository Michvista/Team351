"""Run the whole pipeline and write the JSON the app reads.

    python -m pipeline.export

Order: load and panels, then M0 to M8, then M9 validation. Writes data/processed/*.csv,
web/public/data/*.json and validation_log.md. Fails loudly if a check fails or the JSON
budget (1.5 MB in total) is exceeded.
"""
from __future__ import annotations

import json
import sys
import warnings

import numpy as np

from . import archetypes, brief, early_warning, frontier, ledger, load_index, loop, robustness, simulator, validation, waste
from .config import ROOT, SEED, WEB_DATA
from .load import load, write_processed

BUDGET_BYTES = 1_500_000


def _clean(o):
    if isinstance(o, dict):
        return {k: _clean(v) for k, v in o.items()}
    if isinstance(o, list):
        return [_clean(v) for v in o]
    if isinstance(o, (np.integer,)):
        return int(o)
    if isinstance(o, (np.floating,)):
        return None if np.isnan(o) else float(o)
    if isinstance(o, float) and np.isnan(o):
        return None
    if isinstance(o, np.bool_):
        return bool(o)
    return o


def summary(d, out: dict) -> dict:
    b, led, ld, arch = out["brief"], out["ledger"], out["load"], out["archetypes"]
    wy = {p["x"]: p["y"] for p in b["backlog"]["wait_by_year"]}
    uk = {p["year"]: p["uk"] for p in b["backlog"]["uk_vs_eu"]}
    worse_after_2021 = [c["iso3"] for c in led["countries"] if np.mean(c["wait"]["series"][-4:]) > np.mean(c["wait"]["series"][12:16])]
    tiers = {c["iso3"]: c["tier"] for c in ld["countries"]}
    group_of = {iso: g["name"] for g in arch["groups"] for iso in g["members"]}
    return {
        "headline": {
            "ed_low": b["shock"]["ed_low"],
            "regions_ed_recovered": led["headline"]["regions_ed_within_1pt_of_2019"],
            "regions_wait_recovered": led["headline"]["regions_wait_within_5pct_of_2019"],
            "worse_after_2021": worse_after_2021,
            "uk_wait": {"2021": uk[2021], "2024": uk[2024]},
            "wait_by_year": {"2019": wy[2019], "2021": wy[2021], "2024": wy[2024]},
            "icu": b["shock"]["icu_by_phase"],
        },
        "loop": {"queue_to_burnout": next(x["r"] for x in out["loop"]["lead_lag"] if x["key"] == "queue_to_burnout"),
                 **out["loop"]["within_region"]},
        "countries": sorted([{
            "iso3": c["iso3"], "name": c["name"], "income_group": c["income_group"],
            "ed_status": c["ed"]["status"], "wait_status": c["wait"]["status"],
            "tier": tiers[c["iso3"]], "archetype": group_of[c["iso3"]],
        } for c in led["countries"]], key=lambda x: x["name"]),
    }


def main() -> int:
    warnings.filterwarnings("ignore")
    np.random.seed(SEED)
    d = load()
    write_processed(d)
    out = {"brief": brief.build(d), "ledger": ledger.build(d), "loop": loop.build(d), "load": load_index.build(d),
           "frontier": frontier.build(d), "waste": waste.build(d), "early_warning": early_warning.build(d), "robustness": robustness.build(d)}
    out["archetypes"] = archetypes.build(d, out["ledger"], out["load"], out["frontier"])
    out["simulator"] = simulator.build(d, out["loop"])
    out["summary"] = summary(d, out)

    failures = validation.write(d, out)

    WEB_DATA.mkdir(parents=True, exist_ok=True)
    names = {"brief": "brief_answers"}
    total = 0
    for key, payload in out.items():
        text = json.dumps(_clean(payload), ensure_ascii=False, separators=(",", ":"))
        path = WEB_DATA / f"{names.get(key, key)}.json"
        path.write_text(text, encoding="utf-8")
        total += len(text.encode())
        print(f"  {path.name:<22} {len(text.encode()) / 1024:7.1f} KB")
    print(f"  {'total':<22} {total / 1024:7.1f} KB")
    # The app's method page renders this copy, so the web build never reads outside web/.
    (WEB_DATA / "validation_log.md").write_text((ROOT / "validation_log.md").read_text(encoding="utf-8"), encoding="utf-8")
    if total > BUDGET_BYTES:
        failures.append(f"JSON budget exceeded: {total} bytes")
    if failures:
        print("Checks failed:", ", ".join(failures))
        return 1
    print("All checks pass. validation_log.md written.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
