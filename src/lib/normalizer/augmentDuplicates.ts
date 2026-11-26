// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-expect-error Node's native TypeScript runner requires an explicit .ts extension.
import { findDuplicateIngredients, matchMedicine, normalizeName, type LlmDuplicateIngredient, type MatchOptions, type MedicineDictionary, type NamedMedicine } from "./index.ts";

/** Add name-lookup duplicates after existing LLM entries, without changing them. */
export function augmentDuplicates(
  llmDuplicates: LlmDuplicateIngredient[],
  medicines: NamedMedicine[],
  dict: MedicineDictionary,
  opts: MatchOptions = { threshold: 0.9, margin: 0.25 },
): LlmDuplicateIngredient[] {
  const existing = new Set(llmDuplicates.map((item) => normalizeName(item.ingredient)));
  const matches = medicines.map((medicine) => matchMedicine(medicine.name, dict, opts));
  const matchedIndexes: number[] = [];
  const matchedResults = matches.flatMap((match, index) => {
    if (match.ingredients === null) return [];
    matchedIndexes.push(index);
    return [match];
  });
  const duplicates = findDuplicateIngredients(matchedResults);
  const additions: LlmDuplicateIngredient[] = [];

  for (const duplicate of duplicates) {
    const ingredientKey = normalizeName(duplicate.ingredient);
    if (existing.has(ingredientKey)) continue;
    const sourceIndexes = duplicate.medicineIndexes.map((index) => matchedIndexes[index]);
    const names = sourceIndexes.map((index) => {
      const match = matches[index];
      const matchedAs = match.matchedName ? ` (${match.matchedName})` : "";
      return `${medicines[index].name}${matchedAs}`;
    });
    additions.push({
      ingredient: duplicate.ingredient,
      medicines: sourceIndexes.map((index) => medicines[index].name),
      explanation: `A name lookup matched ${names.join(" and ")} to ${duplicate.ingredient}. Please ask your pharmacist to confirm. MedClear gives general information only and never replaces a doctor or pharmacist.`,
    });
    existing.add(ingredientKey);
  }

  return [...llmDuplicates, ...additions];
}
