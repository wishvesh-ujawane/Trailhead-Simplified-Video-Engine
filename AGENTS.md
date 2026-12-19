# AGENTS.md - rules for AI agents and contributors

This repository is the **Trailhead Simplified video engine**: a JSON-driven Remotion app that renders
vertical (1080x1920, 9:16) educational Salesforce videos for YouTube Shorts and Instagram Reels.
Brand: **Trailhead Simplified** - *Salesforce Simplified. Career Amplified.*

Read this file before changing anything. User-facing docs are in [README.md](README.md); the end-to-end
workflow, decision log and open items are in [docs/WORKFLOW.md](docs/WORKFLOW.md). Add new decisions there.

---

## 1. Non-negotiable rules

1. **Language is a setting.** `project.json` sets the channel default `hi-Latn` (Hinglish in Roman
   script, per [docs/PLAN.md](docs/PLAN.md)); `language` in `video.json` overrides it per video
   (`"en"` | `"hi-Latn"`). Videos 001-004 are pinned to `"en"`. A video's on-screen text, voiceover,
   captions and post text all use its language. Technical terms (Apex, SOQL, `Trigger.new`) keep their
   English spelling. Never use Devanagari (the schema rejects it).
2. **One folder per video.** Every video lives in its own folder `videos/<NNN-slug>/` and *everything
   it uses* stays inside that folder (see section 3). Never put video-specific files in `public/`,
   `src/` or another video's folder. Create new videos with `npm run new -- "Title"` so numbering
   and structure stay consistent.
3. **Personal project on a corporate PC - zero corporate footprint.**
   - Never use, copy or reference employer data, code, accounts, credentials, Salesforce orgs or
     internal URLs. The `.sf/` folder (Salesforce CLI cache) is ignored and must never be committed.
   - Git identity is set **repo-locally** to `Wishvesh Ujawane <wishvesh.ujawane@gmail.com>`.
     Never change the **global** git config (it belongs to the employer).
   - No Docker. No new cloud services, API keys or paid accounts without the owner's explicit approval.
     Secrets go in `.env` (git-ignored; key names in `.env.example`) - never in code, `video.json` or
     `project.json`. Never print, log or commit a key.
     Approved so far (owner's personal accounts):
     - **ElevenLabs** (Starter plan, `ELEVENLABS_API_KEY`): `npm run voice`; its voice is the published voice.
     - **YouTube Data API v3 + YouTube Analytics/Reporting API** (owner's own Google Cloud project and OAuth client).
     - **Pexels API** (stock B-roll) and **Anthropic API** (scripts, titles, playbook).
     - Total paid API spend is capped by `project.json` `budget.monthlyUsd` (USD 10); `engine/budget.ts`
       refuses pay-per-use calls over the cap. Check it with `npm run spend`.
   - Do not download or run unsigned executables (e.g. whisper.cpp, Piper) without approval:
     corporate endpoint security may flag them. Approved so far: FFmpeg (winget `Gyan.FFmpeg`),
     plus Whisper and yt-dlp as PyPI packages in `.venv/`. See [SETUP.md](SETUP.md).
     Kokoro (`kokoro-onnx`, bundles an espeak-ng DLL) was **not** approved.
   - HyperFrames usage telemetry stays disabled; never use its HeyGen cloud/auth/share commands.
4. **Corporate proxy.** Node network calls (`fetch`, Remotion browser download, any API client)
   fail with `ECONNRESET` unless the proxy is enabled for Node:
   ```powershell
   $env:NODE_USE_ENV_PROXY = "1"
   ```
   `npm install` and PowerShell work without it. Rendering itself is fully offline (fonts, browser
   and FFmpeg are local), so the proxy only matters for installs, upgrades and future network features.
5. **Never commit generated output or local state**: `videos/*/out/`, `public/media/`, `src/generated/`,
   `out/` and `data/ledger.json` are ignored.

## 2. Architecture

```
project.json (channel defaults) ─┐
videos/<NNN-slug>/video.json  ───┴─(npm run sync)─>  src/generated/ (registry + meta incl. word timings) --> Remotion Studio
                                                    public/media/<slug>/ (audio, assets)
                              --(npm run render)-> bundle once -> renderMedia/renderStill -> videos/<slug>/out/
```

| Path | Responsibility |
|------|----------------|
| `project.json` | Channel defaults merged into every `video.json` (language, voice, lexicon, pace, caption pages, budget). Contract: `src/schema/project.ts`; JSON Schema `schema/project.schema.json`. A value set in `video.json` always wins. |
| `src/schema/video.ts` | Zod contract for `video.json` (scene types, defaults, validation). JSON Schema is generated to `schema/video.schema.json`. |
| `src/schema/project.ts` | `project.json` contract and `parseVideo()` (merge defaults + validate). Used by both `Root.tsx` and the engine. |
| `src/lib/` | Pure logic shared by Remotion **and** Node: `timing.ts` (frame timeline), `captions.ts` (caption pages, cues, SRT), `alignment.ts` (TTS character timings → caption words, pause/tempo edits, Whisper word matching), `meta.ts` (generated data types). |
| `src/brand/` | Brand tokens (`brand.ts`: colours, fonts, safe zones, logo path) and font loading (`fonts.ts`). |
| `src/components/` | Reusable visual building blocks (AnimatedWords, CodeBlock, Captions, Pill, Background, ...). |
| `src/scenes/` | One component per scene type + `SceneRenderer.tsx` (type -> component). |
| `src/compositions/` | `ShortVideo.tsx` (the video), `InvalidVideo.tsx` (shown in Studio when JSON is invalid), `BrandStills.tsx` (YouTube avatar/banner/watermark, sizes in `src/lib/brand-stills.ts`). |
| `src/Root.tsx` | Registers one composition per video folder from `src/generated/videos.ts`, plus the `Brand` stills. |
| `engine/` | Node CLI (`cli.ts`): `new`, `list`, `sync`, `validate`, `voice`, `align`, `render`, `spend`, `brand`. Runs as TypeScript directly on Node >= 22.21 / 24.5 (type stripping; network commands use `--use-env-proxy`). Network calls live **only** here (never in Remotion components). |
| `public/fonts`, `public/brand` | Bundled OFL fonts (+ licences) and the logo. |
| `tests/` | Vitest unit tests. |
| `docs/` | Channel playbook (strategy, content rules, idea bank, original scripts) and `WORKFLOW.md` (workflow, decision log, open items). |
| `STYLE.md` | Edit style (pacing, captions, colour, motion, sound, first 3 seconds) from reference Shorts, translated to the brand. Follow it for every edit. |
| `tools/` | Editing-toolkit smoke test (`test-tools.ps1`) and pinned Python tools (`requirements.txt`); see SETUP.md. |

### Code conventions

- **Shared modules** (`src/schema/*`, `src/lib/*`) are imported by Node: use relative imports **with
  the `.ts` extension**, and never import React or `remotion` there.
- `engine/*.ts` must use only erasable TypeScript syntax (no `enum`, no parameter properties,
  `import type` for types) - enforced by `tsconfig.json` (`erasableSyntaxOnly`, `verbatimModuleSyntax`).
- Use brand tokens from `src/brand/brand.ts`; never hard-code colours or font names in scenes.
- Rendering must be deterministic: animate only from `useCurrentFrame()`; no `Math.random()`,
  `Date.now()` or network requests inside components.
- Keep content inside the safe zones (`SAFE_ZONE`, `CONTENT_BOX`) so platform UI does not cover it.
- Code blocks disable font ligatures on purpose (`!=` must not render as a symbol).
- All `@remotion/*` packages must stay on the **same exact version** (currently 4.0.549). Upgrade only
  with `npm run upgrade`; install new Remotion packages with `--save-exact` and the same version.
- Adding a scene type: extend `sceneSchema` in `src/schema/video.ts`, add a default duration in
  `defaultSceneSeconds` (`src/lib/timing.ts`), create `src/scenes/<Name>Scene.tsx`, add a `case` in
  `SceneRenderer.tsx`, then run `npm run sync` to regenerate the JSON Schema.

## 3. Video folder contract

```
videos/<NNN-slug>/            NNN = 3-digit sequence, slug = kebab-case title
  video.json                  content (validated by src/schema/video.ts)
  script.md                   human notes: goal, facts checked, sources, assets, review checklist
  audio/                      voiceover per scene: <scene-id>.wav|mp3|m4a|aac (one file per scene)
                              <scene-id>.align.json = word timings for that exact file (ElevenLabs or Whisper);
                                ignored automatically when the audio or voiceover changes
                              optional background music (referenced by "music.file")
                              sfx/ = sound effects for scene "sfx" cues, with SOURCES.txt (licences)
                              .tts.json = manifest of files generated by `npm run voice`
  assets/                     screenshots/diagrams used by image scenes
  out/                        render output (git-ignored): <slug>.mp4, cover.png, <slug>.srt, post.txt, render.json
```

- A file in `audio/` that `npm run voice` did not generate (or that was replaced) is treated as a
  **human recording** and is never overwritten. ElevenLabs drafts made before word timings existed are
  kept as "legacy" until `--force` (regenerating costs credits); `npm run align` times them for free.
- Generated voiceovers **are committed** together with `audio/.tts.json` (the manifest that marks them as
  generated, so they are never mistaken for recordings) and their `.align.json` word timings (owner decision
  2026-12-19: ElevenLabs is the published voice, and regenerating costs credits and gives a different take).
  Stage video folders by explicit path, never `git add .`.
- Music and sound effects must be free for commercial use (CC0, Pixabay licence or similar); record
  each file's source and licence in `script.md` / `audio/sfx/SOURCES.txt`. Renders are mastered to
  -14 LUFS automatically (`engine/master.ts`), so set `music.volume` relative to the voice only.
- Technical claims in a video must be correct; record the facts checked in `script.md`.

## 4. Commands

| Command | Purpose |
|---------|---------|
| `npm run new -- "Title"` | Create `videos/<NNN-slug>/` with a starter `video.json` and `script.md` |
| `npm run list` | Duration, voiceover coverage and render status of every video |
| `npm run validate [-- <video>]` | Schema, assets, audio and duration checks (30-60 s target today) |
| `npm run voice -- <video>` / `--all` | Voiceovers per `voice.provider`: ElevenLabs with word timings + pace shaping (default), or offline Windows TTS (`--force`, `--dry-run` shows what would be generated and the character cost, `--voices`, `--bakeoff`; `--try <scene> --word W --as "a\|b"` voices one scene with several spellings, then put the winner in that scene's `lexicon`) |
| `npm run align -- <video>` / `--all` | Word timings for recordings and older drafts with local Whisper (`--force`, `--model`) |
| `npm run spend` | Paid API usage this month vs `budget.monthlyUsd`, and the ElevenLabs characters left |
| `npm run dev` | Sync + Remotion Studio |
| `npm run render -- <video>` / `npm run render:all` | MP4 + cover + SRT + post text; unchanged videos are skipped (`--force`, `--concurrency N`) |
| `npm run brand` | YouTube profile picture, banner and watermark from `public/brand/logo.svg` -> `out/brand/` |
| `npm run sync` | Regenerate `src/generated/`, `public/media/`, `schema/video.schema.json`, `schema/project.schema.json` |
| `npm run lint` / `npm test` | sync + ESLint + `tsc` / Vitest |
| `powershell -ExecutionPolicy Bypass -File tools\test-tools.ps1` | Smoke-test Remotion, HyperFrames, FFmpeg, Whisper, yt-dlp ([SETUP.md](SETUP.md)) |

`<video>` accepts a folder name or a unique prefix such as `001`.

## 5. Definition of done (for any change)

1. `npm run lint` and `npm test` pass.
2. `npm run validate` reports no errors.
3. For visual or timing changes: render at least one affected video and inspect frames or the MP4.
4. README/AGENTS updated if commands, structure or rules changed.

## 6. Git workflow

- Remote `origin` = `github.com/wishvesh-ujawane/Trailhead-Simplified-Video-Engine` (this project).
- Remote `content-app` = `github.com/wishvesh-ujawane/Trailhead-Simplified`, an **unrelated**
  Next.js app. Never push, merge or pull the engine into it.
- `.gitattributes` stores text files with LF. This PC's system git config sets `core.autocrlf=true`,
  so working files may be CRLF - that is expected.
- Commit messages: write them to a temp file and use `git commit -F <file>` (PowerShell breaks
  `-m` messages containing double quotes). Never force-push, reset, or rewrite pushed history.
- Pushing from the agent shell works non-interactively with
  `$env:GIT_TERMINAL_PROMPT='0'; $env:GCM_INTERACTIVE='never'` because `origin` contains the owner
  in the URL (`https://wishvesh-ujawane@github.com/...`).
