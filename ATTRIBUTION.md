# Attribution

MedClear gives general information only and never replaces a doctor or pharmacist.

- **openFDA NDC Directory:** public domain / CC0 as described by [openFDA Data Licensing](https://open.fda.gov/license/). Source URL and snapshot details are recorded in [`eval/data/SOURCE.md`](eval/data/SOURCE.md).
- **Evaluation runtime:** Node.js built-in modules and Node's native TypeScript type stripping. No evaluation runtime dependency was added.
- **Existing application libraries:** Next.js, React, and Zod remain the project's existing dependencies; this evaluation did not add or modify them.
- **Generated code disclosure:** OpenAI Codex wrote the normalizer module, the evaluation, integration and demo scripts, the name-lookup feature (API route, handler and component), the guided-tour scene for it, and the evaluation and limitations documentation, under my direction; I reviewed them. Claude (Anthropic) helped plan the evaluation and draft the written description. The Spanish and French strings for the name lookup were written with AI and reviewed by a second AI model; they have not been reviewed by native speakers.
- **Narration audio:** Original versions of guided-demo clips scene_01 to scene_10 were supplied with the project; their source is not recorded in the repository. In this branch, all 12 current WAV clips were generated from their scene speech with the repository's `edge-tts` Python script using the `en-GB-SoniaNeural` voice at +0%, then converted to mono 44.1 kHz 16-bit PCM WAV with `imageio-ffmpeg`. The guided-demo revision regenerated scene_07, scene_08, and scene_11, and added scene_12. `edge-tts` uses a hosted Microsoft endpoint; reuse terms for the generated audio have not been verified.

MedClear gives general information only and never replaces a doctor or pharmacist.
