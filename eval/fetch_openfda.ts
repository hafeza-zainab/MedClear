// @ts-nocheck -- Node's native TS runner needs .ts specifiers; Next's app config disallows them.
import { mkdir, writeFile } from "node:fs/promises";
import { normalizeName } from "../src/lib/normalizer/index.ts";

const API_URL = "https://api.fda.gov/drug/ndc.json";
const PAGE_SIZE = 1000;
const BRAND_CAP = 3000;
const SEED = 42;

type NdcRow = {
  brand_name?: unknown;
  active_ingredients?: unknown;
};

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

function stripStrength(name: string): string {
  return normalizeName(name)
    .replace(/\b\d+(?:\.\d+)?\s*(?:mcg|μg|µg|mg|g|kg|ml|l|iu|units?|%)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function ingredientsFor(row: NdcRow): string[] {
  if (!Array.isArray(row.active_ingredients)) return [];
  return [...new Set(row.active_ingredients
    .filter((item): item is { name?: unknown } => typeof item === "object" && item !== null)
    .map((item) => typeof item.name === "string" ? stripStrength(item.name).toLowerCase() : "")
    .filter(Boolean))].sort();
}

async function fetchPages(): Promise<{ rows: NdcRow[]; total: number; lastUpdated: string }> {
  const rows: NdcRow[] = [];
  let url = `${API_URL}?limit=${PAGE_SIZE}&sort=product_id:asc`;
  let total = 0;
  let lastUpdated = "unknown";
  const seenUrls = new Set<string>();
  while (url) {
    if (seenUrls.has(url)) throw new Error("openFDA pagination returned a repeated next-page URL");
    seenUrls.add(url);
    const response = await fetch(url, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`openFDA returned HTTP ${response.status}: ${await response.text()}`);
    const body = await response.json() as {
      meta?: { last_updated?: string; results?: { total?: number } };
      results?: NdcRow[];
    };
    if (!Array.isArray(body.results)) throw new Error("openFDA response did not contain a results array");
    total = body.meta?.results?.total ?? total;
    lastUpdated = body.meta?.last_updated ?? lastUpdated;
    rows.push(...body.results);
    console.log(`Fetched ${rows.length} / ${total} NDC rows`);
    const link = response.headers.get("link") ?? "";
    const next = link.match(/<([^>]+)>\s*;\s*rel="?next"?/i);
    if (next) url = next[1];
    else if (rows.length < total && rows.length < 26_000) {
      // Offset paging is the documented fallback when a Link header is absent.
      const nextSkip = rows.length;
      url = `${API_URL}?limit=${PAGE_SIZE}&skip=${nextSkip}&sort=product_id:asc`;
    } else url = "";
  }
  return { rows, total, lastUpdated };
}

async function main() {
  const { rows, total, lastUpdated } = await fetchPages();
  const byBrand = new Map<string, { display: string; ingredients: Set<string> }>();
  for (const row of rows) {
    if (typeof row.brand_name !== "string" || !row.brand_name.trim()) continue;
    const ingredients = ingredientsFor(row);
    if (!ingredients.length) continue;
    const display = row.brand_name.trim();
    const key = normalizeName(display);
    if (!key) continue;
    const current = byBrand.get(key) ?? { display, ingredients: new Set<string>() };
    for (const ingredient of ingredients) current.ingredients.add(ingredient);
    byBrand.set(key, current);
  }

  const all = [...byBrand.entries()].map(([key, value]) => ({
    key,
    brand: value.display,
    ingredients: [...value.ingredients].sort(),
  }));
  const random = seededRandom(SEED);
  for (let i = all.length - 1; i > 0; i -= 1) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  const selected = all.slice(0, BRAND_CAP).sort((a, b) => a.key.localeCompare(b.key));
  const fetchedAt = new Date().toISOString();
  const brands = Object.fromEntries(selected.map((item) => [item.brand, item.ingredients]));
  await mkdir(new URL("./data/", import.meta.url), { recursive: true });
  await writeFile(new URL("./data/openfda_brands.json", import.meta.url), `${JSON.stringify({ fetchedAt, sourceLastUpdated: lastUpdated, sourceRows: rows.length, sourceTotalRows: total, totalBrands: all.length, brands }, null, 2)}\n`, "utf8");
  await writeFile(new URL("./data/SOURCE.md", import.meta.url), `# openFDA NDC snapshot\n\n- Source: ${API_URL}\n- Fields verified in a live response: \`brand_name\`, \`active_ingredients[].name\`, and \`active_ingredients[].strength\`. Ingredient identity is based on the name; strengths are excluded.\n- Fetch date: ${fetchedAt}\n- openFDA last updated: ${lastUpdated}\n- License: CC0 / public domain as described by [openFDA Data Licensing](https://open.fda.gov/license/).\n- Rows fetched: ${rows.length} of ${total} NDC rows reported by the API; unique normalized brands with ingredients before cap: ${all.length}; retained: ${selected.length} (seeded shuffle, seed ${SEED}, cap ${BRAND_CAP}).\n- Snapshot is committed for offline, reproducible evaluation.\n\nMedClear gives general information only and never replaces a doctor or pharmacist.\n`, "utf8");
  console.log(`Saved ${selected.length} brands from ${rows.length} fetched rows (${all.length} unique brands); API reports ${total} rows, last updated ${lastUpdated}.`);
}

await main();
