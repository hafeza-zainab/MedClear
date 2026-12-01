"use client";

import { useState, type FormEvent } from "react";
import { LANGUAGES, type LanguageCode } from "@/lib/languages";
import type { NameLookupResponse } from "@/lib/name-lookup-handler";
import { getNameLookupCopy } from "./name-lookup-copy";

const exactExample = ["Tylenol Extra Strength Caplet", "Theraflu ExpressMax Severe Cold and Flu Caplets"];
const typoExample = ["Tylennol Extra Strength Caplet", "Theraflu ExpressMax Severe Cold and Flu Caplets"];

export default function NameLookup() {
  const [language, setLanguage] = useState<LanguageCode>("en");
  const [namesText, setNamesText] = useState("");
  const [result, setResult] = useState<NameLookupResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const copy = getNameLookupCopy(language);

  function fillExample(names: string[]) {
    setNamesText(names.join("\n"));
    setResult(null);
    setError("");
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResult(null);
    setError("");
    setLoading(true);
    const names = namesText.split(/\r?\n/).map((name) => name.trim()).filter(Boolean);
    try {
      const response = await fetch("/api/match", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-medclear-language": language },
        body: JSON.stringify({ names }),
      });
      const payload = await response.json();
      if (response.status < 200 || response.status >= 300) {
        setError(typeof payload?.error === "string" ? payload.error : copy.requestFailed);
        return;
      }
      setResult(payload as NameLookupResponse);
    } catch {
      setError(copy.requestFailed);
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="name-lookup" aria-labelledby="name-lookup-title">
      <div className="name-lookup-heading">
        <div>
          <h2 id="name-lookup-title">{copy.title}</h2>
          <p>{copy.intro}</p>
        </div>
        <label className="name-lookup-language" htmlFor="name-lookup-language">
          {copy.language}
          <select id="name-lookup-language" value={language} onChange={(event) => setLanguage(event.target.value as LanguageCode)}>
            {LANGUAGES.map((option) => <option key={option.code} value={option.code}>{option.label}</option>)}
          </select>
        </label>
      </div>

      <div className="name-lookup-examples">
        <button type="button" onClick={() => fillExample(exactExample)}>{copy.exactExample}</button>
        <button type="button" onClick={() => fillExample(typoExample)}>{copy.typoExample}</button>
      </div>

      <form className="name-lookup-form" onSubmit={(event) => void submit(event)}>
        <label htmlFor="name-lookup-names">{copy.namesLabel}</label>
        <textarea
          id="name-lookup-names"
          rows={4}
          value={namesText}
          onChange={(event) => { setNamesText(event.target.value); setResult(null); setError(""); }}
          placeholder={copy.namesPlaceholder}
          autoComplete="off"
          spellCheck={false}
          required
        />
        <p className="name-lookup-coverage">{copy.coverage}</p>
        <button className="name-lookup-submit" type="submit" disabled={loading}>
          {loading ? copy.submitting : copy.submit}
        </button>
      </form>

      {error && <p className="name-lookup-error" role="alert">{error}</p>}
      <div className="name-lookup-output" aria-live="polite" aria-busy={loading}>
        {result && <>
          <div className="name-lookup-rows">
            {result.results.map((row, index) => <article className={`name-lookup-row${row.status === "not_recognized" ? " name-lookup-unrecognized" : ""}`} key={`${row.input}-${index}`}>
              <h3>{row.input}</h3>
              {row.status === "not_recognized" ? <p>{copy.notRecognized}</p> : <>
                <p>{copy.matchedAs}: <strong>{row.matchedName}</strong> ({row.method === "exact" ? copy.exactMethod : copy.fuzzyMethod})</p>
                <p>{copy.ingredients}: {row.ingredients?.join(", ")}</p>
              </>}
            </article>)}
          </div>
          {result.sharedIngredients.length > 0 ? result.sharedIngredients.map((shared) => <article className="name-lookup-warning" key={shared.ingredient}>
            <h3>{copy.sharedHeading}</h3>
            <p>{copy.sharedWarning(shared.ingredient)}</p>
            <small>{shared.names.join(" · ")}</small>
          </article>) : <p className="name-lookup-no-shared">{copy.noShared}</p>}
          {!result.complete && <p className="name-lookup-completeness">{copy.incomplete}</p>}
        </>}
      </div>
      <p className="name-lookup-disclaimer">{copy.disclaimer}</p>
    </section>
  );
}
