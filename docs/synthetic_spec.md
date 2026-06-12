# Synthetic CP Test Specification

This document is synthetic and safe for public demo use.

Modeled on a generic *isolated gate driver* type part. Item names are standard
datasheet parameters; every limit, condition, and value here is synthetic.

## Product

Product code: `DEMO-DRV-A`

## Spec Version

Version: `DEMO-SPEC-1.0`

Effective date: `2026-01-01`

## Electrical Test Items

| Item | Condition | Min | Max | Unit |
|------|-----------|------|------|------|
| IDDH | VDD = nominal, output high | 2.00 | 5.00 | mA |
| IDDL | VDD = nominal, output low | 1.50 | 4.00 | mA |
| tpdLH | input low -> high | 40.0 | 160.0 | ns |
| tpdHL | input high -> low | 40.0 | 160.0 | ns |
| UVLO(+) | VDD rising threshold | 10.00 | 14.00 | V |
| RP_ON | output pull-up on-resistance | 0.50 | 2.00 | ohm |
| IL | output floating leakage | -2.00 | 2.00 | uA |

## Notes

- Item names are industry-generic gate-driver parameters (IDDH, tpd, UVLO, Ron, IL).
- All limits, conditions, and values are intentionally fake.
- They are not derived from any real product or internal spec.
- The document exists only to demonstrate spec parsing and validation flow.
