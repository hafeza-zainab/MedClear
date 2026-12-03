## AI for Medicine hackathon: summary

MedClear provides plain-language prescription information in English, Spanish, and French; it gives general information only and never replaces a doctor or pharmacist.

| System | Correct decisions (95% CI) | Wrong-match rate | Missed-known rate |
| --- | ---: | ---: | ---: |
| Normalizer module | 95.00% (2,548/2,682; 93.89%–96.12%) | 2.09% (56/2,682) | 5.74% (78/1,359) |
| Exact lowercased, trimmed baseline | 57.27% (1,536/2,682; 54.14%–60.37%) | 0.34% (9/2,682) | 83.66% (1,137/1,359) |

The held-out wrong-match rate of 2.09% exceeded the 2% dev ceiling.

Not evaluated: real prescription photos, the app's languages, the LLM, the interaction check, or the integrated `/api/check` route.

Rerun from the repository root after installing dependencies:

```bash
npm install
npm run eval:selftest
npm run eval:final
```

Local route integration: run `npm run build` then `npm run eval:integration` to exercise `/api/check` against a local provider-contract stub; it does not verify the live LLM. MedClear gives general information only and never replaces a doctor or pharmacist.

Read [Evaluation and limitations](docs/EVALUATION_AND_LIMITATIONS.md) and [Attribution](ATTRIBUTION.md). Pre-existing work is marked by the [`pre-medicine` tag](https://github.com/hafeza-zainab/MedClear/tree/pre-medicine).

# MedClear

MedClear is a hackathon project for the **AI x Healthcare** theme. It helps people understand visible information on a prescription or medicine package, review a simple daily plan, and identify questions they may want to ask a pharmacist.

> **MedClear is for information only. Always confirm with your doctor or pharmacist.** It does not diagnose, prescribe, or replace professional medical advice.

## Live scan availability

> Live scans use Google’s free Gemini API and can occasionally be slow, rate-limited or unavailable. If that happens, use ▶ Watch demo or Open sample results to see the complete flow.

## Privacy

Live scans send each uploaded image to the Google Gemini API using the model configured by `LLM_MODEL`. MedClear does not store the image bytes; extracted analysis is held in an in-process cache for up to one hour. The live demo uses an unpaid Gemini API key. Under Google's [Gemini API terms for unpaid services](https://ai.google.dev/gemini-api/terms), submitted content and responses may be used to improve Google products, human reviewers may read or process API inputs and outputs, and developers are told not to submit sensitive, confidential, or personal information. Please do not upload real prescriptions to the live demo; use the built-in sample mode. A production version would need a paid, data-protected tier and a clear in-app privacy notice. MedClear gives general information only and never replaces a doctor or pharmacist.

## Problem

Prescription instructions and medicine packaging can be difficult to read or understand, especially when a person is managing several medicines or needs an explanation in a familiar language.

## Solution

MedClear accepts a photo and asks a vision-capable language model to extract only the medicine details it can read. It presents those details in plain language, calls out unclear text, and offers a reviewable daily timeline. The app is designed to make questions easier to ask; it does not decide what treatment a person should take.

## Features

- Upload or take a prescription/medicine photo, with a preview and client-side resize to a maximum 1024 px edge and about 1 MB.
- Server-side image analysis with schema-validated JSON output.
- Medicine cards for purpose, visible instructions, common side effects, cautions, and unreadable parts.
- English, Spanish, and French explanation choices. Medicine names remain in English.
- Daily timeline, local “Mark as taken” state, editable browser reminder times, and print/Save as PDF.
- Cautious duplicate ingredient and common interaction review, with pharmacist questions.
- Local sample result for a no-upload, no-analysis demonstration.
- Twelve-scene guided demo with optional local narration audio and mute control.
- Persistent informational disclaimer.

## Tech stack

- Next.js 15 App Router and React 19
- TypeScript
- Tailwind CSS 4
- Zod validation
- OpenAI-compatible Chat Completions API called from server routes only

## Setup

1. Install Node.js 20.9 or later.
2. Install dependencies:

   ```bash
   npm install
   ```

3. Copy `.env.example` to `.env.local` and add a server-side API key and a vision-capable model that supports JSON response mode:

   ```dotenv
   LLM_API_KEY=your_api_key
   LLM_MODEL=gemini-3.5-flash-lite
   LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
   LLM_FALLBACK_MODELS=gemini-3.6-flash,gemini-3.8-flash
   ```

4. Start the development server:

   ```bash
   npm run dev
   ```

5. Open [http://localhost:3000](http://localhost:3000), then choose **Try it** or use the sample on the scan page.

## Environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `LLM_API_KEY` | Yes for live AI features | API credential read only by server routes. Never prefix it with `NEXT_PUBLIC_`. |
| `LLM_MODEL` | Yes | Vision-capable model name. It must accept image inputs and follow JSON output instructions. |
| `LLM_BASE_URL` | Yes | Provider API base URL. For Gemini's OpenAI-compatible API, use `https://generativelanguage.googleapis.com/v1beta/openai`. |
| `LLM_FALLBACK_MODELS` | No | Comma-separated vision fallbacks for `/api/analyze`, tried in order after a primary-model timeout or HTTP 429/5xx. Defaults to `gemini-3.6-flash,gemini-3.8-flash`. The primary `gemini-3.5-flash-lite` is the low-latency first choice; the route makes no more than three upstream calls per scan. |

Analysis requests use up to 40 seconds per upstream call and a 70-second total budget. Render web services support long-running HTTP responses (up to 100 minutes), so Render's proxy timeout is not shorter than this route budget. The request logs show the model, resized image byte count, elapsed time, finish reason, and timeout status; they never include the API key or image bytes.

## Name lookup

The landing page has a provider-free name lookup for two to six typed medicine names. It uses no LLM, makes no third-party request, and does not store the names. Its API wraps the same `matchMedicine` and `findDuplicateIngredients` functions, full openFDA snapshot dictionary, and unchanged threshold and margin used by the evaluated matcher. The dictionary is a sample of 3,000 US brand names plus ingredient names, so many common names may not be recognized. The UI itself has not been evaluated. The Spanish and French strings for the name lookup were written with AI and reviewed by a second AI model; they have not been reviewed by native speakers. MedClear gives general information only and never replaces a doctor or pharmacist.

The routes call `{LLM_BASE_URL}/chat/completions`. Image input uses the OpenAI-compatible `image_url` content format with a base64 data URL. `LLM_BASE_URL` and `LLM_MODEL` are required; the server fails at startup with a clear error if either is missing.

To diagnose the analyze request locally, start `npm run dev` and in another terminal run `node scripts/test-analyze-route.mjs`. The script sends the fictional JPEG at `scripts/fixtures/test-prescription.jpg` and prints the parsed medicine count on success. On upstream failures it prints only the sanitized status and response body; route diagnostics are enabled only in development.

## Narrated demo audio

The demo captions and narration script share `src/data/demo-scenes.json`. Narration is English only; the language scene shows localized on-screen text without speaking it. The default `NARRATION_SOURCE=external` mode uses the audio files in `public/audio/` and skips generated-audio manifest checks during builds. For each scene, the tour tries `<scene-id>.mp3`, then `<scene-id>.m4a`, then `<scene-id>.wav`. Keep the two-digit scene names so they match the scene IDs. Audio URLs include a version query to bust browser and CDN caches. The supplied external scene audio is committed with the app, so watching the demo needs neither Python nor an internet connection. Scenes 11 and 12 demonstrate a fuzzy name match and an unknown-name abstention. The safety warnings shown later are static sample content, not output from the name matcher. See [`ATTRIBUTION.md`](ATTRIBUTION.md) for audio provenance.

To generate or update the narration MP3s, use Python and install the development-only dependency:

```bash
pip install -r requirements-dev.txt
python scripts/generate_narration.py
```

Generation requires Python, an internet connection, `edge-tts`, and `imageio-ffmpeg`. The generator trims leading and trailing silence while retaining about 150 ms at the end of each clip. In external mode, it refuses to overwrite an existing scene MP3 unless `--overwrite-external` is passed; it does not write a freshness manifest. To use generated narration and manifest checks instead, set `NARRATION_SOURCE=internal`. The default generated voice is `en-GB-SoniaNeural` at its normal `+0%` rate. Use `edge-tts --list-voices` to browse available voices. Run `python scripts/generate_narration.py --sample` to create the same short test sentence in en-GB-SoniaNeural, en-GB-RyanNeural, and en-GB-LibbyNeural, saved under the ignored `scripts/voice-samples/` folder. Run `python scripts/generate_narration.py --test-name` to compare the five app-name spellings in the default voice; add `--voice en-GB-RyanNeural` to choose a different voice.

Check scene files, durations, and caption word counts with:

```bash
npm run verify:audio
```

The verifier checks that each scene has an MP3, M4A, or WAV file and warns when its duration is under three seconds or over twenty five seconds. If no supported file loads in the browser, the tour silently uses its timed captions.

## Limitations

- Photo reading can miss or misread handwriting, abbreviations, strengths, and instructions. Check the original packaging and prescription.
- The safety check is automated and incomplete. It may miss duplicate ingredients or interactions and can produce false alerts. It is not a substitute for a pharmacist’s full medication review.
- Suggested schedule slots are a planning aid when the photo does not specify a time. Follow the original prescription and confirm unclear timing with a clinician or pharmacist.
- Browser reminders work only while the results page remains open and the browser permits notifications. They are not a dependable medication alarm service.
- “Mark as taken” is stored in this browser’s local storage; it is not shared across devices.
- The sample prescription is fictional demonstration content and is not treatment advice.
- AI translations and explanations may be imperfect.

## Checks

```bash
npm run lint
npm run build
```

## Export source code to a PDF

The helper script `scripts/export-code-pdf.ps1` collects project source/configuration files into a single print-ready HTML document. It skips `node_modules`, `.next`, Git metadata, lockfiles, and `.env.local`.

Run from PowerShell at the project root:

```powershell
./scripts/export-code-pdf.ps1
```

Open `medclear-code-submission.html` in a browser, press **Ctrl+P**, choose **Save as PDF**, and save the generated PDF. The HTML and PDF are submission artifacts and are not included in future source bundles.

## Disclaimer

**MedClear is for information only. Always confirm with your doctor or pharmacist.** Never use MedClear to diagnose a condition, start/stop a medicine, or change a dose. If you are worried about a medicine or have urgent symptoms, contact a qualified healthcare professional.

## Evaluation

The standalone evaluation measures medicine-name matching and abstention against a committed 3,000-brand openFDA snapshot. It uses seed 42 and synthetic text variants as a proxy for photo quality, not real photos. It does not evaluate the app's LLM explanations or interaction check. The snapshot makes final evaluation runs offline and reproducible.

Latest held-out results: module 95.00% correct (95% brand-clustered CI 93.89%–96.12%), 2.09% wrong-match, and 5.74% missed-known; baseline 57.27% (CI 54.14%–60.37%), 0.34% wrong-match, and 83.66% missed-known. The held-out wrong-match rate exceeded the 2% dev constraint. MedClear gives general information only and never replaces a doctor or pharmacist.

The eval scripts run with `node --experimental-strip-types`, which requires Node 22.6 or newer. Tested on Node v24.22.1 on Windows PowerShell; a `MODULE_TYPELESS_PACKAGE_JSON` warning is printed and is harmless. Run:

```bash
npm run eval:selftest
npm run eval:dev
npm run eval:tune
npm run eval:final
npm run eval:demo
```

`eval:demo` shows a hand-typed illustrative example and is not evidence of evaluation performance. MedClear gives general information only and never replaces a doctor or pharmacist.

`eval:tune` uses only the dev split and writes `eval/config.json`. `eval:final` reads that config, scores the held-out split, and writes `eval/results/results.json`, `eval/results/results.md`, and `eval/results/failures.json`. To refresh the public data snapshot, run `npm run eval:fetch`; that command needs network access and replaces the snapshot. See [Evaluation and limitations](docs/EVALUATION_AND_LIMITATIONS.md) for metrics, failures, and scope. MedClear gives general information only and never replaces a doctor or pharmacist.

## AI tool disclosure

OpenAI Codex wrote the module, eval scripts and docs under my direction; I reviewed them.

## Hackathon update

Pre-existing work = everything up to tag `pre-medicine`. New work = the standalone normalizer module, `eval/`, `docs/`, and `ATTRIBUTION.md`, followed by additive integration in the live duplicate-check route. MedClear gives general information only and never replaces a doctor or pharmacist.

The live duplicate check now uses an additive, fail-soft name matcher by default; set `ENABLE_NAME_MATCHER=false` to disable it. It uses the US openFDA snapshot and may add a false duplicate alert. MedClear gives general information only and never replaces a doctor or pharmacist.
