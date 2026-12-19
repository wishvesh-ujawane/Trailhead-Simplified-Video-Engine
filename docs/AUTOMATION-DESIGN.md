# Automation design: topic → reviewed, publish-ready video

**Status:** Step 0. This is a draft for the owner's approval. No code has been written yet.
**Date:** 2026-12-18
**Scope:** YouTube Shorts and Instagram Reels first (1080x1920). Long-form 16:9 comes later (Phase 8).

The approach is realism-first. A video is built from:

- real screen recordings of a personal Salesforce Developer Edition org
- a natural ElevenLabs voice
- captions timed to the real audio
- B-roll and designed thumbnails
- a private upload, analytics, and a learning loop that feeds the next script

Each step is idempotent and cached. Nothing becomes public without the owner's explicit approval.

```powershell
npm run make -- "SOQL inside loops"     # script → voice → demo → b-roll → render → thumbnails → QA report
npm run publish -- 007                  # upload PRIVATE, then wait for approval
npm run publish -- 007 --approve --at 2027-01-08T19:00+05:30
npm run insights                        # analytics + playbook update (weekly)
```

---

## 1. Decisions captured

### 1.1 Owner answers (2026-12-18)

| Topic | Decision |
|---|---|
| Channel language | **Hinglish in Roman script** (`hi-Latn`), e.g. *"Flow ya Apex? Kab kya use karein"*. Technical terms keep their English spelling |
| Videos 001-004 | Stay English. Each is pinned to `"language": "en"` |
| Voice in published videos | An **ElevenLabs library voice** on a paid plan. This supersedes the decision-log entry "published videos use your own recorded voice". Own recordings still work and are never overwritten |
| Pace | **130-150 wpm** with a pause after every sentence. STYLE.md is updated to match (it currently says 165-185) |
| Long-form | Later (Phase 8). The schema gets a `format` field now, so nothing has to be migrated later |
| Metrics storage | The owner makes the GitHub repo **private** first. After that, metrics are committed. The repo is public today (checked via the GitHub API on 2026-12-18) |
| YouTube "altered or synthetic content" | Ticked by default when an AI voice is used. Each video can override it |
| Budget | **USD 10/month for all paid APIs combined**, enforced by the engine (section 7.11) |

### 1.2 Facts verified while designing

| Fact | Source | Consequence |
|---|---|---|
| ElevenLabs returns character-level timings from `POST /v1/text-to-speech/{voice_id}/with-timestamps` (`alignment.characters`, `character_start_times_seconds`, `character_end_times_seconds`) | [ElevenLabs docs](https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps) | Exact word timings; no speech recognition needed |
| `POST /v1/text-to-dialogue/with-timestamps` also exists. The engine already uses the dialogue endpoint for `eleven_v4` | [ElevenLabs docs](https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert-with-timestamps) | v4 keeps working with timestamps |
| Eleven v4 has **no SSML** (no `<break>`), no Style or Speed setting, and supports 90+ languages including Hindi | [Eleven v4 docs](https://elevenlabs.io/docs/overview/capabilities/text-to-speech/eleven-v4) | Pauses are made in post-processing (section 7.1), not with SSML |
| Uploads from unverified YouTube API projects are **no longer forced to private**. An audit is needed only for quota above the default (100 `videos.insert` calls plus 10,000 units/day) | [YouTube quota and audits](https://developers.google.com/youtube/data/guides/quota_and_compliance_audits) | The brief assumed a private lock. We still upload private by choice and add the approval gate. The README explains the history and the audit form |
| `status.containsSyntheticMedia` can be set on `videos.insert` and `videos.update` | YouTube Data API `videos` resource (added 2024-10-30) | The disclosure flag is set automatically |
| The YouTube **Analytics** API has no metric for thumbnail impressions or CTR. The **Reporting** API offers them as daily CSVs (`channel_reach_basic_a1`) | [Metrics reference](https://developers.google.com/youtube/reporting/v1/reports/metrics) | Impressions and CTR are optional, via a reporting job (Phase 6b) |
| Playwright ≥ 1.59 has `page.screencast.start({ onFrame, size, quality })`, which gives JPEG frames with presentation timestamps. `fps` (≥ 1.64) applies only to file output | [Playwright Screencast](https://playwright.dev/docs/api/class-screencast) | This is the basis of the recorder (section 7.3) |

---

## 2. Conflicts with current rules and proposed updates

Per AGENTS.md, conflicts are listed here, not silently broken. The edits below are applied in **Phase 1**, after approval.

| # | Current rule | Conflict | Proposed change |
|---|---|---|---|
| C1 | AGENTS.md rule 1: "English only" | Channel language is Hinglish (PLAN.md) | Replace rule 1 (text below) |
| C2 | AGENTS.md rule 3: only ElevenLabs approved | YouTube, Pexels and Anthropic are now approved | Replace the "Approved so far" list (text below) |
| C3 | Decision log: "published videos use your own recorded voice" | The ElevenLabs library voice is now the final voice | New decision-log row; the old row is marked superseded |
| C4 | STYLE.md §1: trim pauses to 0.15 s, final pace 165-185 wpm | 130-150 wpm with sentence pauses | STYLE.md pace row: 130-150 wpm, sentence pause about 0.45 s, comma pause about 0.2 s, longest pause 0.7 s |
| C5 | STYLE.md §2: captions of 1-3 words | Brief says 2-4 words | STYLE.md caption row: 2-4 words, mint active-word box |
| C6 | AGENTS.md §3 folder contract | New files: `demo.json`, `recording/`, `hooks.json`, `publish.json`, `metrics.json`, `.align.json` | Update §3 (section 5 below) |
| C7 | AGENTS.md rule 5: never commit generated output | Recordings, caches and secrets need ignore rules. Metrics are committed (after the repo is private) | Update `.gitignore` and rule 5 |
| C8 | `.gitignore` has `.env.*` | That would also ignore `.env.example` | Add `!.env.example` |
| C9 | AGENTS.md rule 3: no unsigned executables | Playwright needs a browser | Use `playwright-core` (JavaScript only, no browser download) with **system Edge** (Microsoft-signed). The fallback is Remotion's **already installed** `chrome-headless-shell`. Nothing new is downloaded |
| C10 | AGENTS.md rule 3: zero corporate footprint | Browser automation on a corporate PC could pick up corporate SSO cookies | The recorder uses an isolated, throw-away browser profile and never the default Edge profile. It also refuses any org that is not `*.develop.my.salesforce.com` (section 7.3) |

**Proposed rule 1:**

> 1. **Language is a setting.** `project.json` sets the channel default `hi-Latn` (Hinglish in Roman
>    script, per docs/PLAN.md). `video.json` `language` overrides it per video (`en` | `hi-Latn`). Videos 001-004
>    are pinned to `en`. A video's on-screen text, voiceover, captions and post text all use its language.
>    Technical terms (Apex, SOQL, `Trigger.new`) keep their English spelling. Never use Devanagari.

**Proposed rule 3, approved list:**

> Approved: **ElevenLabs** (paid library voice; also the final published voice), **YouTube Data API v3 +
> YouTube Analytics/Reporting API** (the owner's own Google Cloud project and OAuth client), **Pexels API** (stock B-roll),
> **Anthropic API** (scripts, titles, playbook). Keys live in `.env`; OAuth tokens and Playwright `storageState` live in
> `secrets/` (both git-ignored). Total paid API spend is capped by `project.json` `budget.monthlyUsd`.
> Playwright: `playwright-core` driving system Edge (`channel: "msedge"`) or Remotion's existing
> `chrome-headless-shell`. Never run `playwright install`, never use the owner's Edge profile, and use only the personal
> Developer Edition org.

---

## 3. Architecture

### 3.1 Pipeline

```
  project.json (channel defaults, no secrets)          .env + secrets/  (keys, OAuth token, storageState)
        │                                                    │
        ▼                                                    ▼
 IDEA-BANK.md / topic ──► [script]  Claude ──► hooks.json (3 hooks) ──► owner picks ──► video.json + demo.json + script.md
                               ▲                                                              │
     LEARNED-PLAYBOOK.md ──────┘                                                              ▼
                                       [voice]  ElevenLabs /with-timestamps ──► audio/<scene>.mp3 + <scene>.align.json
                                                (recordings: [align] local Whisper ──► .align.json)
                                                                                              ▼
                                       [demo]   Playwright + Edge + personal Dev org
                                                narration-anchored steps ──► raw frames + step log
                                                retime to narration ──► recording/demo.mp4 + demo.timeline.json
                                                                                              ▼
                                       [broll]  local library │ Pexels ──► assets/broll/* + assets/CREDITS.json
                                                                                              ▼
                                       [sync]   ──► src/generated/meta/<slug>.json (words, demo timeline, credits)
                                                    public/media/<slug>/{audio,assets,recording}
                                                                                              ▼
                                       [render] Remotion (offline, deterministic) ──► out/<slug>.mp4 (-14 LUFS), cover, .srt, post.txt
                                       [thumbnail] Claude titles + Remotion stills ──► out/thumbnail-{A,B,C}.png
                                                                                              ▼
                                       [qa]     ──► out/qa.json + out/qa.md + out/contact-sheet.png    ══ GATE ══╗
                                                                                                                 ▼
                                       [publish] upload PRIVATE ──► owner reviews in Studio ──► --approve ──► public │ publishAt
                                                                                              ▼
                                       [analytics] 48 h / 7 d / 28 d ──► videos/<slug>/metrics.json + data/metrics.json
                                       [learn]  Claude on top 5 / bottom 5 ──► LEARNED-PLAYBOOK.md (+ ARCHIVE) ──► next [script]
```

### 3.2 Layering rules (unchanged principles)

- **Network only in `engine/`.** That covers ElevenLabs, Anthropic, Pexels, Google and Playwright. Remotion components
  read only files synced to `public/media/` and data in `src/generated/meta/`.
- **Pure logic in `src/lib/`.** It is shared by Node and Remotion: alignment → words, caption pages, camera keyframes,
  retime maps, the variety rule. It is unit-tested and imported with `.ts` extensions, with no React or `remotion` imports.
- **Schemas in `src/schema/`** (zod). JSON Schemas are generated to `schema/` for VS Code autocomplete.

### 3.3 New and changed modules

| Path | Phase | Responsibility |
|---|---|---|
| `src/schema/project.ts` | 1 | `project.json` contract + `resolveVideo(project, video)` (merges defaults) |
| `src/schema/video.ts` | 1-4 | `language`, `format`, `strategy`, `pace`, extended `voice`; new scene types `screen`, `broll`; `thumbnail`; `publish` extensions |
| `src/lib/alignment.ts` | 1 | Character timings → caption words (handles lexicon and audio tags), time-edit remapping |
| `src/lib/captions.ts` | 1 | Uses real word timings when present, otherwise the estimator; pages of 2-4 words; SRT |
| `engine/elevenlabs.ts` | 1 | `/with-timestamps` for both endpoints, quota check, `previous_text`/`next_text` continuity |
| `engine/voice.ts`, `engine/pauses.ts` | 1 | Pause shaping (insert and trim) and a pace check; the same edit list is applied to audio **and** alignment |
| `engine/align.ts` | 1 | Optional: local Whisper word timestamps → `.align.json` for recordings and legacy drafts |
| `src/schema/demo.ts` | 2 | `demo.json` steps + `demo.timeline.json` contract |
| `engine/demo/*.ts` | 2 | `login.ts`, `browser.ts` (Edge/fallback, isolation, org guard), `recorder.ts`, `steps.ts`, `retime.ts`, `encode.ts` |
| `src/lib/camera.ts`, `src/lib/retime.ts` | 2 | Pan/zoom keyframes from the timeline; warp map recorded time → narration time |
| `src/scenes/ScreenScene.tsx` (+ `DeviceFrame`, `DemoCursor`, `Spotlight`) | 2 | Plays the recording with camera moves, cursor, highlights |
| `engine/broll.ts`, `engine/pexels.ts` | 3 | Provider interface, local library, Pexels, credits |
| `src/scenes/BrollScene.tsx` | 3 | Slow zoom, brand colour grade, overlay text |
| `src/compositions/Thumbnail.tsx`, `engine/thumbnail.ts` | 4 | 1280x720 and 1080x1920 stills, variants A/B/C |
| `engine/claude.ts`, `engine/script.ts` | 5 | Messages API via `fetch`, structured output, validate-and-retry, prompt assembly |
| `engine/youtube/{oauth,upload,analytics,reporting}.ts` | 6 | Loopback OAuth, resumable upload, captions, thumbnail, approval, analytics |
| `engine/learn.ts` | 6 | Ranking, Claude findings, deterministic playbook rewrite |
| `engine/pipeline.ts`, `engine/cache.ts`, `engine/qa.ts`, `engine/budget.ts` | 7 (cache and budget from Phase 1) | `make`, step cache, QA report, spend ledger |

**New dependency:** only `playwright-core` (exact version, ≥ 1.64). Every HTTP API is called with `fetch`, and OAuth uses
`node:http`, so there is no SDK bloat and no extra binaries.

---

## 4. Data flow per step

| Step | Inputs (cache key) | Outputs | Network |
|---|---|---|---|
| `script` | topic, playbook hash, CONTENT-RULES hash, scene catalogue (from zod), model | `hooks.json`, then `video.json`, `demo.json`, `script.md` | Anthropic |
| `voice` | spoken text (after lexicon), voice settings, pace settings, model, language | `audio/<id>.mp3`, `audio/<id>.align.json`, `.tts.json` | ElevenLabs |
| `align` (optional) | audio file hash + voiceover text | `audio/<id>.align.json` (`source: "whisper"`) | none (local Whisper) |
| `demo` | `demo.json`, narration timeline hash (alignment + scene timing), recorder settings | `recording/demo.mp4`, `recording/demo.timeline.json`, `recording/failures/*` | Salesforce (browser) |
| `broll` | `broll` scenes' queries, provider settings | `assets/broll/*`, `assets/CREDITS.json` | Pexels |
| `render` | existing `inputsHash` + `recording/` + project.json | `out/<slug>.mp4`, `cover.png`, `.srt`, `post.txt`, `render.json` | none |
| `thumbnail` | title options, video hash, variant presets | `out/thumbnail-{A,B,C}.png`, `out/cover-{A,B,C}.png` | Anthropic (titles only, cached) |
| `qa` | render hash, alignment, timelines, credits, script.md checklist | `out/qa.json`, `out/qa.md`, `out/contact-sheet.png` | none |
| `publish` | render hash + QA pass + facts checked | `publish.json` (videoId, state, history) | YouTube |
| `analytics` | `publish.json`, now, windows due | `metrics.json`, `data/metrics.json` | YouTube Analytics |
| `learn` | `data/metrics.json`, playbook | `docs/LEARNED-PLAYBOOK.md`, `docs/LEARNED-PLAYBOOK-ARCHIVE.md` | Anthropic |

The narration timing comes **first**, and the recording is anchored to it. If the voice changes, the `demo` cache
key changes and the demo is re-recorded. A retime-only pass from the existing raw frames is tried first, so the
browser run is skipped when only small timing shifts happened (section 7.3).

---

## 5. Folder contract changes

### 5.1 Per video

```
videos/<NNN-slug>/
  video.json                 content (+ language, format, strategy, screen/broll scenes, thumbnail, publish)
  demo.json            NEW   Playwright demo steps (optional; required when the video has screen scenes)
  hooks.json           NEW   3 Claude hook variants + the owner's pick
  script.md                  goal, facts checked (checkbox table = publish gate), sources, credits, review checklist
  publish.json         NEW   YouTube videoId, upload/approval history, hashes
  metrics.json         NEW   48h/7d/28d snapshots (committed once the repo is private)
  audio/
    <scene-id>.mp3           voiceover (ElevenLabs) or a recording (.wav/.mp3/.m4a/.aac)
    <scene-id>.align.json NEW word timings (ElevenLabs or Whisper)
    .tts.json                generated-file manifest (now also tracks the alignment hash)
    sfx/ + SOURCES.txt, music
  assets/
    broll/             NEW   stock clips/images used by broll scenes
    CREDITS.json       NEW   source, licence, author, URL, sceneId for every third-party asset
  recording/           NEW   git-ignored (large, depends on org state)
    demo.mp4                 retimed CFR 60 fps H.264, already in narration time
    demo.timeline.json       steps, boxes, cursor path, camera keyframes, drift report
    raw/                     temporary frames (deleted after a successful encode unless --keep-raw)
    failures/                screenshot + DOM excerpt + log per failed step
  .cache/              NEW   git-ignored: steps.json (step cache keys), make.log
  out/                       git-ignored: + thumbnail-{A,B,C}.png, cover-{A,B,C}.png, qa.json, qa.md, contact-sheet.png
```

### 5.2 Repository level

```
project.json           NEW   channel defaults (language, pace, voice, lexicon, captions, budget, youtube, demo, broll)
.env.example           NEW   key names only
secrets/               NEW   git-ignored: google-token.json, playwright/salesforce-dev.json
data/metrics.json      NEW   global metrics DB keyed by slug (committed once the repo is private)
data/ledger.json       NEW   git-ignored: monthly spend ledger (budget guard)
broll-library/         NEW   git-ignored: your own local clips, each with <file>.credit.json
docs/LEARNED-PLAYBOOK.md          NEW  active rules, dated, with confidence
docs/LEARNED-PLAYBOOK-ARCHIVE.md  NEW  retired rules (never deleted)
schema/{project,demo}.schema.json NEW  generated
tools/insights.ps1     NEW   wrapper used by Windows Task Scheduler
```

`.gitignore` additions: `secrets/`, `videos/*/recording/`, `videos/*/.cache/`, `data/ledger.json`,
`broll-library/` and `!.env.example`.

`data/metrics.json` stores numbers only, never tokens. It is JSON rather than SQLite because it holds fewer than
1,000 rows, diffs cleanly, and needs no native module (`node:sqlite` is still experimental on Node 22).

---

## 6. Schemas (JSON shapes; zod is the source of truth)

### 6.1 `project.json`

```jsonc
{
  "$schema": "./schema/project.schema.json",
  "language": "hi-Latn",                       // default for new videos; "en" | "hi-Latn"
  "pace": {
    "targetWpm": [130, 150],
    "sentencePauseSeconds": 0.45,              // inserted/trimmed after . ? !
    "commaPauseSeconds": 0.2,                  // after , ; :
    "maxPauseSeconds": 0.7,                    // any other silence is trimmed to this
    "maxTempoCorrection": 0.1                  // auto atempo within ±10% to hit the wpm band (STYLE: never > 1.1x)
  },
  "voice": {
    "provider": "elevenlabs",
    "elevenlabs": {
      "voiceId": "<chosen in Phase 1 bake-off>",
      "voiceName": "…",
      "model": "eleven_v4",
      "languageCode": "hi",                    // sent as language_code; bake-off decides "hi" vs omitted
      "stability": 0.5, "similarityBoost": 0.75, "style": 0, "speed": 1,   // style/speed: v2 models only
      "seed": 7
    }
  },
  "lexicon": { "SOQL": "so-quel", "LWC": "L W C", "Agentforce": "Agent force", "Apex": "Ay-pex" },
  "captionPages": { "minWords": 2, "maxWords": 4, "maxChars": 22, "breakOnPauseMs": 250 },
  "budget": {
    "monthlyUsd": 10,
    "elevenlabsPlanUsd": 6,                    // subscription counted first; the rest is for pay-per-use APIs
    "prices": { "anthropic": { "<model>": { "inputPerMTok": 0, "outputPerMTok": 0 } } }   // filled in Phase 5
  },
  "claude": { "scriptModel": "<Phase 5>", "lightModel": "<Phase 5>", "maxRetries": 3 },
  "broll": { "providers": ["local", "pexels"], "ai": { "enabled": false } },
  "demo": {
    "browser": "msedge",                        // fallback: "remotion-headless-shell"
    "viewport": { "width": 1536, "height": 864 },
    "deviceScaleFactor": 1.25,                  // 1920x1080 frames = 125% zoom (CONTENT-RULES: 110-125%)
    "jpegQuality": 92,
    "defaultTypingCps": 11,
    "hideSelectors": [".slds-global-header__item_profile", "…"]   // masks username/avatar etc.
  },
  "youtube": {
    "privacy": "private", "categoryId": "27", "madeForKids": false,
    "syntheticMediaWhenAiVoice": true,
    "defaultAudioLanguage": "hi", "captionLanguage": "hi-Latn",
    "publishSlots": ["FRI 19:00"], "timeZone": "Asia/Kolkata"
  }
}
```

A video's `video.json` overrides any of these. `resolveVideo()` merges them in `src/schema/project.ts`, which is
shared by `Root.tsx` (the sync registry also imports `project.json`) and the engine.

### 6.2 `video.json` additions

```jsonc
{
  "language": "hi-Latn",                         // optional; default from project.json; 001-004 pin "en"
  "format": "short",                             // "short" now; "long" reserved for Phase 8
  "strategy": { "topic": "SOQL in loops", "pillar": "dev", "hookType": "question", "idea": "IDEA-BANK#soql-in-loops" },
  "pace": { "sentencePauseSeconds": 0.5 },       // optional override
  "voice": { "elevenlabs": { "languageCode": "hi" } },  // partial override of project voice
  "scenes": [
    {
      "type": "screen", "id": "demo-build",
      "voiceover": "Setup mein jao, Flows kholo, aur New Flow pe click karo.",
      "layout": "full",                          // "full" | "split" (screen top, big keyword bottom)
      "title": "Flow Builder",
      "minZoom": 1.6,                            // readability floor (section 7.4)
      "keyword": "New Flow"                      // optional big label in split layout
    },
    {
      "type": "broll", "id": "pain",
      "voiceover": "…",
      "query": ["developer frustrated laptop", "server error screen"],
      "file": "broll/pexels-123.mp4",            // optional; filled from CREDITS.json if omitted
      "text": "101 queries?", "textHighlight": "101",
      "zoom": "in", "grade": "brand"
    }
  ],
  "thumbnail": { "titles": ["SOQL loop = crash"], "highlight": "crash", "icon": "code", "pick": "A" },
  "publish": {
    "title": "…", "caption": "…", "hashtags": ["salesforce"], "tags": ["soql", "apex"],
    "syntheticMedia": true,                      // default from project rule
    "privacy": "private"
  }
}
```

Validation rules added:

- **Variety rule:** at most 2 consecutive scenes of the same `type` (error).
- A `screen` scene needs `demo.json` and a recording, or it shows a placeholder plus a warning in Studio.
- Thumbnail titles have at most 5 words.
- `language` must match the script: Devanagari characters are an error.

### 6.3 `audio/<scene-id>.align.json`

```jsonc
{
  "version": 1,
  "source": "elevenlabs",                 // | "whisper" | "estimate"
  "audioFile": "demo-build.mp3",
  "audioSha256": "…",                     // the alignment is valid only for this exact file
  "textSha256": "…",                      // voiceover text it was built from
  "spokenText": "Setup mein jao, Flows kholo, aur New Flow pe click karo.",
  "words": [                              // caption words = voiceover words (tags stripped, lexicon undone)
    { "i": 0, "text": "Setup", "startMs": 40,  "endMs": 390 },
    { "i": 1, "text": "mein",  "startMs": 390, "endMs": 560 }
  ],
  "edits": [ { "atMs": 2210, "deltaMs": 180, "reason": "sentence-pause" } ],   // applied after generation
  "stats": { "speechMs": 4210, "wpm": 142, "tempo": 1.0 }
}
```

### 6.4 `demo.json`

```jsonc
{
  "$schema": "../../schema/demo.schema.json",
  "org": "salesforce-dev",                // storageState name in secrets/playwright/
  "startUrl": "/lightning/setup/Flows/home",   // relative to SF_DEMO_BASE_URL (.env)
  "scenes": ["demo-build", "demo-run"],   // screen scenes this recording covers, in order
  "colorScheme": "light",
  "steps": [
    { "action": "waitForSelector", "target": { "role": "button", "name": "New Flow" } },
    { "action": "click", "target": { "role": "button", "name": "New Flow" },
      "fallbacks": [ { "text": "New Flow" }, { "css": "button[title='New Flow']" } ],
      "at": { "scene": "demo-build", "word": "New Flow" } },          // contact happens when "New Flow" is spoken
    { "action": "zoomTo", "target": { "text": "Record-Triggered Flow" }, "scale": 2.2, "holdSeconds": 1.5,
      "at": { "scene": "demo-build", "wordIndex": 12 } },
    { "action": "highlight", "target": { "text": "Record-Triggered Flow" }, "style": "ring", "seconds": 1.2 },
    { "action": "type", "target": { "label": "Flow Label" }, "text": "Create Task on Close", "cps": 10 },
    { "action": "press", "key": "Enter" },
    { "action": "hover", "target": { "role": "link", "name": "Done" } },
    { "action": "scroll", "target": { "css": ".flow-canvas" }, "dy": 400, "seconds": 0.8 },
    { "action": "pause", "seconds": 0.8, "reason": "let viewers read" },
    { "action": "say", "scene": "demo-run", "word": "Save" },        // pure marker: block until this word
    { "action": "wait", "for": "networkidle", "maxSeconds": 8, "compressible": true }
  ],
  "cleanup": [ { "action": "goto", "url": "/lightning/setup/Flows/home" } ],   // run after recording, not filmed
  "retries": 2
}
```

`target` is one of `role`+`name`, `text`, `label`, `placeholder`, `testId` or `css`, plus optional `nth`, `exact`,
and `frame` (for iframes). Playwright CSS selectors pierce open shadow roots, which Lightning needs.

### 6.5 `recording/demo.timeline.json` (consumed by Remotion through sync)

```jsonc
{
  "version": 1, "fps": 60, "width": 1920, "height": 1080, "deviceScaleFactor": 1.25,
  "narrationHash": "…",                     // must match the current voice timeline or the scene warns "stale"
  "scenes": [ { "id": "demo-build", "fromMs": 0, "toMs": 7400 }, { "id": "demo-run", "fromMs": 7400, "toMs": 12900 } ],
  "steps": [
    { "i": 1, "action": "click", "targetMs": 2180, "actualMs": 2180, "box": { "x": 1502, "y": 210, "w": 140, "h": 40 } }
  ],
  "cursor": [ { "ms": 1700, "x": 900, "y": 540 }, { "ms": 2180, "x": 1570, "y": 230, "down": true } ],
  "camera": [ { "ms": 2050, "rect": { "x": 1210, "y": 120, "w": 620, "h": 775 }, "ease": "spring" } ],
  "highlights": [ { "fromMs": 2400, "toMs": 3600, "box": { … }, "style": "ring" } ],
  "drift": { "maxMs": 60, "holdsMs": 1210, "cutsMs": 2300 }
}
```

All times are on the **retimed** axis: 0 is the start of the first screen scene's window, and non-screen
scenes are cut out.

### 6.6 Other files

| File | Shape (summary) |
|---|---|
| `assets/CREDITS.json` | `[{ file, sceneId, provider: "pexels"\|"local", sourceUrl, author, authorUrl, licence: "Pexels License", licenceUrl, downloadedAt, sha256 }]` |
| `hooks.json` | `{ topic, generatedAt, model, variants: [{ id: "A", type: "question"\|"myth"\|"number"\|"statement", text, onScreen, why }], pick: "B"\|null }` |
| `publish.json` | `{ videoId, uploadedAt, uploadedSha256, state: "uploaded-private"\|"approved-scheduled"\|"public", publishAt, approvals: [{ at, action }], captionsId, thumbnail: "A" }` |
| `metrics.json` | `{ videoId, snapshots: { "48h"\|"7d"\|"28d": { pulledAt, dataThrough, views, averageViewDuration, averageViewPercentage, likes, comments, shares, subscribersGained, impressions?, ctr? } } }` |
| `data/metrics.json` | `{ version, videos: { [slug]: { attributes: { topic, pillar, hookType, language, durationSec, words, wpm, voice: { voiceId, model, stability }, visualMix: { screen, broll, graphics }, sceneCount, thumbnailVariant, postedAt, weekday, hourLocal }, snapshots } } }` |
| `out/qa.json` | `{ status: "pass"\|"warn"\|"fail", checks: [{ id, status, detail, value, threshold }] }` |

---

## 7. Key designs

### 7.1 Voice, pauses and pace (Phase 1)

1. **Spoken text.** Tokenise the voiceover into *caption words* (audio tags removed). Apply the lexicon **per token**
   and keep a map from each caption word to its character range in the spoken text. A one-to-many replacement
   such as `Trigger.new` → "trigger dot new" maps back to one caption word. Audio tags stay in the request text
   (v3/v4 directions) but are mapped to no caption word.
2. **Request.**
   - `eleven_v4`: `/v1/text-to-dialogue/with-timestamps` with one input.
   - Other models: `/v1/text-to-speech/{id}/with-timestamps`, with `previous_text`/`next_text` taken from the
     neighbouring scenes so the delivery flows across cuts.
   - The response is JSON with base64 audio. The `alignment` (not `normalized_alignment`) is used, because it
     indexes our own text.
3. **Words.** Each word's time runs from the minimum start to the maximum end of its non-space characters. If the
   returned characters don't match the sent text (more than 2% difference after a diff-based resync), the
   alignment is discarded with a warning and the estimator is used.
4. **Pause shaping** (v4 has no SSML). From the word timings, build an **edit list**:
   - the gap after each `. ? !` is set to `sentencePauseSeconds`
   - the gap after `, ; :` is set to at least `commaPauseSeconds`
   - any other gap above `maxPauseSeconds` is trimmed

   `pauses.ts` applies the list to the PCM (silence is inserted as true digital silence plus a 10 ms fade). The
   **same edit list** shifts the alignment, so the timings stay exact. This generalises today's `tightenPauses`;
   004's `maxPauseSeconds` keeps working.
5. **Pace.** Measure wpm over the shaped clip. If it is outside 130-150 and the needed correction is at most 10%,
   apply `atempo` (bundled FFmpeg) and scale the alignment. Otherwise warn and suggest adding or removing words.
6. **Cache and safety.** Cache key = hash of (spoken text, voice settings, pace, model, language, pipeline version).
   - The `.tts.json` human-recording rule is unchanged: a file the engine didn't make is never touched.
   - **Legacy drafts without `.align.json` are not regenerated automatically**, which would spend credits. They keep
     the estimator until `--force` or `npm run align` (free, local Whisper).
7. **Quota.** Before generating, `GET /v1/user/subscription` is checked. The run aborts if the remaining characters
   can't cover the job.

### 7.2 Captions (Phase 1)

- `VideoMeta` gains `words: Record<sceneId, Word[]>` and `wordSource`. The composition never reads files; sync puts
  the words into meta.
- `cueOffsetFrames()` uses real word times when present, so **every** cue (scene reveals, SFX) lands on the spoken
  word, not just the captions.
- Pages hold 2-4 words. A page breaks at punctuation, at pauses ≥ 250 ms, at `maxChars`, and always at scene ends.
  Code-like tokens (`Trigger.new`) are never split.
- **Karaoke style:** the active word gets the mint box (STYLE.md §2, Poppins Bold 56 px). The bottom edge stays
  ≥ 400 px above the frame bottom (`CAPTION_BOTTOM`).
- The SRT has one cue per page with exact times. It is uploaded to YouTube as the `hi-Latn` track.

### 7.3 Demo recorder (Phase 2): the realism core

**Browser and isolation**

- `playwright-core` launches `channel: "msedge"` in headless mode with a **fresh temporary profile** every run,
  never the owner's Edge profile. Login state comes only from `secrets/playwright/salesforce-dev.json`.
- If Edge can't be launched (blocked by policy), it falls back to Remotion's existing `chrome-headless-shell`
  through `executablePath`. Nothing is downloaded.
- **Org guard:** the run aborts unless the page origin matches `SF_DEMO_BASE_URL` and the host ends with
  `.develop.my.salesforce.com` (Developer Edition) or `.lightning.force.com` belonging to that My Domain. This
  makes it impossible to film an employer org by accident.
- `npm run demo:login` opens a **headed** isolated Edge at the org's login page. You log in yourself (MFA included),
  press Enter in the terminal, and the storageState is saved. Tip: set the session timeout of the personal org to
  12-24 h.

**Recording method (justification)**

| Option | Quality | Sync to steps | Verdict |
|---|---|---|---|
| `recordVideo` context option | Low, fixed-bitrate VP8, about 25 fps, dropped frames | Frame times unknown | ✗ Too soft for small Salesforce text |
| `page.screencast` with `path` (.webm VP9 / .mp4 AV1) | Good, `fps` option (≥ 1.64) | Frame timestamps not exposed; encoder settings opaque | Fallback |
| **`page.screencast` `onFrame` JPEG frames (q92)** + bundled FFmpeg encode | High (JPEG q92 at 1920x1080, then H.264 CRF 16) | **Every frame has a presentation timestamp on the same clock as the step log** | **Chosen** |
| Deterministic virtual-time capture (screenshot per frame) | Perfect | Perfect | ✗ Salesforce needs real time and network; about 10x slower |

Frames arrive only when the page repaints (variable frame rate). The encoder holds the last frame to build a CFR
60 fps file, which is visually identical for static moments. The Phase 2 spike must show **≥ 30 distinct fps
during cursor moves** on Lightning pages, or the fallback is used. Temporary frames take about 1 GB per minute
and are deleted after encoding.

**What is in the pixels and what is drawn by Remotion**

| In the recorded frames | Drawn by Remotion from the timeline (crisp at any zoom, brand tokens) |
|---|---|
| The real page, real hover and focus states (a real mouse is moved), viewport only (no browser chrome, no OS notifications) | The cursor, click ripple, highlight ring and spotlight |

Injected CSS (`addInitScript`) hides `hideSelectors`: user avatar and name, toasts, the setup assistant and the
cookie banner. It also disables the caret blink.

**Narration-driven timing**

1. Build the narration timeline with the same `buildTimeline` used for rendering (shared `src/lib`). This gives the
   absolute time of every word in the screen scenes, mapped onto the screen axis (screen scene windows joined
   together).
2. Each anchored step (`at` or `say`) gets a **contact time** τ: the click lands, typing starts, or the zoom
   settles. The human-like cursor move (eased Bézier, 350-700 ms by distance) starts at τ − move time. Typing
   uses a per-character delay (`cps`, with ±25% deterministic jitter from a seeded PRNG, so reruns are identical).
3. While recording, the recorder **waits** when it is early (a natural "reading" dwell). When it is late (slow page
   load), it acts as soon as possible and logs the lateness.
4. **Retime** (`src/lib/retime.ts`, pure and unit-tested) builds a piecewise warp from recorded time to narration
   time through all anchors:
   - **Too short:** hold frames at the end of the dwell, just before the next cursor move.
   - **Too long:** first cut `compressible` waits (page loads become hard cuts, which STYLE.md allows), then speed up
     loading spans up to 1.5x.
   - **Residual drift over 150 ms:** a QA warning with a suggested fix (add words or a pause in the narration).
5. Boxes, cursor points, highlights and camera keyframes are all mapped through the warp into
   `demo.timeline.json`.

**Reliability**

- Each step retries (default 2, with backoff) and tries its locator `fallbacks` in order. Every step has a timeout.
- On failure the recorder saves a screenshot, an ARIA snapshot of the area, and `failures/<step>.log`, then stops
  with a clear message.
- `--dry-run`: no frames are recorded and anchors are ignored. Every step runs fast, and every target must resolve
  to a visible, enabled element. This produces a selector report.
- `--step`: headed browser that waits for Enter before each step and prints the resolved locator.
- `cleanup` steps run after recording so the org stays reusable. Demo data must be fictional ("Acme Demo").

### 7.4 `screen` scene (Phase 2)

- `<Video>` from `@remotion/media` plays `recording/demo.mp4` with `trimBefore` set to the scene's window.
- The panel sits inside `CONTENT_BOX` with a rounded device frame. The brand header is on top and the captions
  below.
- **Camera:** the crop rectangle in source pixels comes from the `camera` keyframes (`zoomTo`, plus "follow cursor"
  between them at `minZoom`). It uses spring easing, keeps the panel's aspect ratio, and is clamped to the frame.
  The crop is applied as a CSS `transform` on the video, with no re-encoding.
- **Readability rule:** Lightning body text is 13 CSS px, which is 16 px in the 125% source. On a 1080-wide frame,
  phone-readable text needs ≥ 28 px, so the zoom must be ≥ 1.7 and a crop shows about 590 source px. The QA step
  computes the effective scale per frame and warns when it stays below `minZoom` for more than 1 s outside steps
  marked `overview`.
- **`split` layout:** the screen is on top (y 240-1150) with a big `keyword` and captions underneath.

### 7.5 B-roll (Phase 3)

- Provider interface: `search(query, orientation) → candidates`, then `fetch(candidate) → file + credit`.
- Providers are tried in order: `local` (`broll-library/` with sidecar `.credit.json`), then `pexels`. The `ai`
  provider stays behind `project.broll.ai.enabled=false`. No implementation is shipped; enabling one needs owner
  approval (AGENTS rule 3).
- **Pexels:** portrait first, and a file with height ≥ 1920 or the nearest one (landscape is centre-cropped).
  Downloads accept only `video/mp4` or `image/jpeg` content types, with extension and magic-byte checks, so an
  executable is never saved. Each download is hashed, recorded in `CREDITS.json`, and credited in the YouTube
  description ("Stock footage: Pexels – <author>").
- **`broll` scene:** slow Ken-Burns zoom, a brand colour-grade overlay (navy-to-night gradient, tokens only), and
  overlay text with an optional highlight word.
- **Variety rule:** the validator fails when more than 2 consecutive scenes share a `type`.

### 7.6 Thumbnails and cover (Phase 4)

- New compositions `Thumbnail` (1280x720) and `ShortCover` (1080x1920), registered as stills. Props: title
  (≤ 5 words), highlight word, icon or asset, background (a video frame, a B-roll still or the brand gradient), and
  layout preset A, B or C.
- `npm run thumbnail -- <video>`:
  1. The light Claude model proposes 6 titles of ≤ 5 words (or uses `thumbnail.titles`).
  2. The engine scores them for length and contrast and keeps 3.
  3. It renders `out/thumbnail-A/B/C.png` and `cover-A/B/C.png`.
- Safe zones:
  - YouTube's duration badge covers the bottom-right 200x80 of the thumbnail, so it stays clear.
  - Covers respect `SAFE_ZONE`.
- Note: Shorts thumbnails set by API are not reliably shown in the Shorts feed (the Shorts cover is a frame you
  choose in the app). Variants matter most for Instagram covers and long-form later. Phase 4 verifies this on a
  private upload.

### 7.7 Script generation and playbook (Phase 5)

1. `npm run script -- "<topic>"` or `npm run script -- --idea <n>` (line *n* of IDEA-BANK.md) creates the video
   folder via `new`.
2. **Call 1 (light model):** 3 hook variants of different types, an outline, and a claims list with *suggested*
   official sources. These are saved in `hooks.json`. The command shows the hooks (interactive pick when running in
   a TTY) or stops for `--hook B`.
3. **Call 2 (script model):** `video.json`, `demo.json` and a `script.md` draft.
   - The output is forced with tool use, whose `input_schema` is generated from the zod schemas.
   - It is validated with zod. If it fails, the zod issues are sent back, up to 3 retries within budget.
4. The prompt includes:
   - CONTENT-RULES.md and the STYLE.md pacing and caption rules
   - **LEARNED-PLAYBOOK.md** (high-confidence rules as rules; low-confidence ones as "hypotheses to test")
   - the scene catalogue generated from the schema `describe()` texts
   - a Hinglish style guide with examples, and a word budget (about 110 words for 45-55 s at 140 wpm)
5. **Facts gate:** `script.md` lists every technical claim in a checkbox table (claim, source URL, ☐ verified).
   Claude's sources start as *unverified*. **`publish` refuses until every box is ticked by you.** Claude's web
   search tool is off by default (it costs extra per search).
6. Prompt caching is used for the static system part. Every call goes through the budget guard.

### 7.8 Upload and approval gate (Phase 6)

**Setup**

- `npm run youtube:auth` runs the loopback OAuth flow (PKCE, `127.0.0.1` random port) and saves the refresh token to
  `secrets/google-token.json`.
- Scopes: `youtube.upload`, `youtube.force-ssl` (captions, thumbnails, updates) and `yt-analytics.readonly`.
- The README covers: creating a Google Cloud project, an OAuth "Desktop app" client, and the consent screen.
  Set the app to **"In production" (unverified is fine for personal use)**, because refresh tokens in "Testing"
  mode expire after 7 days.

**`npm run publish -- <video>`**

1. **Preconditions:**
   - the render is current
   - `qa.json` has no `fail`
   - every facts box is ticked
   - every CREDITS entry is complete
   - the spend is fine
2. **Upload** with `videos.insert` (resumable, `part=snippet,status`):
   - `privacyStatus: "private"`
   - `containsSyntheticMedia` (from config)
   - `selfDeclaredMadeForKids: false`
   - category 27 (Education), audio language `hi`
   - title, description (post text + sources + credits), tags
3. **Then** `captions.insert` (SRT, `hi-Latn`) and `thumbnails.set` (the chosen variant).
4. Write `publish.json` and print the Studio link: **"Review it, then run `--approve`."** In a TTY it asks
   "Approve now? [y/N]" (default No).

**`--approve [--at <ISO time> | --slot]`**

- Sets `publishAt` (the video stays private until then) or `privacyStatus: "public"`.
- It refuses if the local MP4's sha256 differs from the uploaded one, so you approve exactly what you reviewed.
- Reruns are idempotent: if already uploaded, only metadata is updated (`videos.update`).

**Quota and policy**

- Per video this uses 1 `videos.insert` + 400 (captions) + 50 (thumbnail) + 50 (update) units, against a
  default of 100 inserts plus 10,000 units/day.
- README section: the July 2020 private-lock policy, its removal (doc updated 2026), and the
  [audit and quota extension form](https://support.google.com/youtube/contact/yt_api_form). The form is only
  needed if you ever exceed the default quota.

### 7.9 Analytics and learning (Phase 6)

**`npm run analytics`**

- For each published video, pull every snapshot that is due (48 h, 7 d, 28 d after `publishedAt`) with
  `reports.query` (`ids=channel==MINE`, `filters=video==<id>`).
- Metrics: views, averageViewDuration, averageViewPercentage, likes, comments, shares, subscribersGained, and
  engagedViews when it is offered.
- The data is day-granular and arrives 24-72 h late, so each snapshot stores `dataThrough`. The 48 h snapshot is
  labelled "approximate".
- **Phase 6b (optional):** create a Reporting API job once, then join the daily `channel_reach_basic_a1` CSVs for
  impressions and CTR.

**`npm run learn` (weekly)**

1. Score each video with ≥ 7 d of data: `0.5·z(avgViewPct) + 0.3·z(log views) + 0.2·z(subs per 1k views)`.
2. Take the top 5 and bottom 5. With fewer than 10 videos, use all of them and set the flag `smallSample`.
3. Claude gets the attributes and metrics plus the current playbook, and must return **JSON**:
   `findings[{ statement, evidence: [slugs], effect, sampleSize, confidence }]` and `retire[{ ruleId, reason }]`.
4. The engine (not Claude) **rewrites** LEARNED-PLAYBOOK.md deterministically:
   - dated entries and confidence notes
   - "low confidence: n < 5 per group" flags
   - one suggested experiment for the next video (change one attribute)
5. Retired rules move to `LEARNED-PLAYBOOK-ARCHIVE.md` with the date and reason. **Rules are never deleted.**
6. The playbook is seeded with STYLE.md principles, labelled *"prior (reference Shorts), not our data"*.

`npm run insights` runs `analytics` and then `learn`. `tools/insights.ps1` sets the proxy and logs to
`out/insights.log`. The README documents a **per-user** Task Scheduler entry (no admin needed):

```
schtasks /Create /SC WEEKLY /D SUN /ST 10:00 /TN TrailheadSimplified-Insights /TR "powershell -NoProfile -ExecutionPolicy Bypass -File \"C:\Trailhead Simplified\tools\insights.ps1\""
```

### 7.10 Pipeline, caching and QA (Phase 7)

**`npm run make -- "<topic>" | <video>`**

- Runs the steps `script → (hook pick) → voice → demo (dry-run, then record) → broll → render → thumbnail → qa`.
- Every step has a cache key in `videos/<slug>/.cache/steps.json`, made of the input hash and the step code version.
  Unchanged steps are skipped.
- Flags: `--from <step>`, `--force <step>`, `--until <step>`.
- Logs go to the console (one line per step: `= cached`, `✓ 12.4s`, `✗ reason`) and to `.cache/make.log`.

**QA checks** (written to `out/qa.json` and `qa.md`):

| Check | Rule | Severity |
|---|---|---|
| Duration | 30-60 s (`format: short`) | fail |
| Caption timing source | 100% of voiced words have `elevenlabs` or `whisper` timings | warn |
| Caption sync (recordings) | Optional Whisper pass on the final MP4: median word offset ≤ 120 ms | warn |
| Loudness | I = -14 ± 1 LUFS and TP ≤ -1.0 dBTP (FFmpeg `ebur128`, bundled) | fail |
| Pace | Each scene and the whole video at 130-150 wpm (from alignment) | warn |
| Safe zones | Each sampled frame (1/s) is rendered twice: normally, and with a QA prop that makes all text transparent. The difference is the text mask, and no text pixel may fall outside the safe zones | fail |
| Screen readability | Effective zoom ≥ `minZoom` (section 7.4); code lines ≤ 50 chars, ≤ 16 lines | warn |
| Demo drift | Residual anchor drift ≤ 150 ms; recording not stale (`narrationHash`) | warn / fail when stale |
| Variety | At most 2 consecutive scenes of the same type | fail |
| Credits and licences | Every B-roll, music and SFX file has a credit | fail |
| Facts gate | All claims ticked in `script.md` | blocks `publish` only |

A contact sheet (FFmpeg `tile`) is saved for a quick visual review.

### 7.11 Budget guard (from Phase 1)

- `engine/budget.ts` keeps `data/ledger.json` (`{ month, entries: [{ at, service, units, usd }] }`).
- Before any paid call it estimates the worst case (for Claude: input tokens + `max_tokens` × price) and **refuses**
  if spend this month + estimate > `monthlyUsd − elevenlabsPlanUsd`. After the call it records the actual usage.
- ElevenLabs runs on the subscription quota (checked live). Keep usage-based billing **off** in the ElevenLabs account.
- Pexels and YouTube are free.
- Expected cost:
  - about USD 5-6 for ElevenLabs Starter (price to be confirmed when you buy it)
  - about USD 0.10-0.20 per video for Claude, so about USD 4/month covers 20+ videos

---

## 8. CLI commands

| Command | Phase | Network | Purpose |
|---|---|---|---|
| `npm run voice -- <video> [--force] [--bakeoff]` | 1 | ElevenLabs | Voice + `.align.json` + pause/pace shaping; `--bakeoff` renders sample voices for choosing |
| `npm run align -- <video>` | 1 | none | Whisper word timings for recordings/legacy drafts |
| `npm run demo:login` | 2 | Salesforce | Headed isolated login → storageState |
| `npm run demo -- <video> [--dry-run] [--step] [--headed] [--keep-raw] [--retime-only]` | 2 | Salesforce | Record, retime, encode the demo |
| `npm run broll -- <video> [--refresh <scene>]` | 3 | Pexels | Resolve B-roll, write credits |
| `npm run thumbnail -- <video>` | 4 | Anthropic | 3 title variants → thumbnails + covers |
| `npm run script -- "<topic>" \| --idea <n>` / `-- <video> --hook B` | 5 | Anthropic | Hooks, then video.json + demo.json + script.md |
| `npm run youtube:auth` | 6 | Google | One-time OAuth |
| `npm run publish -- <video> [--approve] [--at ISO \| --slot] [--thumbnail B]` | 6 | YouTube | Private upload + approval gate |
| `npm run analytics [-- <video>]` / `npm run learn` / `npm run insights` | 6 | YouTube, Anthropic | Metrics and the learning loop |
| `npm run qa -- <video>` | 7 | none | QA report |
| `npm run make -- "<topic>" \| <video> [--from/--until/--force <step>]` | 7 | all | One-command pipeline |
| `npm run spend` | 1 | none | Ledger summary for this month |

Scripts that use the network run `node --use-env-proxy --env-file-if-exists=.env engine/cli.ts …`, as `voice`
does today. The Playwright browser uses the system proxy, which is a separate mechanism (see Risk R4).

`.env.example`:

```
ELEVENLABS_API_KEY=
ANTHROPIC_API_KEY=
PEXELS_API_KEY=
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
SF_DEMO_BASE_URL=https://<your-domain>-dev-ed.develop.my.salesforce.com
```

---

## 9. Risks and mitigations

| # | Risk | Likelihood | Mitigation |
|---|---|---|---|
| R1 | Hinglish in Roman script sounds unnatural or mispronounced with the chosen voice and model | Medium | Phase 1 **bake-off**: 3 Indian voices × (`language_code` "hi" vs auto) × v4/v3 on one sample paragraph (about 2k credits). Lexicon for both Hindi and tech words |
| R2 | ElevenLabs alignment for v4 or dialogue differs from the input text (tags, normalisation) | Low-Med | Diff-based resync; fallback to Whisper or the estimator with a warning; unit tests with real captured responses |
| R3 | Corporate Edge policies (forced extensions, sign-in, DLP) affect automated Edge | Medium | Isolated profile, headless mode; fallback to Remotion's headless shell. A Phase 2 spike checks this first |
| R4 | Browser traffic to Salesforce is blocked or inspected by the proxy | Medium | The spike tests Edge with the system proxy and a PAC file, and also with an explicit `proxy` option. This is a personal org on a corporate network, so you accept that the traffic is visible to the employer's proxy (see the question in section 12) |
| R5 | A Salesforce UI change breaks selectors; Lightning's shadow DOM | High over time | Role/text-first locators, fallbacks, dry-run report, failure screenshots, `--step` mode; Phase 5 can ask Claude to repair a selector from an ARIA snapshot |
| R6 | Session expiry or MFA prompts mid-run | Medium | Session check before recording, clear "run demo:login" message, longer session timeout in the personal org. No automated MFA (no TOTP seeds stored) |
| R7 | Screencast frame rate too low on heavy pages | Medium | Measured in the spike; fallback to `screencast.start({ path, fps: 60 })`; reduce `size` |
| R8 | The org recording shows personal data (username, email, org ID) | Medium | Default `hideSelectors` mask; QA contact-sheet review; fictional demo data |
| R9 | YouTube policy on "inauthentic / mass-produced" AI content (monetisation) | Medium | Real recordings + original expertise + human fact gate + approval gate; synthetic disclosure on |
| R10 | Stale recording after a voice change → desync | Medium | `narrationHash` in the timeline; scene shows "stale" in Studio; `--retime-only` fixes small shifts without the browser |
| R11 | Claude invents facts or sources | High | Facts gate blocks publish; sources start as "unverified" |
| R12 | Budget overrun | Low | Ledger guard refuses calls; ElevenLabs quota check; usage-based billing off |
| R13 | OAuth refresh token expires (Testing mode, 7 days) | High if missed | README: set consent screen to "In production"; `publish` detects `invalid_grant` and prompts for `youtube:auth` |
| R14 | Metrics committed while the repo is still public | Medium | `project.json` `metrics.commit` stays `false` (metrics paths git-ignored) until you confirm the repo is private; Phase 6 flips it |
| R15 | Large recordings fill disk / git | Low | `recording/` git-ignored; raw frames deleted after encode |
| R16 | Uncommitted work already in the tree (new scenes, voice drafts, 004) mixes with phase diffs | Certain | Commit the current baseline before Phase 1 (your go-ahead needed) |

---

## 10. Phased plan and acceptance tests

Every phase must end with:

- `npm run lint`, `npm test` and `npm run validate` passing
- README and AGENTS updates for new commands, folders and rules
- at least one render inspected (frames or a contact sheet)
- a short report with what changed, how to test it, and what is needed from you

Then I stop for your review.

### Phase 1: Language config, voice with timestamps, exact captions

**Scope**

- `project.json` + schema + `resolveVideo`; `language`/`format`/`strategy`/`pace` in `video.json`; 001-004 pinned
  to `en`
- AGENTS.md (C1-C3, C6-C8), STYLE.md (C4, C5), WORKFLOW decision log, `.env.example`, `.gitignore`
- ElevenLabs `/with-timestamps` (both endpoints), quota check, continuity context, budget ledger + `npm run spend`
- Lexicon-aware alignment → words; pause shaping with an alignment-preserving edit list; pace check with tempo
  correction ≤ 10%
- `npm run align` (local Whisper) for recordings and legacy drafts
- Captions: real timings, 2-4 word pages, karaoke active-word box, exact SRT; cues and SFX use real timings
- `npm run voice -- --bakeoff` for Hinglish voice selection
- A new Hinglish sample video `005` (about 45 s, existing scene types)

**Acceptance tests**

1. Unit tests:
   - character alignment → words (lexicon 1→n, audio tags, punctuation, mismatch fallback)
   - edit list → alignment remap
   - caption paging (2-4 words, never across scenes, code tokens unbroken)
   - SRT times equal the word times
   - `cueOffsetFrames` uses alignment
   - project-defaults merge
   - a voice cache hit makes no API call, and recordings are never overwritten (mocked `fetch`)
   - budget guard refuses over-cap calls
2. 005 renders. On a contact sheet at 4 timestamps, the highlighted word matches the word heard. Sync is
   measured against the audio itself: caption word edges at every pause are within a median ≤ 80 ms of the
   real silence (measured 14 ms). Whisper can't be the reference: its word starts run 150-250 ms early
   (calibrated 2026-12-19 against known pause onsets).
3. Per-scene wpm for 005 is within 130-150, and every sentence pause is 0.4-0.5 s (measured on the WAV).
4. 001-004 still validate and render with estimated caption timings when no `.align.json` is present, and no
   ElevenLabs call is made for them. `npm run align -- 004` gives captions synced within ≤ 120 ms.

### Phase 2: Playwright demo recorder and `screen` scene

**Scope:** spike (Edge launch, proxy, screencast fps on Lightning); `demo.json` schema + JSON Schema;
`demo:login`; recorder with org guard, isolation, narration anchors, retime, encode; dry-run, step and retries
modes; failure artefacts; `screen` scene with device frame, camera, cursor, highlights; a 005 or 006 demo in the
personal org (for example "create a record-triggered Flow").

**Acceptance tests**

1. Unit tests: anchor times from narration; warp builder (hold, cut, speed-up, drift report); camera keyframes and
   readability math; demo schema valid and invalid cases; org-guard host check.
2. `npm run demo -- 006 --dry-run` resolves every selector. One deliberately broken selector produces a screenshot
   + log and a non-zero exit code.
3. In the recorded video, each anchored click lands within ≤ 100 ms of its word (frame inspection at the word
   times from `.align.json`). The effective frame rate is ≥ 30 distinct fps during cursor moves.
4. The rendered `screen` scene: text is readable on a phone-sized contact sheet, the camera reaches every `zoomTo`,
   no profile name or email is visible, and nothing sits outside the safe zones.
5. A pointer to a non-Developer-Edition URL aborts before any navigation.

### Phase 3: B-roll and variety

**Scope:** provider interface; local library; Pexels; CREDITS.json; `broll` scene; variety rule; AI feature
flag (off, no provider).

**Acceptance tests:** unit tests for candidate selection, licence/credit completeness, content-type and
magic-byte rejection, and the variety rule. `npm run broll` fills the B-roll scenes of a sample video. The render
shows the zoom, grade and text. The description draft contains the credits. A second run is fully cached (no
network). The validator fails on 3 identical consecutive types.

### Phase 4: Thumbnails and covers

**Scope:** `Thumbnail` and `ShortCover` compositions, presets A/B/C, `npm run thumbnail`.

**Acceptance tests:** 3 PNGs of each size. Titles are ≤ 5 words and the highlight word is coloured. Text is
inside the safe areas, including the YouTube duration-badge zone. Contrast is ≥ 4.5:1, computed from the token
colours (unit test). A rerun without changes costs USD 0.

### Phase 5: Script generation and playbook

**Scope:** `claude.ts` (fetch, tool-use structured output, prompt caching, budget), `script.ts`, `hooks.json`
flow, facts table, LEARNED-PLAYBOOK.md seed + archive file, prompt assembly.

**Acceptance tests:** with a mocked Claude, invalid JSON is retried with the zod issues and stops after 3 tries.
With the real API, one topic from IDEA-BANK.md gives 3 hooks of different types; after the pick, `video.json`
and `demo.json` validate on the first or second try; `script.md` contains a facts table with every box
unticked. The cost is logged in the ledger, and `publish` (dry) refuses because of the facts gate.

### Phase 6: Upload, analytics and learning

**Scope:** OAuth, upload (private, captions, thumbnail, synthetic flag, scheduling), approval gate,
`publish.json`, analytics windows, `metrics.json` + `data/metrics.json`, `learn`, README sections (Google Cloud
setup, audit history and form, Task Scheduler). Optional 6b: Reporting API reach.

**Acceptance tests:**

1. Unit tests: request payloads (status/publishAt combinations), the hash-mismatch refusal, snapshots due by
   window, ranking and the small-sample flag, and that the playbook rewrite keeps archived rules.
2. A real private upload of a sample video, with captions and thumbnail attached and the synthetic flag set
   (checked in Studio by you), then `--approve --at` a future time shows "Scheduled".
3. `npm run analytics` on that video writes `metrics.json`, and with no data yet it records `dataThrough`.
4. `npm run learn` with fewer than 10 videos writes only flagged, low-confidence hypotheses.

### Phase 7: One-command pipeline and QA

**Scope:** `pipeline.ts`, `cache.ts` hardening, `qa.ts` (all checks in §7.10), `npm run make`, `npm run qa`,
`tools/insights.ps1`, Task Scheduler docs.

**Acceptance tests:** `npm run make -- "<new topic>"` reaches a QA report after the hook pick and your facts
pass. A second `make` run is fully cached in under 30 s. Changing one voiceover line re-runs only voice → demo
(retime-only if possible) → render → QA. A video with a caption outside the safe zone fails QA. Loudness is
-14 ± 1 LUFS.

### Phase 8 (later): Long-form 16:9

`format: "long"` → a 1920x1080 composition, chapters, end screens, thumbnails as the primary CTR lever,
5-10 minutes. Out of scope until you ask for it.

---

## 11. What I need from you, by phase

| Phase | Needed |
|---|---|
| Before 1 | Approval of this design. A go-ahead to **commit the current uncommitted baseline** (R16). **Rotate the ElevenLabs key** (open item in WORKFLOW.md) |
| 1 | Buy the ElevenLabs **Starter** plan (paid, your account) and keep usage-based billing off. Listen to the bake-off samples and pick a voice. A Hinglish topic for 005 (or I take one from IDEA-BANK) |
| 2 | Your personal **Developer Edition** org (sign up at developer.salesforce.com if needed), its My Domain URL in `.env`, a manual `demo:login`. The org's session timeout raised to 12-24 h |
| 3 | A Pexels API key (free account) in `.env` |
| 5 | An Anthropic API key in `.env`, and a monthly limit set in the Anthropic console as a second safety net |
| 6 | Make the repo **private**. Create a Google Cloud project + OAuth Desktop client (I give step-by-step instructions); `GOOGLE_CLIENT_ID/SECRET` in `.env`; run `youtube:auth` |
| 7 | Optional: approve creating the per-user scheduled task |

## 12. Remaining open questions (answer any time before the phase)

1. **Instagram Reels** stay a manual upload (`post.txt` + `cover-A.png`). Automating them needs a Meta Business
   account and app, which is a new account. Do you want that as a later phase?
2. **Corporate proxy visibility (R4):** demo recording sends traffic to your personal Salesforce org through the
   employer's network. Is that acceptable, or should recording happen only off the corporate network?
3. **Signature lines** (CONTENT-RULES): should the Hinglish intro line come after the 3-second hook (STYLE.md) or
   first? This affects the script prompt.
