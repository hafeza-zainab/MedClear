# Attribution

MedClear gives general information only and never replaces a doctor or pharmacist.

- **openFDA NDC Directory:** public domain / CC0 as described by [openFDA Data Licensing](https://open.fda.gov/license/). Source URL and snapshot details are recorded in [`eval/data/SOURCE.md`](eval/data/SOURCE.md).
- **LLM:** Google Gemini API, model `gemini-3.8-flash`, accessed with an unpaid API key through the `LLM_BASE_URL` and `LLM_MODEL` settings. It reads prescription photos and writes the explanations and safety-check text in the live app. No model weights are included in this repository. Google's unpaid-tier data terms apply; see the [Privacy section](README.md#privacy) of the README.
- **Evaluation runtime:** Node.js built-in modules and Node's native TypeScript type stripping. No evaluation runtime dependency was added.
- **Existing application libraries:** Next.js, React, and Zod remain the project's existing dependencies; this evaluation did not add or modify them.
- **Generated code disclosure:** OpenAI Codex wrote the normalizer module, the evaluation, integration and demo scripts, the name-lookup feature (API route, handler and component), the guided-tour scene for it, and the evaluation and limitations documentation, under my direction; I reviewed them. Claude (Anthropic) helped plan the evaluation and draft the written description. The Spanish and French strings for the name lookup were written with AI and reviewed by a second AI model; they have not been reviewed by native speakers.
- **Narration audio:** All 12 guided-demo WAV clips were generated from their current scene speech with the repository's `edge-tts` Python script, voice `en-GB-SoniaNeural` at +0%, then converted to mono 44.1 kHz 16-bit PCM WAV with `imageio-ffmpeg`. `edge-tts` uses a hosted Microsoft endpoint; reuse terms for the generated audio have not been verified.

MedClear gives general information only and never replaces a doctor or pharmacist.
