import { NextResponse } from "next/server";
import { isLanguageCode } from "@/lib/languages";
import { appMatchOptions, appMedicineDictionary } from "@/lib/normalizer/appDictionary";
import { handleNameLookup } from "@/lib/name-lookup-handler";

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    body = null;
  }
  const requestedLanguage = request.headers.get("x-medclear-language");
  const language = isLanguageCode(requestedLanguage) ? requestedLanguage : "en";
  const enabled = process.env.ENABLE_NAME_MATCHER?.trim().toLowerCase() !== "false";
  const result = handleNameLookup(body, enabled, appMedicineDictionary, appMatchOptions, language);
  return NextResponse.json(result.body, { status: result.statusCode });
}
