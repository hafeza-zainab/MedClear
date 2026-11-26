// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import assert from "node:assert/strict";
import { findDuplicateIngredients, matchMedicine, normalizeName, type MedicineDictionary } from "../src/lib/normalizer/index.ts";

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
console.log("eval:selftest passed (10 cases)");
