# Public Demo Plan

## Goal

Create a public-safe portfolio version of the CP test analytics platform.

The goal is not to open-source the company project. The goal is to show the ability to abstract a real manufacturing data problem into a clean, reproducible demo.

## Positioning

This demo supports the portfolio narrative:

> Full-stack AI Engineer specializing in data-intensive manufacturing systems, LLM integration, and production analytics tools.

## Sanitization Rules

Never include:

- real CSV files
- real product names
- real lot IDs
- real machine names
- real vendor / customer / foundry names
- real spec limits
- real timestamps from production
- real wafer coordinates tied to production yield
- real screenshots from internal tools

Use only:

- generated product names like `DEMO-DRV-A`
- generated lot IDs like `DEMO-LOT-2026-001`
- generated machines like `DEMO-TESTER-A`
- industry-generic gate-driver test item names (`IDDH`, `tpdLH`, `UVLO(+)`, `RP_ON`, `IL`) with **synthetic** limits/values
- generated limits and measurements

## Demo Dataset

Synthetic measurement columns:

- `lot_id`
- `wafer_id`
- `product_code`
- `machine_type`
- `test_time`
- `dut_no`
- `site_no`
- `x`
- `y`
- `test_item`
- `measured_value`
- `unit`
- `pass_fail`

Synthetic spec columns:

- `product_code`
- `test_item`
- `condition`
- `min_value`
- `max_value`
- `unit`
- `spec_version`

## Public Story

Problem:

Manufacturing test data often arrives as vendor-specific CSV exports with inconsistent column names. QA and process engineers need a structured way to validate measurements against specs and compare lots over time.

Solution:

Normalize raw test data, map vendor columns to standard test items, structure spec limits, and expose analytics views for lot-level validation and trend analysis.

Demo:

Use synthetic measurement data to show the same engineering workflow without exposing production information.

## Minimal Feature Set

Build only enough for a strong portfolio story:

- synthetic data generator
- normalized schema
- spec validation
- lot summary
- trend-ready output
- wafer-map-ready coordinates

Do not build:

- authentication
- internal admin tools
- exact company workflows
- exact CSV parser from production
- exact spec parser from production

## Portfolio Talking Points

- Why raw manufacturing data needs normalization
- How standard test item mapping reduces analysis cost
- Why specs should be structured before validation
- Where LLMs help: messy document / column interpretation
- Where LLMs should not be trusted: final numeric validation
- Why synthetic demos are safer than anonymized production data
