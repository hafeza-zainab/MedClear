# Phase 0 diagnostic

## Finding: PATH B

MedClear has no deterministic, pure function that maps a medicine or brand name
to active ingredients. Ingredient interpretation is performed by the language
model, so there is no existing function that an offline evaluation adapter can
call without the web server or model credentials.

## Relevant code

- `src/app/api/analyze/route.ts`, `POST(request: Request)`: accepts a multipart
  image upload and a language value. The route calls the configured LLM to read
  the image, then validates and returns an `Analysis`. Each medicine has a
  `name: string` and `strength: string`; the schema has no active-ingredient
  field. This is model-backed image extraction, not a name-to-ingredient
  mapping function.
- `src/lib/medical.ts`, `analysisSchema` / `medicineSchema`: validates the
  model's analysis. The `Medicine` output includes the extracted name and
  strength but no ingredient set.
- `src/app/api/check/route.ts`, `POST(request: Request)`: accepts an array of
  validated `Medicine` objects and calls the configured LLM. It returns a
  `SafetyResult` containing `duplicate_ingredients`, `interactions`, and
  `ask_pharmacist`. This is the duplicate-ingredient check, but it is not a
  deterministic function and does not provide a callable offline
  name-to-ingredient normalizer.

## Types and evaluation consequence

The analysis input is an image upload (`multipart/form-data`) plus a language
value; the validated output is `Analysis`, including `medicines: Medicine[]`.
The duplicate check input is `Medicine[]`; its output is `SafetyResult`. No
existing function has the requested `string -> ingredient set` input/output
contract. Evaluating a copied implementation would not measure the app's real
normalization behavior, so the evaluation must stop here.

## Runner

The repository already uses standalone Node.js scripts (`.mjs`) and has Node.js
as its runtime. No dependency is needed for this diagnostic. No TypeScript eval
runner was added.

## What would be needed to continue

MedClear would first need an approved deterministic name-to-ingredient function
that can be imported without the LLM or web server, with a stable input/output
contract. Then an evaluation could call that exact function through a thin
adapter. That would require changing app source, which this task explicitly
forbids.

MedClear gives general information only and never replaces a doctor or
pharmacist.
