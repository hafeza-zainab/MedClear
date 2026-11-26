# Evaluation and limitations

MedClear gives general information only and never replaces a doctor or pharmacist.

## What was evaluated

This evaluation measures a new standalone TypeScript name matcher against a fixed snapshot of openFDA NDC brands. The module is not wired into MedClear, and it does not change app behavior. For each input, a decision is correct when its ingredient set exactly matches the snapshot label, or when it abstains for a held-out unknown brand. An incorrect asserted ingredient set is counted as a wrong match. An abstention on a known brand is counted as a missed known match.

The dictionary maps brand names to sorted ingredient sets and also maps ingredient names to themselves. Exact normalized matches are tried first. Fuzzy matches use normalized Levenshtein similarity and a character-trigram candidate index; a result is accepted only when its score and its margin over candidates with a different ingredient set meet the configured thresholds.

## Measured held-out result

The committed snapshot contains 3,000 seeded-sample brands. The stable brand hash split contains 1,690 train brands, 416 dev brands, 453 held-out-known brands, and 441 held-out-unknown brands. Three seeded synthetic variants per held-out brand produced 2,682 records: 1,359 known and 1,323 unknown.

| System | Correct decisions | 95% bootstrap CI | Wrong matches | Missed known |
| --- | ---: | ---: | ---: | ---: |
| Normalizer module | 95.00% (2,548/2,682) | 94.15%–95.79% | 2.09% (56/2,682) | 5.74% (78/1,359) |
| Exact lowercased, trimmed baseline | 57.27% (1,536/2,682) | 55.37%–59.21% | 0.34% (9/2,682) | 83.66% (1,137/1,359) |

The module used threshold **0.90** and margin **0.25**, selected by grid search on dev only. The dev dictionary withheld a deterministic half of dev brands as unknown examples for tuning abstention. The final dictionary includes train and dev brands plus held-out-known brands; held-out-unknown brands are removed. The held-out split was scored only by `npm run eval:final`. The confidence intervals use 1,000 seeded bootstrap resamples over held-out records. The second final run reproduced the same metric values and interval.

Full counts, split metadata, commit, date, seed, and configuration are in [`eval/results/results.json`](../eval/results/results.json); a readable summary is in [`eval/results/results.md`](../eval/results/results.md).

## Failure cases and potential harms

The saved top 15 held-out failures are in [`eval/results/failures.json`](../eval/results/failures.json). They are wrong matches on unknown brands whose names also occur as ingredient aliases in the dictionary. Examples include **carboxymethylcellulose sodium**, **ergocalciferol**, **house dust**, and **nitric acid**. The dictionary can resolve those strings exactly as ingredient names even though the split labels those brand records as unknown. This exposes a limit of string matching and of treating NDC brand labels as distinct from generic ingredient names.

Across all held-out records, the module asserted an incorrect set in 56 cases (2.08%) and abstained on 78 known-brand records (5.80%). A wrong name-to-ingredient assertion could hide a real duplicate ingredient or create a false warning; a missed or incorrect warning could create false reassurance. The baseline had fewer wrong matches (0.33%) but abstained on 83.11% of known records. These are matching metrics only; they do not measure whether a person was harmed or whether a warning would have changed a decision.

## Limits of this result

- **Synthetic image-noise proxy:** the three variants use seeded text changes such as case changes, `Tab.`/`Cap.` prefixes, strengths, one-character OCR-style edits, and extra spaces. They are a synthetic proxy for photo quality, not real photos. No prescription images were evaluated.
- **Language:** English, Hindi, and Marathi reading and translation errors are not covered.
- **Data coverage:** openFDA describes US listings. This result may not transfer to Indian medicine strips. US and Indian generic naming can differ, for example acetaminophen versus paracetamol.
- **Dictionary coverage:** the evaluation measures matching robustness and abstention among brands in or withheld from this snapshot; it does not measure coverage of medicines missing from the dictionary. The 3,000-brand snapshot is a seeded sample of the 138,688 NDC rows returned when fetched.
- **Scope:** only standalone name normalization and duplicate ingredient intersection logic are evaluated. The app's LLM explanations and interaction check are not evaluated. The module is not connected to the app.
- **Label limits:** snapshot ingredients are public registry data, not a clinically reviewed annotation set. Product variants and broad NDC categories can produce unusual names or ingredient sets.

## Read-only wiring note

The LLM-produced medicine list is returned by `POST` in [`src/app/api/analyze/route.ts`](../src/app/api/analyze/route.ts) as `Analysis`, with `medicines: Medicine[]`; the `Medicine` type is inferred from `medicineSchema` in [`src/lib/medical.ts`](../src/lib/medical.ts). LLM-produced duplicate warnings are returned by `POST` in [`src/app/api/check/route.ts`](../src/app/api/check/route.ts) as `SafetyResult`, specifically `duplicate_ingredients`; that route also returns `interactions` and `ask_pharmacist`. This evaluation leaves both routes unchanged.

MedClear gives general information only and never replaces a doctor or pharmacist.
