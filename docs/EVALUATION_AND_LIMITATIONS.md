# Evaluation and limitations

MedClear gives general information only and never replaces a doctor or pharmacist.

## Name lookup

The landing page includes a provider-free typed name lookup for two to six medicine names. It wraps the unchanged `matchMedicine` and `findDuplicateIngredients` functions with the full openFDA snapshot dictionary and unchanged `eval/config.json` parameters. It makes no LLM or third-party request and stores no names. The dictionary is a sample of 3,000 US brand names plus ingredient names; many common names may not be recognized. A not-recognized result means the name is unknown to this dictionary, and the duplicate check is marked incomplete when any name is not recognized. The UI itself has not been evaluated. The Spanish and French strings for the name lookup were written with AI and reviewed by a second AI model; they have not been reviewed by native speakers. MedClear gives general information only and never replaces a doctor or pharmacist.

## What was evaluated

This evaluation measures a TypeScript name matcher against a fixed snapshot of openFDA NDC brands. The reported held-out metrics score the matcher directly; they do not measure behavior of the live route integration. For each input, a decision is correct when its ingredient set exactly matches the snapshot label, or when it abstains for a held-out unknown brand. An incorrect asserted ingredient set is counted as a wrong match. An abstention on a known brand is counted as a missed known match.

The dictionary maps brand names to sorted ingredient sets and also maps ingredient names to themselves. Exact normalized matches are tried first. Fuzzy matches use normalized Levenshtein similarity and a character-trigram candidate index; a result is accepted only when its score and its margin over candidates with a different ingredient set meet the configured thresholds.

## Measured held-out result

The committed snapshot contains 3,000 seeded-sample brands. The stable brand hash split contains 1,690 train brands, 416 dev brands, 453 held-out-known brands, and 441 held-out-unknown brands. Three seeded synthetic variants per held-out brand produced 2,682 records: 1,359 known and 1,323 unknown.

| System | Correct decisions | 95% bootstrap CI | Wrong matches | Missed known |
| --- | ---: | ---: | ---: | ---: |
| Normalizer module | 95.00% (2,548/2,682) | 93.89%–96.12% | 2.09% (56/2,682) | 5.74% (78/1,359) |
| Exact lowercased, trimmed baseline | 57.27% (1,536/2,682) | 54.14%–60.37% | 0.34% (9/2,682) | 83.66% (1,137/1,359) |

The module used threshold **0.90** and margin **0.25**, selected by grid search on dev only. The dev dictionary withheld a deterministic half of dev brands as unknown examples for tuning abstention. The final dictionary includes train and dev brands plus held-out-known brands; held-out-unknown brands are removed. The held-out split was scored by `npm run eval:final`; it was run twice to confirm identical output. After the first run, only the bootstrap method changed to a seeded, **brand-clustered bootstrap** with 1,000 resamples, where all variants of each sampled brand move together. Point estimates did not change.

Full counts, split metadata, commit, date, seed, and configuration are in [`eval/results/results.json`](../eval/results/results.json); a readable summary is in [`eval/results/results.md`](../eval/results/results.md).

## Failure cases and potential harms

The saved top 15 held-out failures are in [`eval/results/failures.json`](../eval/results/failures.json). They are wrong matches on unknown brands whose names also occur as ingredient aliases in the dictionary. Examples include **carboxymethylcellulose sodium**, **ergocalciferol**, **house dust**, and **nitric acid**. The dictionary can resolve those strings exactly as ingredient names even though the split labels those brand records as unknown. **20 of 56 wrong-match inputs normalized exactly to an ingredient/generic-name alias.** This is a post-hoc observation and was not used to reclassify anything. This exposes a limit of string matching and of treating NDC brand labels as distinct from generic ingredient names.

Across all held-out records, the module asserted an incorrect set in 56 cases (2.09%) and abstained on 78 known-brand records (5.74%). The held-out wrong-match rate **exceeded the 2% dev constraint** used for tuning. A wrong name-to-ingredient assertion could hide a real duplicate ingredient or create a false warning; a missed or incorrect warning could create false reassurance. The baseline had fewer wrong matches (0.34%) but abstained on 83.66% of known records. These are matching metrics only; they do not measure whether a person was harmed or whether a warning would have changed a decision.

## Limits of this result

- **Synthetic image-noise proxy:** the three variants use seeded text changes such as case changes, `Tab.`/`Cap.` prefixes, strengths, one-character OCR-style edits, and extra spaces. They are a synthetic proxy for photo quality, not real photos. No prescription images were evaluated.
- **Language:** this evaluation covers name matching on Latin-script brand names only; reading errors and translation quality in the app's languages (English, Spanish, French) are not covered.
- **Data coverage:** openFDA describes US listings. This result may not transfer to Indian medicine strips. US and Indian generic naming can differ, for example acetaminophen versus paracetamol.
- **Dictionary coverage:** the evaluation measures matching robustness and abstention among brands in or withheld from this snapshot; it does not measure coverage of medicines missing from the dictionary. The 3,000-brand snapshot is a seeded sample of the 138,688 NDC rows returned when fetched.
- **Scope:** the held-out score measures `matchMedicine` with the split-reduced eval dictionary; the app uses all 3,000 snapshot brands, so the score is for the matcher, not the integrated `/api/check` route. The four `augmentDuplicates` checks are self-test cases in `eval:selftest`, not route-level tests. The app's LLM explanations and interaction check are not evaluated.
- **Label limits:** snapshot ingredients are public registry data, not a clinically reviewed annotation set. Product variants and broad NDC categories can produce unusual names or ingredient sets.

## Read-only wiring note

The LLM-produced medicine list is returned by `POST` in [`src/app/api/analyze/route.ts`](../src/app/api/analyze/route.ts) as `Analysis`, with `medicines: Medicine[]`; the `Medicine` type is inferred from `medicineSchema` in [`src/lib/medical.ts`](../src/lib/medical.ts). Medicines reach the safety route as a JSON `medicines` array, validated as 1–50 `Medicine` objects. LLM-produced duplicate warnings are returned by `POST` in [`src/app/api/check/route.ts`](../src/app/api/check/route.ts) as `SafetyResult`, specifically `duplicate_ingredients`; each entry has `ingredient: string`, `medicines: string[]`, and `explanation: string`. The route also returns `interactions` and `ask_pharmacist`. The integration below only augments `duplicate_ingredients`.

MedClear gives general information only and never replaces a doctor or pharmacist.

## Integration

The name matcher augments `duplicate_ingredients` in the live `/api/check` route. It is additive-only: it keeps every LLM duplicate entry in the same order and adds a deterministic entry only when at least two medicine names match and share a normalized ingredient. If matching throws an error, the route returns the LLM result unchanged. `ENABLE_NAME_MATCHER` controls the integration; it is on by default, and the string `false` disables it. No environment value is stored in the repository.

The route loads all 3,000 brands in the committed openFDA snapshot and their ingredient-name aliases, using the unchanged evaluation threshold and margin. The snapshot covers US listings, so brand coverage may not transfer to Indian medicine strips. Wrong matches can add a false duplicate alert; the held-out wrong-match rate was 2.09%, above the 2% dev constraint. The integration does not evaluate or change interactions, explanations, or sample data. Sample mode already has a static duplicate warning; its data bypasses `/api/check`, and the matcher added no warning when manually applied to the sample names.

The built server route bundle grew from 12,488 bytes to 294,911 bytes (**+282,423 bytes, about 276 KiB**) after including the snapshot-backed dictionary. The source snapshot is 369,836 bytes. This is server-route output; no client bundle imports the dictionary.

MedClear gives general information only and never replaces a doctor or pharmacist.
