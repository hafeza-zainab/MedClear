# openFDA NDC snapshot

- Source: https://api.fda.gov/drug/ndc.json
- Fields verified in a live response: `brand_name`, `active_ingredients[].name`, and `active_ingredients[].strength`. Ingredient identity is based on the name; strengths are excluded.
- Fetch date: 2026-11-26T09:45:36.178Z
- openFDA last updated: 2026-11-25
- License: CC0 / public domain as described by [openFDA Data Licensing](https://open.fda.gov/license/).
- Rows fetched: 138688 of 138688 NDC rows reported by the API; unique normalized brands with ingredients before cap: 38356; retained: 3000 (seeded shuffle, seed 42, cap 3000).
- Snapshot is committed for offline, reproducible evaluation.

MedClear gives general information only and never replaces a doctor or pharmacist.
