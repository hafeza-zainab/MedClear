// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { execFileSync } from "node:child_process";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { buildDictionary, bootstrapCI, classifyBrand, DATA_PATH, normalizeName, recordsFor, scoreRecords, summarize, type EvalConfig, type Snapshot } from "./common.ts";

const snapshot = JSON.parse(await readFile(DATA_PATH, "utf8")) as Snapshot;
const config = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8")) as EvalConfig;
const dictionary = buildDictionary(snapshot, (brand) => classifyBrand(brand) !== "heldout-unknown");
const records = recordsFor(snapshot, ["heldout-known", "heldout-unknown"]);
const scored = scoreRecords(records, dictionary, config);
const stats = summarize(scored);
const ci = bootstrapCI(scored, config.seed, 1000);
const baselineCI = bootstrapCI(scored.map((row) => ({ ...row, correct: row.baselineCorrect })), config.seed, 1000);
const ingredientAliases = new Set(Object.values(snapshot.brands).flatMap((ingredients) => ingredients.map(normalizeName)));
const wrongAliasInputs = scored.filter((row) => row.wrong && row.result.method === "exact" && ingredientAliases.has(normalizeName(row.record.input))).length;
const splitSizes = Object.fromEntries(["train", "dev", "heldout-known", "heldout-unknown"].map((split) => [split, Object.keys(snapshot.brands).filter((brand) => classifyBrand(brand) === split).length]));
const gitCommit = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const result = {
  task: "noisy medicine-name matching and abstention against a fixed openFDA brand snapshot",
  seed: config.seed,
  config: { threshold: config.threshold, margin: config.margin },
  splitSizes,
  exampleCounts: { heldoutRecords: stats.count, knownRecords: stats.known, unknownRecords: stats.unknown },
  snapshotDate: snapshot.fetchedAt,
  snapshotBrands: Object.keys(snapshot.brands).length,
  gitCommit,
  runDate: new Date().toISOString(),
  headline: { moduleCorrectDecisionRate: stats.correctRate, module95PercentBootstrapCI: ci, baselineCorrectDecisionRate: stats.baselineCorrectRate, baseline95PercentBootstrapCI: baselineCI },
  module: { correct: stats.correct, wrongMatches: stats.wrong, wrongMatchRate: stats.wrongRate, missedKnown: stats.missed, missedRateAmongKnown: stats.missedRate },
  baseline: { correct: stats.baselineCorrect, wrongMatches: stats.baselineWrong, wrongMatchRate: stats.baselineWrongRate, missedKnown: stats.baselineMissed, missedRateAmongKnown: stats.baselineMissedRate },
  ciResamples: 1000,
  bootstrapUnit: "brand clusters; all variants for each sampled brand move together",
  wrongMatchesOnIngredientAliasInputs: wrongAliasInputs,
  wrongMatchDefinition: "Any non-null ingredient set that differs from the expected set, including any assertion for an unknown held-out brand.",
  missedDefinition: "Abstention on a held-out-known brand; denominator is held-out-known records.",
};
const failures = scored
  .filter((row) => !row.correct)
  .sort((a, b) => Number(b.wrong) - Number(a.wrong) || b.result.score - a.result.score || a.record.brand.localeCompare(b.record.brand))
  .slice(0, 15)
  .map((row) => ({ brand: row.record.brand, input: row.record.input, variant: row.record.variant, expected: row.record.expected, actual: row.result.ingredients, matchedName: row.result.matchedName, method: row.result.method, score: row.result.score, failure: row.wrong ? "wrong-match" : "abstain-on-known" }));
await mkdir(new URL("./results/", import.meta.url), { recursive: true });
await writeFile(new URL("./results/results.json", import.meta.url), `${JSON.stringify(result, null, 2)}\n`, "utf8");
const pct = (value: number) => `${(value * 100).toFixed(2)}%`;
const md = `# Held-out evaluation results\n\nMedClear gives general information only and never replaces a doctor or pharmacist.\n\n- Module correct-decision rate: **${pct(stats.correctRate)}** (95% bootstrap CI ${pct(ci[0])}–${pct(ci[1])})\n- Baseline correct-decision rate: **${pct(stats.baselineCorrectRate)}** (95% bootstrap CI ${pct(baselineCI[0])}–${pct(baselineCI[1])})\n- Module wrong-match rate: **${pct(stats.wrongRate)}** (${stats.wrong}/${stats.count}); missed-known rate: **${pct(stats.missedRate)}** (${stats.missed}/${stats.known})\n- Baseline wrong-match rate: **${pct(stats.baselineWrongRate)}** (${stats.baselineWrong}/${stats.count}); missed-known rate: **${pct(stats.baselineMissedRate)}** (${stats.baselineMissed}/${stats.known})\n- Config: threshold ${config.threshold}, margin ${config.margin}; seed ${config.seed}; 1,000 bootstrap resamples.\n- Alias collisions: ${wrongAliasInputs} of ${stats.wrong} wrong-match inputs normalized exactly to an ingredient/generic-name alias (post-hoc; no reclassification).\n- Held-out records: ${stats.count} (${stats.known} known and ${stats.unknown} unknown); snapshot brands: ${Object.keys(snapshot.brands).length}; fetched ${snapshot.fetchedAt}.\n- Git commit: \`${gitCommit}\`; run date: ${result.runDate}.\n\nThe 95% confidence intervals use a seeded, brand-clustered bootstrap: each sampled brand carries all of its variants together. Wrong-match rate counts an incorrect asserted ingredient set, including any asserted set on an unknown held-out brand. Missed rate counts abstentions on held-out-known records. The synthetic variants are a proxy for photo quality, not real photos.\n\nThe matcher only evaluates name normalization. The LLM explanations and interaction check are not evaluated. This evaluation covers name matching on Latin-script brand names only; reading errors and translation quality in the app's languages (English, Spanish, French) are not covered. openFDA covers US listings; US and Indian generic names can differ (for example, acetaminophen and paracetamol), so results may not transfer to Indian medicine strips. This measures matching robustness and abstention among brands in or withheld from this snapshot, not coverage of drugs missing from the dictionary.\n\nMedClear gives general information only and never replaces a doctor or pharmacist.\n`;
await writeFile(new URL("./results/results.md", import.meta.url), md, "utf8");
await writeFile(new URL("./results/failures.json", import.meta.url), `${JSON.stringify({ top: 15, failures }, null, 2)}\n`, "utf8");
console.log(JSON.stringify(result, null, 2));
