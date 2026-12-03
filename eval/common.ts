// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { createHash } from "node:crypto";
import { matchMedicine, normalizeName, type MedicineDictionary, type MatchResult } from "../src/lib/normalizer/index.ts";

export const SEED = 42;
export const DATA_PATH = new URL("./data/openfda_brands.json", import.meta.url);

export type Snapshot = {
  fetchedAt: string;
  totalBrands: number;
  brands: Record<string, string[]>;
};

export type Split = "train" | "dev" | "heldout-known" | "heldout-unknown";

export type EvalRecord = {
  brand: string;
  input: string;
  expected: string[] | null;
  split: Split;
  variant: string;
};

export type EvalConfig = { seed: number; threshold: number; margin: number };

export type ScoredRecord = {
  record: EvalRecord;
  result: MatchResult;
  baseline: string[] | null;
  correct: boolean;
  baselineCorrect: boolean;
  wrong: boolean;
  baselineWrong: boolean;
  missed: boolean;
  baselineMissed: boolean;
};

export function stableHash(value: string, seed = SEED): number {
  const digest = createHash("sha256").update(`${seed}:${value}`).digest();
  return digest.readUInt32BE(0) / 0x1_0000_0000;
}

export function classifyBrand(name: string): Split {
  const normalized = normalizeName(name);
  const primary = stableHash(normalized, SEED);
  if (primary >= 0.7) return stableHash(`heldout:${normalized}`, SEED) < 0.5 ? "heldout-known" : "heldout-unknown";
  return stableHash(`dev:${normalized}`, SEED) < 0.2 ? "dev" : "train";
}

export function isDevUnknown(name: string): boolean {
  const normalized = normalizeName(name);
  return classifyBrand(name) === "dev" && stableHash(`dev-unknown:${normalized}`, SEED) < 0.5;
}

function randomFor(seed: number, value: string): () => number {
  let state = (Math.floor(stableHash(value, seed) * 0xffff_ffff) || 0x6d2b79f5) >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

export function noisyVariants(brand: string, seed = SEED): Array<{ input: string; variant: string }> {
  const rand = randomFor(seed, brand);
  const types = ["case", "prefix", "strength", "ocr", "spaces"];
  const variants: Array<{ input: string; variant: string }> = [];
  for (let index = 0; index < 3; index += 1) {
    const kind = types[Math.floor(rand() * types.length)];
    let input = brand;
    if (kind === "case") input = rand() < 0.5 ? brand.toUpperCase() : brand.toLowerCase();
    if (kind === "prefix") input = `${rand() < 0.5 ? "Tab." : "Cap."} ${brand}`;
    if (kind === "strength") input = `${brand} ${[250, 500, 650, 1000][Math.floor(rand() * 4)]} mg`;
    if (kind === "ocr") {
      const chars = [...brand];
      const positions = chars.map((char, i) => (/[a-z]/i.test(char) ? i : -1)).filter((i) => i >= 0);
      if (positions.length) {
        const position = positions[Math.floor(rand() * positions.length)];
        const operation = Math.floor(rand() * 3);
        if (operation === 0) chars[position] = chars[position] === "o" ? "0" : "o";
        else if (operation === 1 && chars.length > 2) chars.splice(position, 1);
        else if (position + 1 < chars.length && /[a-z]/i.test(chars[position + 1])) {
          [chars[position], chars[position + 1]] = [chars[position + 1], chars[position]];
        } else chars[position] = chars[position] === "a" ? "e" : "a";
        input = chars.join("");
      }
    }
    if (kind === "spaces") input = `  ${brand.replace(/\s/g, "   ")}  `;
    variants.push({ input, variant: kind });
  }
  return variants;
}

export function buildDictionary(snapshot: Snapshot, include: (brand: string) => boolean): MedicineDictionary {
  const dictionary: MedicineDictionary = {};
  const genericNames = new Set<string>();
  for (const [brand, ingredients] of Object.entries(snapshot.brands)) {
    if (!include(brand)) continue;
    const normalizedBrand = normalizeName(brand);
    if (normalizedBrand) dictionary[normalizedBrand] = [...ingredients].sort();
    for (const ingredient of ingredients) {
      const normalizedIngredient = normalizeName(ingredient);
      if (normalizedIngredient) genericNames.add(normalizedIngredient);
    }
  }
  for (const genericName of genericNames) {
    if (!Object.hasOwn(dictionary, genericName)) dictionary[genericName] = [genericName];
  }
  return dictionary;
}

export function recordsFor(snapshot: Snapshot, splits: Split[]): EvalRecord[] {
  const allowed = new Set(splits);
  const records: EvalRecord[] = [];
  for (const brand of Object.keys(snapshot.brands).sort()) {
    const split = classifyBrand(brand);
    if (!allowed.has(split)) continue;
    const expected = split === "heldout-unknown" || (split === "dev" && isDevUnknown(brand)) ? null : snapshot.brands[brand];
    for (const variant of noisyVariants(brand, SEED)) {
      records.push({ brand, input: variant.input, expected, split, variant: variant.variant });
    }
  }
  return records;
}

export function baselineLookup(raw: string, dictionary: MedicineDictionary): string[] | null {
  return dictionary[raw.trim().toLowerCase()] ? [...dictionary[raw.trim().toLowerCase()]] : null;
}

export function scoreRecords(records: EvalRecord[], dictionary: MedicineDictionary, config: EvalConfig): ScoredRecord[] {
  return records.map((record) => {
    const result = matchMedicine(record.input, dictionary, config);
    const baseline = baselineLookup(record.input, dictionary);
    const same = (actual: string[] | null, expected: string[] | null) =>
      actual === null ? expected === null : expected !== null && actual.length === expected.length && actual.every((v, i) => v === expected[i]);
    const correct = same(result.ingredients, record.expected);
    const baselineCorrect = same(baseline, record.expected);
    const wrong = result.ingredients !== null && !correct;
    const baselineWrong = baseline !== null && !baselineCorrect;
    const missed = record.expected !== null && result.ingredients === null;
    const baselineMissed = record.expected !== null && baseline === null;
    return { record, result, baseline, correct, baselineCorrect, wrong, baselineWrong, missed, baselineMissed };
  });
}

export function summarize(rows: ScoredRecord[]) {
  const count = rows.length;
  const known = rows.filter((row) => row.record.expected !== null).length;
  const pct = (n: number, denominator: number) => denominator ? n / denominator : 0;
  return {
    count,
    correct: rows.filter((row) => row.correct).length,
    correctRate: pct(rows.filter((row) => row.correct).length, count),
    wrong: rows.filter((row) => row.wrong).length,
    wrongRate: pct(rows.filter((row) => row.wrong).length, count),
    missed: rows.filter((row) => row.missed).length,
    missedRate: pct(rows.filter((row) => row.missed).length, known),
    baselineCorrect: rows.filter((row) => row.baselineCorrect).length,
    baselineCorrectRate: pct(rows.filter((row) => row.baselineCorrect).length, count),
    baselineWrong: rows.filter((row) => row.baselineWrong).length,
    baselineWrongRate: pct(rows.filter((row) => row.baselineWrong).length, count),
    baselineMissed: rows.filter((row) => row.baselineMissed).length,
    baselineMissedRate: pct(rows.filter((row) => row.baselineMissed).length, known),
    known,
    unknown: count - known,
  };
}

export function bootstrapCI(rows: ScoredRecord[], seed = SEED, resamples = 1000): [number, number] {
  if (!rows.length) return [0, 0];
  const clusters = new Map<string, number[]>();
  for (const row of rows) {
    const values = clusters.get(row.record.brand) ?? [];
    values.push(row.correct ? 1 : 0);
    clusters.set(row.record.brand, values);
  }
  const brandClusters = [...clusters.values()];
  let state = (seed ^ 0xa5a5a5a5) >>> 0;
  const random = () => {
    state ^= state << 13; state ^= state >>> 17; state ^= state << 5;
    return (state >>> 0) / 0x1_0000_0000;
  };
  const samples: number[] = [];
  for (let sample = 0; sample < resamples; sample += 1) {
    let sum = 0;
    let recordCount = 0;
    for (let i = 0; i < brandClusters.length; i += 1) {
      const cluster = brandClusters[Math.floor(random() * brandClusters.length)];
      sum += cluster.reduce((clusterSum, correct) => clusterSum + correct, 0);
      recordCount += cluster.length;
    }
    samples.push(recordCount ? sum / recordCount : 0);
  }
  samples.sort((a, b) => a - b);
  return [samples[Math.floor(0.025 * resamples)], samples[Math.min(resamples - 1, Math.floor(0.975 * resamples))]];
}

export { matchMedicine, normalizeName };
