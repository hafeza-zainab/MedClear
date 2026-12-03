// @ts-expect-error Node's native TypeScript runner requires explicit .ts extensions.
import { findDuplicateIngredients, matchMedicine, type MatchOptions, type MedicineDictionary, type MatchMethod, type MatchResult } from "./normalizer/index.ts";
// @ts-expect-error Node's native TypeScript runner requires explicit .ts extensions.
import { getNameLookupCopy } from "../components/name-lookup-copy.ts";
import type { LanguageCode } from "./languages";

export type NameLookupResult = {
  input: string;
  status: "matched" | "not_recognized";
  matchedName: string | null;
  ingredients: string[] | null;
  method: MatchMethod;
};

export type NameLookupResponse = {
  results: NameLookupResult[];
  sharedIngredients: Array<{ ingredient: string; names: string[] }>;
  complete: boolean;
};

export type NameLookupHandlerResult = {
  statusCode: 200 | 400 | 503;
  body: NameLookupResponse | { error: string };
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Pure request handler shared by the API route and the offline self-test. */
export function handleNameLookup(
  body: unknown,
  enabled: boolean,
  dictionary: MedicineDictionary,
  options: MatchOptions,
  language: LanguageCode = "en",
): NameLookupHandlerResult {
  const copy = getNameLookupCopy(language);
  if (!isRecord(body) || !Array.isArray(body.names) || body.names.length < 2 || body.names.length > 6) {
    return { statusCode: 400, body: { error: copy.invalid } };
  }

  const names = body.names.map((name) => typeof name === "string" ? name.trim() : "");
  if (names.some((name) => name.length < 1 || name.length > 80)) {
    return { statusCode: 400, body: { error: copy.invalid } };
  }
  if (!enabled) return { statusCode: 503, body: { error: copy.disabled } };

  const matches: MatchResult[] = names.map((name) => matchMedicine(name, dictionary, options));
  const results: NameLookupResult[] = matches.map((match, index) => ({
    input: names[index],
    status: match.ingredients === null ? "not_recognized" : "matched",
    matchedName: match.matchedName,
    ingredients: match.ingredients,
    method: match.method,
  }));
  const recognizedIndexes = matches.flatMap((match, index) => match.ingredients === null ? [] : [index]);
  const recognizedMatches = recognizedIndexes.map((index) => matches[index]);
  const sharedIngredients = findDuplicateIngredients(recognizedMatches).map((duplicate) => ({
    ingredient: duplicate.ingredient,
    names: duplicate.medicineIndexes.map((index) => names[recognizedIndexes[index]]),
  }));

  return {
    statusCode: 200,
    body: {
      results,
      sharedIngredients,
      complete: results.every((result) => result.status === "matched"),
    },
  };
}
