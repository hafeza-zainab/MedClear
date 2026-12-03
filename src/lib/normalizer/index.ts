/** Deterministic medicine-name matching and duplicate-detection utilities. */

export type MatchMethod = "exact" | "fuzzy" | "abstain";

export type MatchResult = {
  ingredients: string[] | null;
  matchedName: string | null;
  score: number;
  method: MatchMethod;
};

export type MatchOptions = {
  threshold: number;
  margin: number;
};

export type MedicineDictionary = Record<string, string[]>;

export type CandidateScore = { name: string; ingredients: string[]; score: number };

export type DuplicateIngredient = {
  ingredient: string;
  medicineIndexes: number[];
};

export type LlmDuplicateIngredient = {
  ingredient: string;
  medicines: string[];
  explanation: string;
};

export type NamedMedicine = { name: string };

const PREFIX_PATTERN = /^(?:(?:tab(?:let)?|cap(?:sule)?|syp(?:up)?|inj(?:ection)?)\.?\s+)+/i;
const STRENGTH_PATTERN = /\b\d+(?:\.\d+)?\s*(?:mcg|μg|µg|mg|g|kg|ml|mL|l|iu|units?|%)(?:\s*\/\s*\d+(?:\.\d+)?\s*(?:mcg|μg|µg|mg|g|ml|mL|l|iu|units?))?\b/gi;
const FORM_WORDS = new Set([
  "tablet", "tablets", "tab", "tabs", "capsule", "capsules", "cap", "caps",
  "syrup", "syp", "injection", "injectable", "inj", "solution", "suspension",
  "oral", "drop", "drops", "cream", "ointment", "gel", "lotion", "spray",
  "inhaler", "powder", "sachet", "chewable", "dispersible", "extended", "release",
  "patch", "lozenge", "suppository", "pessary", "transdermal", "ophthalmic", "otic",
  "vaginal", "rectal", "topical", "intravenous", "intramuscular", "nasal", "granules",
  "elixir", "ampoule", "ampoules", "vial", "vials",
]);

/** Normalize a printed medicine name, removing common dosage and form noise. */
export function normalizeName(raw: string): string {
  return raw
    .toLowerCase()
    .replace(PREFIX_PATTERN, "")
    .replace(STRENGTH_PATTERN, " ")
    .replace(/[()[\]{}]/g, " ")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .split(/\s+/)
    .filter((word) => word && !FORM_WORDS.has(word))
    .join(" ")
    .trim();
}

/** Build a full snapshot dictionary with normalized brand and generic aliases. */
export function buildMedicineDictionary(brands: Record<string, string[]>): MedicineDictionary {
  const dictionary: MedicineDictionary = {};
  const genericAliases = new Set<string>();
  for (const [brand, ingredients] of Object.entries(brands)) {
    const normalizedBrand = normalizeName(brand);
    const normalizedIngredients = [...new Set(ingredients.map(normalizeName).filter(Boolean))].sort();
    if (normalizedBrand && normalizedIngredients.length) dictionary[normalizedBrand] = normalizedIngredients;
    for (const ingredient of normalizedIngredients) genericAliases.add(ingredient);
  }
  for (const alias of genericAliases) {
    if (!Object.hasOwn(dictionary, alias)) dictionary[alias] = [alias];
  }
  return dictionary;
}

function trigrams(value: string): string[] {
  const padded = `^${value}$`;
  if (padded.length < 3) return [padded];
  const result: string[] = [];
  for (let i = 0; i <= padded.length - 3; i += 1) result.push(padded.slice(i, i + 3));
  return result;
}

const trigramIndexes = new WeakMap<MedicineDictionary, Map<string, Set<string>>>();

function buildTrigramIndex(dictionary: MedicineDictionary): Map<string, Set<string>> {
  const cached = trigramIndexes.get(dictionary);
  if (cached) return cached;
  const index = new Map<string, Set<string>>();
  for (const name of Object.keys(dictionary)) {
    for (const gram of trigrams(name)) {
      const names = index.get(gram) ?? new Set<string>();
      names.add(name);
      index.set(gram, names);
    }
  }
  trigramIndexes.set(dictionary, index);
  return index;
}

function normalizedLevenshtein(left: string, right: string): number {
  if (left === right) return 1;
  const maxLength = Math.max(left.length, right.length);
  if (!maxLength) return 1;
  let previous = Array.from({ length: right.length + 1 }, (_, i) => i);
  for (let i = 1; i <= left.length; i += 1) {
    const current = [i];
    for (let j = 1; j <= right.length; j += 1) {
      current[j] = Math.min(
        current[j - 1] + 1,
        previous[j] + 1,
        previous[j - 1] + (left[i - 1] === right[j - 1] ? 0 : 1),
      );
    }
    previous = current;
  }
  return 1 - previous[right.length] / maxLength;
}

function sameIngredients(left: string[], right: string[]): boolean {
  return left.length === right.length && left.every((ingredient, index) => ingredient === right[index]);
}

function abstain(score = 0): MatchResult {
  return { ingredients: null, matchedName: null, score, method: "abstain" };
}

/** Match a raw name against a dictionary keyed by normalizeName(name). */
export function matchMedicine(
  raw: string,
  dictionary: MedicineDictionary,
  opts: MatchOptions,
): MatchResult {
  const query = normalizeName(raw);
  if (!query) return abstain();
  const exactIngredients = dictionary[query];
  if (exactIngredients) {
    return { ingredients: [...exactIngredients], matchedName: query, score: 1, method: "exact" };
  }
  const ranked = rankMedicineCandidates(raw, dictionary);
  const best = ranked[0];
  if (!best || best.score < opts.threshold) return abstain(best?.score ?? 0);

  const competingScore = ranked.find((candidate) => !sameIngredients(candidate.ingredients, best.ingredients))?.score ?? 0;
  if (best.score - competingScore < opts.margin) return abstain(best.score);

  return { ingredients: [...best.ingredients], matchedName: best.name, score: best.score, method: "fuzzy" };
}

/** Ranked fuzzy candidates, exposed for efficient offline threshold tuning. */
export function rankMedicineCandidates(raw: string, dictionary: MedicineDictionary): CandidateScore[] {
  const query = normalizeName(raw);
  if (!query || dictionary[query]) return [];
  const index = buildTrigramIndex(dictionary);
  const candidates = new Set<string>();
  for (const gram of trigrams(query)) {
    for (const name of index.get(gram) ?? []) candidates.add(name);
  }
  return [...candidates]
    .map((name) => ({ name, ingredients: dictionary[name], score: normalizedLevenshtein(query, name) }))
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name));
}

/** Return shared ingredient groups. Any abstention suppresses the result. */
export function findDuplicateIngredients(results: MatchResult[]): DuplicateIngredient[] {
  if (results.some((result) => result.ingredients === null)) return [];
  const ingredientMedicines = new Map<string, number[]>();
  results.forEach((result, medicineIndex) => {
    for (const ingredient of result.ingredients ?? []) {
      const indexes = ingredientMedicines.get(ingredient) ?? [];
      indexes.push(medicineIndex);
      ingredientMedicines.set(ingredient, indexes);
    }
  });
  return [...ingredientMedicines.entries()]
    .filter(([, indexes]) => indexes.length > 1)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([ingredient, medicineIndexes]) => ({ ingredient, medicineIndexes }));
}
