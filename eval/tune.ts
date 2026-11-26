// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { readFile, writeFile } from "node:fs/promises";
import { buildDictionary, classifyBrand, DATA_PATH, isDevUnknown, recordsFor, SEED, type Snapshot } from "./common.ts";
import { normalizeName, rankMedicineCandidates } from "../src/lib/normalizer/index.ts";

const snapshot = JSON.parse(await readFile(DATA_PATH, "utf8")) as Snapshot;
const dictionary = buildDictionary(snapshot, (brand) => classifyBrand(brand) !== "heldout-unknown" && !isDevUnknown(brand));
const records = recordsFor(snapshot, ["dev"]);
const profiles = records.map((record) => {
  const exact = dictionary[normalizeName(record.input)];
  const ranked = exact ? [] : rankMedicineCandidates(record.input, dictionary);
  const best = exact ? { name: normalizeName(record.input), ingredients: exact, score: 1 } : ranked[0];
  const competitor = best && ranked.find((candidate) => candidate.ingredients.join("\0") !== best.ingredients.join("\0"));
  return { record, best, competitorScore: competitor?.score ?? 0 };
});
const candidates: Array<{ threshold: number; margin: number; stats: ReturnType<typeof summarize> }> = [];
for (let threshold = 0.5; threshold <= 0.991; threshold += 0.025) {
  for (let margin = 0; margin <= 0.501; margin += 0.025) {
    const t = Number(threshold.toFixed(3));
    const m = Number(margin.toFixed(3));
    let correct = 0;
    let wrong = 0;
    let missed = 0;
    let known = 0;
    for (const profile of profiles) {
      const accepted = profile.best && profile.best.score >= t && profile.best.score - profile.competitorScore >= m;
      const actual = accepted ? profile.best!.ingredients : null;
      const expected = profile.record.expected;
      const isCorrect = actual === null ? expected === null : expected !== null && actual.length === expected.length && actual.every((v, i) => v === expected[i]);
      if (isCorrect) correct += 1;
      if (actual !== null && !isCorrect) wrong += 1;
      if (expected !== null) {
        known += 1;
        if (actual === null) missed += 1;
      }
    }
    const stats = {
      count: records.length,
      correct,
      correctRate: records.length ? correct / records.length : 0,
      wrong,
      wrongRate: records.length ? wrong / records.length : 0,
      missed,
      missedRate: known ? missed / known : 0,
    } as ReturnType<typeof summarize>;
    candidates.push({ threshold: t, margin: m, stats });
  }
}
const eligible = candidates.filter((candidate) => candidate.stats.wrongRate <= 0.02);
const pool = eligible.length ? eligible : candidates;
pool.sort((a, b) => b.stats.correctRate - a.stats.correctRate || a.stats.wrongRate - b.stats.wrongRate || b.threshold - a.threshold || b.margin - a.margin);
const chosen = pool[0];
const config = {
  seed: SEED,
  threshold: chosen.threshold,
  margin: chosen.margin,
  objective: "maximize dev correct-decision rate subject to wrong-match rate <= 2%",
  tunedOn: "dev",
  devRecords: records.length,
  devBrands: new Set(records.map((record) => record.brand)).size,
  devUnknownBrands: [...new Set(records.filter((record) => record.expected === null).map((record) => record.brand))].length,
  devSummary: chosen.stats,
};
await writeFile(new URL("./config.json", import.meta.url), `${JSON.stringify(config, null, 2)}\n`, "utf8");
console.log(JSON.stringify(config, null, 2));
