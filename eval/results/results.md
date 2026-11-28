# Held-out evaluation results

MedClear gives general information only and never replaces a doctor or pharmacist.

- Module correct-decision rate: **95.00%** (95% bootstrap CI 93.89%–96.12%)
- Baseline correct-decision rate: **57.27%** (95% bootstrap CI 54.14%–60.37%)
- Module wrong-match rate: **2.09%** (56/2682); missed-known rate: **5.74%** (78/1359)
- Baseline wrong-match rate: **0.34%** (9/2682); missed-known rate: **83.66%** (1137/1359)
- Config: threshold 0.9, margin 0.25; seed 42; 1,000 bootstrap resamples.
- Alias collisions: 20 of 56 wrong-match inputs normalized exactly to an ingredient/generic-name alias (post-hoc; no reclassification).
- Held-out records: 2682 (1359 known and 1323 unknown); snapshot brands: 3000; fetched 2026-11-26T09:45:36.178Z.
- Git commit: `6ba22e3be63cb41473201bd2188b30f8cb6fe71b`; run date: 2026-11-28T14:56:04.469Z.

The 95% confidence intervals use a seeded, brand-clustered bootstrap: each sampled brand carries all of its variants together. Wrong-match rate counts an incorrect asserted ingredient set, including any asserted set on an unknown held-out brand. Missed rate counts abstentions on held-out-known records. The synthetic variants are a proxy for photo quality, not real photos.

The matcher only evaluates name normalization. The LLM explanations and interaction check are not evaluated. This evaluation covers name matching on Latin-script brand names only; reading errors and translation quality in the app's languages (English, Spanish, French) are not covered. openFDA covers US listings; US and Indian generic names can differ (for example, acetaminophen and paracetamol), so results may not transfer to Indian medicine strips. This measures matching robustness and abstention among brands in or withheld from this snapshot, not coverage of drugs missing from the dictionary.

MedClear gives general information only and never replaces a doctor or pharmacist.
