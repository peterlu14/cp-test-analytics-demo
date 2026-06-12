from __future__ import annotations

import csv
import random
from datetime import datetime, timedelta, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data"


# Synthetic spec for a generic *isolated gate driver* style part.
# Item names are standard datasheet parameters (industry-generic).
# All limits / conditions / values below are made up — NOT from any real spec.
PRODUCT_CODE = "DEMO-DRV-A"
SPEC_VERSION = "DEMO-SPEC-1.0"

SPEC_ITEMS = [
    {
        "test_item": "IDDH",
        "condition": "VDD = nominal, output high",
        "min_value": 2.00,
        "max_value": 5.00,
        "unit": "mA",
        "center": 3.4,
        "sigma": 0.40,
    },
    {
        "test_item": "IDDL",
        "condition": "VDD = nominal, output low",
        "min_value": 1.50,
        "max_value": 4.00,
        "unit": "mA",
        "center": 2.6,
        "sigma": 0.35,
    },
    {
        "test_item": "tpdLH",
        "condition": "input low -> high",
        "min_value": 40.0,
        "max_value": 160.0,
        "unit": "ns",
        "center": 95.0,
        "sigma": 18.0,
    },
    {
        "test_item": "tpdHL",
        "condition": "input high -> low",
        "min_value": 40.0,
        "max_value": 160.0,
        "unit": "ns",
        "center": 100.0,
        "sigma": 18.0,
    },
    {
        "test_item": "UVLO(+)",
        "condition": "VDD rising threshold",
        "min_value": 10.00,
        "max_value": 14.00,
        "unit": "V",
        "center": 12.0,
        "sigma": 0.50,
    },
    {
        "test_item": "RP_ON",
        "condition": "output pull-up on-resistance",
        "min_value": 0.50,
        "max_value": 2.00,
        "unit": "ohm",
        "center": 1.10,
        "sigma": 0.20,
    },
    {
        "test_item": "IL",
        "condition": "output floating leakage",
        "min_value": -2.00,
        "max_value": 2.00,
        "unit": "uA",
        "center": 0.0,
        "sigma": 0.60,
    },
]


def is_pass(value: float, min_value: float | None, max_value: float | None) -> bool:
    if min_value is not None and value < min_value:
        return False
    if max_value is not None and value > max_value:
        return False
    return True


def write_spec_limits() -> None:
    path = DATA_DIR / "synthetic_spec_limits.csv"
    fields = [
        "product_code",
        "test_item",
        "condition",
        "min_value",
        "max_value",
        "unit",
        "spec_version",
    ]

    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()
        for item in SPEC_ITEMS:
            row = {field: item.get(field) for field in fields}
            row["product_code"] = PRODUCT_CODE
            row["spec_version"] = SPEC_VERSION
            writer.writerow(row)


def write_measurements(seed: int = 42, lots: int = 6, dies_per_lot: int = 120) -> None:
    random.seed(seed)
    path = DATA_DIR / "synthetic_measurements.csv"
    fields = [
        "lot_id",
        "wafer_id",
        "product_code",
        "machine_type",
        "test_time",
        "dut_no",
        "site_no",
        "x",
        "y",
        "test_item",
        "measured_value",
        "unit",
        "pass_fail",
    ]

    start = datetime(2026, 1, 1, 8, 0, tzinfo=timezone.utc)

    with path.open("w", newline="", encoding="utf-8") as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()

        for lot_index in range(1, lots + 1):
            lot_id = f"DEMO-LOT-2026-{lot_index:03d}"
            wafer_id = f"W{lot_index:02d}"
            machine_type = "DEMO-TESTER-A" if lot_index % 2 else "DEMO-TESTER-B"
            test_time = start + timedelta(days=lot_index - 1)
            lot_shift = (lot_index - 3) * 0.015

            for dut_no in range(1, dies_per_lot + 1):
                x = (dut_no - 1) % 15
                y = (dut_no - 1) // 15
                site_no = 1 + ((dut_no - 1) % 4)

                for item in SPEC_ITEMS:
                    value = random.gauss(item["center"], item["sigma"])

                    # inject a slow lot-to-lot drift on one timing param so the
                    # trend chart has something meaningful to show
                    if item["test_item"] == "tpdLH":
                        value += lot_shift * 200

                    if random.random() < 0.015:
                        value += random.choice([-1, 1]) * item["sigma"] * 4

                    measured_value = round(value, 4)
                    writer.writerow(
                        {
                            "lot_id": lot_id,
                            "wafer_id": wafer_id,
                            "product_code": PRODUCT_CODE,
                            "machine_type": machine_type,
                            "test_time": test_time.isoformat(),
                            "dut_no": dut_no,
                            "site_no": site_no,
                            "x": x,
                            "y": y,
                            "test_item": item["test_item"],
                            "measured_value": measured_value,
                            "unit": item["unit"],
                            "pass_fail": is_pass(
                                measured_value,
                                item["min_value"],
                                item["max_value"],
                            ),
                        }
                    )


def main() -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    write_spec_limits()
    write_measurements()
    print(f"Wrote synthetic demo data to {DATA_DIR}")


if __name__ == "__main__":
    main()
