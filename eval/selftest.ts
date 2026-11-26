// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { augmentDuplicates } from "../src/lib/normalizer/augmentDuplicates.ts";
import { buildMedicineDictionary, findDuplicateIngredients, matchMedicine, normalizeName, type MedicineDictionary } from "../src/lib/normalizer/index.ts";

const dictionary: MedicineDictionary = {
  "tylenol extra strength": ["acetaminophen"],
  "panadol": ["acetaminophen"],
  "advil": ["ibuprofen"],
  "amoxicillin": ["amoxicillin"],
};
const options = { threshold: 0.55, margin: 0.04 };

assert.equal(normalizeName("Tab. TYLENOL Extra Strength 500 mg"), "tylenol extra strength");
assert.equal(normalizeName("Cap. Sample Inhaler 2.5 mg"), "sample");
assert.deepEqual(matchMedicine("Tylenol Extra Strenght", dictionary, options).ingredients, ["acetaminophen"]);
assert.equal(matchMedicine("Amoxicillin", dictionary, options).method, "exact");
assert.deepEqual(matchMedicine("amoxicilin", dictionary, options).ingredients, ["amoxicillin"]);
assert.equal(matchMedicine("unlisted mystery medicine", dictionary, options).method, "abstain");
assert.equal(matchMedicine("Cap. Advil 200 mg", dictionary, options).ingredients?.[0], "ibuprofen");
assert.equal(matchMedicine("Panadol", dictionary, options).method, "exact");
assert.deepEqual(findDuplicateIngredients([
  matchMedicine("Tylenol Extra Strength", dictionary, options),
  matchMedicine("Panadol", dictionary, options),
]), [{ ingredient: "acetaminophen", medicineIndexes: [0, 1] }]);
assert.deepEqual(findDuplicateIngredients([
  matchMedicine("Tylenol Extra Strength", dictionary, options),
  matchMedicine("unknown", dictionary, options),
]), []);

const addsMissedDuplicate = augmentDuplicates([], [
  { name: "Tylenol Extra Strength" },
  { name: "Panadol" },
], dictionary, options);
assert.equal(addsMissedDuplicate.length, 1);
assert.equal(addsMissedDuplicate[0].ingredient, "acetaminophen");
assert.match(addsMissedDuplicate[0].explanation, /name lookup/i);
assert.match(addsMissedDuplicate[0].explanation, /ask your pharmacist/i);
assert.match(addsMissedDuplicate[0].explanation, /MedClear gives general information only and never replaces a doctor or pharmacist\./);

const existingLlmEntry = { ingredient: "Unchanged", medicines: ["LLM A", "LLM B"], explanation: "Original LLM text." };
const preservesLlmEntry = augmentDuplicates([existingLlmEntry], [
  { name: "Tylenol Extra Strength" },
  { name: "Panadol" },
], dictionary, options);
assert.strictEqual(preservesLlmEntry[0], existingLlmEntry);
assert.deepEqual(existingLlmEntry, { ingredient: "Unchanged", medicines: ["LLM A", "LLM B"], explanation: "Original LLM text." });

assert.deepEqual(augmentDuplicates([], [
  { name: "Tylenol Extra Strength" },
  { name: "a wholly unlisted product name" },
], dictionary, options), []);

const alreadyReported = { ingredient: "Acetaminophen", medicines: ["Tylenol Extra Strength", "Panadol"], explanation: "LLM reported it." };
const doesNotDuplicateLlm = augmentDuplicates([alreadyReported], [
  { name: "Tylenol Extra Strength" },
  { name: "Panadol" },
], dictionary, options);
assert.equal(doesNotDuplicateLlm.length, 1);
assert.strictEqual(doesNotDuplicateLlm[0], alreadyReported);

const snapshot = JSON.parse(await readFile(new URL("./data/openfda_brands.json", import.meta.url), "utf8")) as { brands: Record<string, string[]> };
const brandEntries = Object.entries(snapshot.brands).sort(([left], [right]) => left.localeCompare(right));
let manualPair: { left: string; right: string; ingredient: string } | undefined;
for (let i = 0; i < brandEntries.length && !manualPair; i += 1) {
  const [left, leftIngredients] = brandEntries[i];
  const leftSet = new Set(leftIngredients);
  for (let j = i + 1; j < brandEntries.length; j += 1) {
    const [right, rightIngredients] = brandEntries[j];
    const shared = rightIngredients.filter((ingredient) => leftSet.has(ingredient));
    if (shared.length === 1) {
      manualPair = { left, right, ingredient: shared[0] };
      break;
    }
  }
}
assert.ok(manualPair, "snapshot should contain a pair sharing exactly one ingredient");
console.log(`Manual snapshot pair: ${manualPair.left} + ${manualPair.right} (shared: ${manualPair.ingredient})`);

const sample = JSON.parse(await readFile(new URL("../src/data/sample-analysis.json", import.meta.url), "utf8")) as {
  analysis: { medicines: Array<{ name: string }> };
  safety: { duplicate_ingredients: unknown[] };
};
const fullDictionary = buildMedicineDictionary(snapshot.brands);
const sampleAdditions = augmentDuplicates([], sample.analysis.medicines, fullDictionary);
console.log(`Sample fixture already has ${sample.safety.duplicate_ingredients.length} duplicate warning(s); name matcher would add ${sampleAdditions.length} if manually run on its medicine names.`);
console.log("eval:selftest passed (14 cases)");
