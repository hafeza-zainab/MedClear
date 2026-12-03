// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { readFile } from "node:fs/promises";
import { augmentDuplicates } from "../src/lib/normalizer/augmentDuplicates.ts";
import { buildMedicineDictionary, matchMedicine, type MatchOptions } from "../src/lib/normalizer/index.ts";

const snapshot = JSON.parse(await readFile(new URL("./data/openfda_brands.json", import.meta.url), "utf8")) as {
  brands: Record<string, string[]>;
};
const config = JSON.parse(await readFile(new URL("./config.json", import.meta.url), "utf8")) as MatchOptions;
const dictionary = buildMedicineDictionary(snapshot.brands);

const medicines = [
  { name: "Tylennol Extra Strength Caplet" },
  { name: "Theraflu ExpressMax Severe Cold and Flu Caplets" },
];

const matches = medicines.map(({ name }) => ({ name, ...matchMedicine(name, dictionary, config) }));
if (matches.some((match) => match.ingredients === null)) {
  throw new Error("The saved demo pair no longer matches using the frozen dictionary and config.");
}

const additions = augmentDuplicates([], medicines, dictionary, config);
if (additions.length !== 1 || additions[0].ingredient !== "acetaminophen") {
  throw new Error("The saved demo pair should produce exactly one acetaminophen duplicate warning.");
}

console.log("MedClear name-matcher demo (synthetic one-character OCR-style input)");
for (const match of matches) {
  console.log(`\nInput: ${match.name}`);
  console.log(`Match: ${match.matchedName} [${match.method}, score ${match.score.toFixed(3)}]`);
  console.log(`Ingredients: ${match.ingredients?.join(", ")}`);
}
console.log("\nAdditive duplicate warning:");
console.log(JSON.stringify(additions[0], null, 2));
console.log("\nMedClear gives general information only and never replaces a doctor or pharmacist.");
