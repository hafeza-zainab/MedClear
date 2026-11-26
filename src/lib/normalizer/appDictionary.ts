import openFdaSnapshot from "../../../eval/data/openfda_brands.json";
import evalConfig from "../../../eval/config.json";
import { buildMedicineDictionary, type MatchOptions } from "./index";

const snapshot = openFdaSnapshot as { brands: Record<string, string[]> };
const config = evalConfig as MatchOptions;

export const appMedicineDictionary = buildMedicineDictionary(snapshot.brands);
export const appMatchOptions: MatchOptions = {
  threshold: config.threshold,
  margin: config.margin,
};
