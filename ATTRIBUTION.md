# Attribution

MedClear gives general information only and never replaces a doctor or pharmacist.

- **openFDA NDC Directory:** public domain / CC0 as described by [openFDA Data Licensing](https://open.fda.gov/license/). Source URL and snapshot details are recorded in [`eval/data/SOURCE.md`](eval/data/SOURCE.md).
- **Evaluation runtime:** Node.js built-in modules and Node's native TypeScript type stripping. No evaluation runtime dependency was added.
- **Existing application libraries:** Next.js, React, and Zod remain the project's existing dependencies; this evaluation did not add or modify them.
- **Generated code disclosure:** OpenAI Codex wrote the normalizer module, evaluation scripts, and evaluation documentation under my direction; I reviewed them.
- **Narration audio:** All 11 guided-demo WAV clips were regenerated from their current scene speech with the repository's `edge-tts` Python script using the `en-GB-SoniaNeural` voice at `+0%`, then converted to mono 44.1 kHz 16-bit PCM WAV with `imageio-ffmpeg`. The generation uses the hosted endpoint accessed by `edge-tts`; reuse terms for the generated audio have not been verified.

MedClear gives general information only and never replaces a doctor or pharmacist.
