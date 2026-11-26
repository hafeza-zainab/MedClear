// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { readFile } from "node:fs/promises";
import { buildDictionary, classifyBrand, DATA_PATH, isDevUnknown, recordsFor, scoreRecords, summarize, SEED, type EvalConfig, type Snapshot } from "./common.ts";

const snapshot = JSON.parse(await readFile(DATA_PATH, "utf8")) as Snapshot;
const dictionary = buildDictionary(snapshot, (brand) => classifyBrand(brand) !== "heldout-unknown" && !isDevUnknown(brand));
const records = recordsFor(snapshot, ["dev"]);
let config: EvalConfig = { seed: SEED, threshold: 0.72, margin: 0.04 };
try {
  config = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8")) as EvalConfig;
} catch { /* Before the first tune run, use the documented deterministic defaults. */ }
const scored = scoreRecords(records, dictionary, config);
console.log(JSON.stringify({ split: "dev", seed: SEED, examples: records.length, ...summarize(scored) }, null, 2));
console.log("\nFailure examples (first 12):");
for (const row of scored.filter((item) => !item.correct).slice(0, 12)) {
  console.log(JSON.stringify({ brand: row.record.brand, input: row.record.input, expected: row.record.expected, actual: row.result.ingredients, method: row.result.method, score: row.result.score }));
}
