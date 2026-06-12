"""Analytics layer for the CP Test Analytics demo.

Pure standard-library only — no pandas / numpy — to stay zero-install and
reproducible, matching scripts/generate_synthetic_data.py.

This mirrors the analytics that the real platform computes in PostgreSQL and
exposes through its Next.js API routes, but here it reads the synthetic CSVs
directly and emits static JSON:

  - lot_summary  -> per (lot, test_item): n, mean, sigma, Cp, Cpk, fail_rate
  - trend        -> per test_item across lots: mean / std / p5 / p95 + spec band
                    (mirror of /api/trend)
  - wafer_map    -> per (x, y): value + pass/fail for one lot + test_item
                    (mirror of /api/wafer-map)
  - validate     -> re-check measured_value against spec Min/Max and flag any
                    row whose stored pass_fail disagrees (mirror of the
                    importer's spec-validation step)

Run:  python scripts/analytics.py
Out:  data/derived/{lots,trend,wafer_map,validation,summary}.json
"""

from __future__ import annotations

import csv
import json
import math
import statistics
from collections import defaultdict
from pathlib import Path
from typing import Iterable


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"
OUT_DIR = DATA_DIR / "derived"

MEASUREMENTS_CSV = DATA_DIR / "synthetic_measurements.csv"
SPEC_LIMITS_CSV = DATA_DIR / "synthetic_spec_limits.csv"


# ---------------------------------------------------------------------------
# Loading
# ---------------------------------------------------------------------------


def load_specs() -> dict[tuple[str, str], dict]:
    """Map (product_code, test_item) -> spec row with float limits."""
    specs: dict[tuple[str, str], dict] = {}
    with SPEC_LIMITS_CSV.open(newline="", encoding="utf-8") as f:
        for row in csv.DictReader(f):
            key = (row["product_code"], row["test_item"])
            specs[key] = {
                "test_item": row["test_item"],
                "condition": row["condition"],
                "min_value": _to_float(row["min_value"]),
                "max_value": _to_float(row["max_value"]),
                "unit": row["unit"],
                "spec_version": row["spec_version"],
            }
    return specs


def load_measurements() -> list[dict]:
    """Read all measurement rows with typed numeric fields."""
    rows: list[dict] = []
    with MEASUREMENTS_CSV.open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            rows.append(
                {
                    "lot_id": r["lot_id"],
                    "wafer_id": r["wafer_id"],
                    "product_code": r["product_code"],
                    "machine_type": r["machine_type"],
                    "test_time": r["test_time"],
                    "dut_no": int(r["dut_no"]),
                    "site_no": int(r["site_no"]),
                    "x": _to_int(r["x"]),
                    "y": _to_int(r["y"]),
                    "test_item": r["test_item"],
                    "measured_value": float(r["measured_value"]),
                    "unit": r["unit"],
                    "pass_fail": r["pass_fail"].strip().lower() == "true",
                }
            )
    return rows


def _to_float(value: str | None) -> float | None:
    if value is None or value == "":
        return None
    return float(value)


def _to_int(value: str | None) -> int | None:
    if value is None or value == "":
        return None
    return int(value)


# ---------------------------------------------------------------------------
# Statistics helpers
# ---------------------------------------------------------------------------


def percentile(sorted_values: list[float], pct: float) -> float | None:
    """Linear-interpolation percentile, matching PERCENTILE_CONT semantics."""
    if not sorted_values:
        return None
    if len(sorted_values) == 1:
        return sorted_values[0]
    rank = pct * (len(sorted_values) - 1)
    lo = math.floor(rank)
    hi = math.ceil(rank)
    if lo == hi:
        return sorted_values[lo]
    frac = rank - lo
    return sorted_values[lo] + (sorted_values[hi] - sorted_values[lo]) * frac


def cp_cpk(
    mean: float,
    sigma: float,
    min_value: float | None,
    max_value: float | None,
) -> tuple[float | None, float | None]:
    """Process capability indices.

    Cp  = (USL - LSL) / 6 sigma                       (two-sided only)
    Cpk = min((USL - mean)/3 sigma, (mean - LSL)/3 sigma)  (one- or two-sided)
    """
    if sigma <= 0:
        return None, None

    cp = None
    if min_value is not None and max_value is not None:
        cp = (max_value - min_value) / (6 * sigma)

    upper = (max_value - mean) / (3 * sigma) if max_value is not None else None
    lower = (mean - min_value) / (3 * sigma) if min_value is not None else None
    candidates = [c for c in (upper, lower) if c is not None]
    cpk = min(candidates) if candidates else None

    return (
        round(cp, 4) if cp is not None else None,
        round(cpk, 4) if cpk is not None else None,
    )


def _round(value: float | None, digits: int = 4) -> float | None:
    return round(value, digits) if value is not None else None


# ---------------------------------------------------------------------------
# Aggregations
# ---------------------------------------------------------------------------


def lot_summary(rows: list[dict], specs: dict[tuple[str, str], dict]) -> list[dict]:
    """Per (lot, wafer, test_item): n, mean, sigma, Cp/Cpk, fail_rate.

    Capability stats use only passing rows (mirrors the trend query, which
    filters pass_fail = TRUE so out-of-spec fliers don't distort sigma); the
    fail rate is computed over all rows.
    """
    groups: dict[tuple, list[dict]] = defaultdict(list)
    for r in rows:
        key = (r["lot_id"], r["wafer_id"], r["product_code"], r["test_item"])
        groups[key].append(r)

    out: list[dict] = []
    for (lot_id, wafer_id, product, item), grp in sorted(groups.items()):
        spec = specs.get((product, item), {})
        values_all = [r["measured_value"] for r in grp]
        values_pass = [r["measured_value"] for r in grp if r["pass_fail"]]
        fails = sum(1 for r in grp if not r["pass_fail"])

        mean = statistics.fmean(values_pass) if values_pass else None
        sigma = statistics.pstdev(values_pass) if len(values_pass) > 1 else 0.0
        cp, cpk = (
            cp_cpk(mean, sigma, spec.get("min_value"), spec.get("max_value"))
            if mean is not None
            else (None, None)
        )

        out.append(
            {
                "lot_id": lot_id,
                "wafer_id": wafer_id,
                "product_code": product,
                "test_item": item,
                "unit": spec.get("unit", grp[0]["unit"]),
                "test_time": grp[0]["test_time"],
                "n": len(grp),
                "mean": _round(mean),
                "sigma": _round(sigma),
                "cp": cp,
                "cpk": cpk,
                "fail_count": fails,
                "fail_rate": round(fails / len(grp), 4),
                "min_value": spec.get("min_value"),
                "max_value": spec.get("max_value"),
            }
        )
    return out


def trend(rows: list[dict], specs: dict[tuple[str, str], dict]) -> dict[str, dict]:
    """Per test_item, a series across lots of mean / std / p5 / p95 + spec band.

    Mirror of /api/trend: groups by lot_run, uses passing rows only, ordered by
    test_time.
    """
    by_item: dict[str, dict[tuple, list[float]]] = defaultdict(lambda: defaultdict(list))
    meta: dict[tuple, dict] = {}
    for r in rows:
        if not r["pass_fail"]:
            continue
        run_key = (r["test_item"], r["lot_id"], r["wafer_id"])
        by_item[r["test_item"]][run_key].append(r["measured_value"])
        meta.setdefault(
            run_key,
            {"lot_id": r["lot_id"], "wafer_id": r["wafer_id"], "test_time": r["test_time"]},
        )

    result: dict[str, dict] = {}
    for item, runs in by_item.items():
        spec = specs.get(("DEMO-DRV-A", item), {})
        series = []
        for run_key, values in runs.items():
            sv = sorted(values)
            series.append(
                {
                    "lot_id": meta[run_key]["lot_id"],
                    "wafer_id": meta[run_key]["wafer_id"],
                    "test_time": meta[run_key]["test_time"],
                    "mean": _round(statistics.fmean(sv)),
                    "std": _round(statistics.pstdev(sv) if len(sv) > 1 else 0.0),
                    "p5": _round(percentile(sv, 0.05)),
                    "p95": _round(percentile(sv, 0.95)),
                    "n": len(sv),
                }
            )
        series.sort(key=lambda s: s["test_time"])
        result[item] = {
            "unit": spec.get("unit"),
            "min_value": spec.get("min_value"),
            "max_value": spec.get("max_value"),
            "series": series,
        }
    return result


def wafer_map(
    rows: list[dict],
    lot_id: str,
    wafer_id: str,
    test_item: str,
) -> list[dict]:
    """Per (x, y) value + pass/fail for one lot + wafer + test_item.

    Mirror of /api/wafer-map (the demo data has one row per coordinate, so no
    retry/is_final collapsing is needed).
    """
    out = []
    for r in rows:
        if (
            r["lot_id"] == lot_id
            and r["wafer_id"] == wafer_id
            and r["test_item"] == test_item
            and r["x"] is not None
            and r["y"] is not None
        ):
            out.append(
                {
                    "dut_no": r["dut_no"],
                    "x": r["x"],
                    "y": r["y"],
                    "value": r["measured_value"],
                    "pass_fail": r["pass_fail"],
                }
            )
    out.sort(key=lambda d: (d["y"], d["x"]))
    return out


def wafer_maps_all(
    rows: list[dict],
    lots: list[dict],
    test_items: list[str],
) -> dict:
    """Every (lot, test_item) wafer map, indexed for the interactive UI.

    Returns { lots: [...], items: [...], maps: { "<lot>|<item>": [cells] } } so
    the dashboard can switch lot/item client-side from one file.
    """
    maps: dict[str, list[dict]] = {}
    for lot in lots:
        for item in test_items:
            cells = wafer_map(rows, lot["lot_id"], lot["wafer_id"], item)
            if cells:
                maps[f"{lot['lot_id']}|{item}"] = cells
    return {
        "lots": [
            {"lot_id": l["lot_id"], "wafer_id": l["wafer_id"], "test_time": l["test_time"]}
            for l in lots
        ],
        "items": test_items,
        "maps": maps,
    }


def validate(rows: list[dict], specs: dict[tuple[str, str], dict]) -> dict:
    """Re-check each value against spec Min/Max; flag stored-vs-recomputed gaps.

    This mirrors the importer's spec-validation step: trust the structured spec
    limits, not whatever flag rode along in the raw file.
    """
    mismatches = []
    missing_spec = set()
    checked = 0
    for r in rows:
        spec = specs.get((r["product_code"], r["test_item"]))
        if spec is None:
            missing_spec.add((r["product_code"], r["test_item"]))
            continue
        checked += 1
        recomputed = _within(r["measured_value"], spec["min_value"], spec["max_value"])
        if recomputed != r["pass_fail"]:
            mismatches.append(
                {
                    "lot_id": r["lot_id"],
                    "wafer_id": r["wafer_id"],
                    "dut_no": r["dut_no"],
                    "test_item": r["test_item"],
                    "measured_value": r["measured_value"],
                    "min_value": spec["min_value"],
                    "max_value": spec["max_value"],
                    "stored_pass_fail": r["pass_fail"],
                    "recomputed_pass_fail": recomputed,
                }
            )
    return {
        "rows_checked": checked,
        "mismatch_count": len(mismatches),
        "missing_spec": sorted(missing_spec),
        "mismatches": mismatches,
    }


def _within(value: float, min_value: float | None, max_value: float | None) -> bool:
    if min_value is not None and value < min_value:
        return False
    if max_value is not None and value > max_value:
        return False
    return True


# ---------------------------------------------------------------------------
# Lots index + top-level summary
# ---------------------------------------------------------------------------


def lots_index(rows: list[dict]) -> list[dict]:
    """One row per (lot, wafer) test run — mirror of /api/lots metadata."""
    seen: dict[tuple, dict] = {}
    counts: dict[tuple, int] = defaultdict(int)
    fails: dict[tuple, int] = defaultdict(int)
    for r in rows:
        key = (r["lot_id"], r["wafer_id"])
        counts[key] += 1
        if not r["pass_fail"]:
            fails[key] += 1
        seen.setdefault(
            key,
            {
                "lot_id": r["lot_id"],
                "wafer_id": r["wafer_id"],
                "product_code": r["product_code"],
                "machine_type": r["machine_type"],
                "test_time": r["test_time"],
            },
        )
    out = []
    for key, info in seen.items():
        out.append(
            {
                **info,
                "measurement_count": counts[key],
                "fail_count": fails[key],
                "fail_rate": round(fails[key] / counts[key], 4),
            }
        )
    out.sort(key=lambda d: d["test_time"])
    return out


def overall_summary(summary_rows: list[dict], validation: dict) -> dict:
    """Headline numbers for the demo write-up / dashboard cards."""
    total_meas = sum(r["n"] for r in summary_rows)
    total_fail = sum(r["fail_count"] for r in summary_rows)
    cpks = [r["cpk"] for r in summary_rows if r["cpk"] is not None]
    worst = sorted(
        (r for r in summary_rows if r["cpk"] is not None),
        key=lambda r: r["cpk"],
    )[:5]
    return {
        "total_measurements": total_meas,
        "total_fail": total_fail,
        "overall_fail_rate": round(total_fail / total_meas, 4) if total_meas else None,
        "min_cpk": round(min(cpks), 4) if cpks else None,
        "validation_mismatches": validation["mismatch_count"],
        "worst_cpk": [
            {
                "lot_id": r["lot_id"],
                "test_item": r["test_item"],
                "cpk": r["cpk"],
                "fail_rate": r["fail_rate"],
            }
            for r in worst
        ],
    }


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------


def _write_json(name: str, payload) -> Path:
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    path = OUT_DIR / f"{name}.json"
    with path.open("w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2, ensure_ascii=False)
    return path


def main() -> None:
    specs = load_specs()
    rows = load_measurements()

    summary = lot_summary(rows, specs)
    trend_data = trend(rows, specs)
    lots = lots_index(rows)
    validation = validate(rows, specs)

    # one representative wafer map: first lot, worst-Cpk item is more
    # interesting than a clean one, so pick the lowest-Cpk row's coordinates.
    first_lot = lots[0]
    worst_item = min(
        (r for r in summary if r["lot_id"] == first_lot["lot_id"] and r["cpk"] is not None),
        key=lambda r: r["cpk"],
    )["test_item"]
    wmap = wafer_map(rows, first_lot["lot_id"], first_lot["wafer_id"], worst_item)

    top = overall_summary(summary, validation)

    test_items = sorted({r["test_item"] for r in rows})
    wmaps = wafer_maps_all(rows, lots, test_items)

    _write_json("lots", lots)
    _write_json("lot_summary", summary)
    _write_json("trend", trend_data)
    _write_json(
        "wafer_map",
        {
            "lot_id": first_lot["lot_id"],
            "wafer_id": first_lot["wafer_id"],
            "test_item": worst_item,
            "cells": wmap,
        },
    )
    _write_json("wafer_maps", wmaps)
    _write_json("validation", validation)
    _write_json("summary", top)

    print(f"Analytics written to {OUT_DIR}")
    print(
        f"  lots={len(lots)} "
        f"measurements={top['total_measurements']} "
        f"fail_rate={top['overall_fail_rate']} "
        f"min_cpk={top['min_cpk']} "
        f"validation_mismatches={top['validation_mismatches']}"
    )
    print("  worst Cpk:")
    for w in top["worst_cpk"]:
        print(
            f"    {w['lot_id']:<20} {w['test_item']:<8} "
            f"Cpk={w['cpk']:<8} fail_rate={w['fail_rate']}"
        )


if __name__ == "__main__":
    main()
