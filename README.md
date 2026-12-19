# Trailhead Simplified - Video Engine

> **Salesforce Simplified. Career Amplified.**

A JSON-driven video production engine for the **Trailhead Simplified** channel. Describe a video in
a `video.json` file, and the engine renders a branded, captioned, vertical MP4 ready for
**YouTube Shorts** and **Instagram Reels**. No manual editing.

Built with [Remotion](https://www.remotion.dev) 4, React 19, TypeScript and Node.js.

| Output | |
|---|---|
| Format | MP4 (H.264 + AAC), 1080 x 1920, 9:16, 30 fps (60 optional) |
| Extras per video | cover image, `.srt` subtitles, post caption with hashtags |
| Language | Hinglish in Roman script (`hi-Latn`, channel default in `project.json`) or English (`en`) per video |
| Branding | Night `#0B111D` · White `#FFFFFF` · Trailhead Blue `#0070D2` · Deep Navy `#00386B` · Pill Green `#1E6B4B` · Mint `#A8E6C4` · Poppins Bold + Inter |

---

## Quick start

**Requirements:** Windows, Node.js 22.21+ or 24.5+ (24 recommended), npm. No Docker, no system FFmpeg
(Remotion bundles FFmpeg and a headless Chrome). The wider editing toolkit (HyperFrames, full FFmpeg,
Whisper, yt-dlp) is optional; see [SETUP.md](SETUP.md).

```powershell
npm ci
npm run dev                       # opens Remotion Studio with every video
npm run render -- 001             # renders videos/001-.../out/001-....mp4
```

> **Corporate network:** if a Node command fails with `ECONNRESET` / `fetch failed`, enable the proxy
> for Node first: `$env:NODE_USE_ENV_PROXY = "1"`. Rendering itself is fully offline.

## Making a video

```powershell
npm run new -- "SOQL basics"      # 1. creates videos/003-soql-basics/
#                                   2. edit video.json (VS Code autocompletes it) and script.md
npm run voice -- 003              # 3. voiceover with word timings (ElevenLabs), or record your own (+ npm run align)
npm run dev                       # 4. preview in Studio; edits to video.json reload live
npm run validate -- 003           # 5. check content, audio and duration
npm run render -- 003             # 6. render MP4 + cover + subtitles + post text
```

Everything for a video lives in its own folder:

```
videos/003-soql-basics/
  video.json      the content (scenes, voiceover text, publish caption)
  script.md       notes: goal, facts checked, sources, review checklist
  audio/          one voiceover file per scene: <scene-id>.wav|mp3|m4a  (+ optional music)
    sfx/          sound effects used by the scenes' "sfx" cues (+ SOURCES.txt with their licences)
  assets/         screenshots and diagrams used by image scenes
  out/            render output (not committed)
    003-soql-basics.mp4  cover.png  003-soql-basics.srt  post.txt  render.json
```

## `video.json`

```json
{
  "$schema": "../../schema/video.schema.json",
  "title": "Flow vs Apex in 60 seconds",
  "scenes": [
    {
      "type": "hook",
      "id": "hook",
      "kicker": "Salesforce in 60 seconds",
      "headline": "Flow or Apex? Decide in 60 seconds.",
      "highlight": ["Flow", "Apex?"],
      "voiceover": "Flow or Apex? Learn how to decide in sixty seconds."
    },
    {
      "type": "code",
      "id": "apex-example",
      "title": "When Apex wins",
      "language": "apex",
      "code": "for (Account a : Trigger.new) {\n  changed.add(a.Id);\n}",
      "highlightLines": [2],
      "voiceover": "Thousands of records and an external API call? That is Apex territory."
    },
    { "type": "cta", "id": "cta", "voiceover": "Follow Trailhead Simplified for more Salesforce tips." }
  ],
  "publish": { "caption": "Flow first, Apex when needed.", "hashtags": ["salesforce", "apex"] }
}
```

### Scene templates

| `type` | Use it for | Key fields |
|---|---|---|
| `hook` | Bold opening line (first 3 seconds) | `headline`, `kicker`, `highlight[]`, `style` (`rise`/`slam`), `headlineCue`, `myth` `{label, strikeCue}` (badge wall struck through, then cleared) |
| `title` | Section title | `title`, `subtitle`, `pill` |
| `bullets` | 1-6 key points revealed one by one | `heading`, `items[]`, `numbered` |
| `compare` | Two options side by side (e.g. Flow vs Apex) | `left` / `right` `{label, items[]}`, `verdict` |
| `code` | Highlighted Salesforce code (Apex, SOQL, JS, HTML, ...) | `code`, `language`, `fileName`, `highlightLines[]`, `caption` |
| `question` | Interview question card with revealed answer | `question`, `answer[]`, `level`, `label` |
| `image` | Screenshot or diagram from `assets/` with slow zoom | `file`, `title`, `caption`, `fit` |
| `breakdown` | A central node with 2-4 connected parts (e.g. the parts of an agent) | `hub`, `hubIcon`, `heading`, `parts[]` `{title, detail, icon, cue}` |
| `chat` | Animated chat: user message, reasoning steps that tick off, typing dots, reply | `user`, `steps[]` `{label, value, cue}`, `reply`, `replyCue`, `agentName` |
| `bridge` | "Why the usual advice fails" + roadmap: myth card crossed out, the real question, numbered roadmap | `myth` `{label, text, bustCue}`, `truth` `{label, text, cue}`, `roadmap` `{heading, items[], cue}` |
| `counter` | Optional code block + a counter that speeds up and turns red past a limit (governor limits) | `code`, `label`, `limit`, `countCue`, `overflowCue`, `error`, `takeaway`, `takeawayCue` |
| `flow` | "Interview trap": optional question card, a code panel that types frantically then shakes and greys out, a code-drawn Flow canvas (start / decision / action) that builds in its place, verdict with a highlighter sweep | `heading`, `question` `{label, text, cue}`, `nodes[]` `{kind, label}`, `versus` `{label, fileName, lines, cue}`, `focusCue`, `buildCue`, `verdict`, `verdictHighlight`, `verdictCue` |
| `reveal` | "Before → after" cards swapped by a three-band diagonal wipe, optional channel pill | `before` `{label, text}`, `after` `{label, rows[]}` `{tag, text, cue}`, `wipeCue`, `brandCue` |
| `cta` | Logo, follow button and tagline; or YouTube/Instagram pills tapped by a cursor | `headline`, `subline`, `button`, `channels[]` `{platform, handle, button, doneLabel, cue}` |

`cue` / `replyCue` / `...Cue` name a voiceover word: the element appears when that word is spoken (default: the
part title or step label; if the word isn't in the voiceover, reveals are spread evenly). Icons:
`agent`, `target`, `list`, `bolt`, `shield`, `chat`, `user`, `flow`, `code`.

Every scene has a unique `id` and may have `voiceover` (narration in the video's language, also used for the burned-in
captions), `durationInSeconds` (override), `step` (a `"1 / 3"` progress chip in the header) and `sfx`
(sound effects, below). Video-level options: `language` (`hi-Latn` | `en`), `strategy` (topic, pillar, hook
type for analytics), `fps` (30/60), `captions`, `captionPages`, `pace`, `voice` (below), `music` (`file`, `volume`),
`coverAtSeconds`, `publish`. The full contract is in [src/schema/video.ts](src/schema/video.ts).

### Channel defaults: `project.json`

[project.json](project.json) holds the defaults every video inherits: `language`, `voice` (the ElevenLabs
channel voice), `lexicon` (pronunciation fixes such as `"SOQL": "sock-el"`), `pace`, `captionPages` and the
paid-API `budget`. Anything set in a `video.json` wins; a video whose `voice.elevenlabs` names its own `voiceId`
keeps its voice settings exactly as written. VS Code autocompletes it from `schema/project.schema.json`.

### Timing, voice and captions

- A scene lasts as long as its voiceover audio (+ short padding). Without audio, the length is
  estimated at 150 words/minute, so you can preview before recording.
- `npm run voice` makes the voiceovers. Your own recordings (`audio/<scene-id>.wav|mp3|m4a`)
  always take priority and are never overwritten. `--dry-run` lists what would be generated and the
  characters it costs.
  - `"provider": "elevenlabs"` (the channel default): needs `ELEVENLABS_API_KEY` in `.env`
    ([SETUP.md](SETUP.md), [.env.example](.env.example)); `npm run voice -- --voices` lists the voice IDs on
    your account, `npm run voice -- --bakeoff` renders the same Hinglish paragraph in several voices to
    `out/voice-bakeoff/`.

    ```json
    "voice": {
      "provider": "elevenlabs",
      "elevenlabs": { "voiceId": "FmBhnvP58BK0vz65OOj7", "voiceName": "Viraj", "model": "eleven_v4", "stability": 0.5, "seed": 7 }
    }
    ```

    `model`: `eleven_v4` (most expressive), `eleven_v3` (expressive) or `eleven_multilingual_v2`
    (steady; also uses `style` and `speed`). `languageCode` (e.g. `"hi"`) enforces a language. Lower
    `stability` = more emotion. With v3/v4 you can direct the delivery with audio tags in the voiceover,
    e.g. `"[excited] Try it free!"`. Tags are never shown in captions. `lexicon` fixes pronunciation for
    both providers; captions still show the original spelling. A scene can add its own `lexicon` (e.g.
    `{ "Queueable": "Q-able" }`) to fix one mispronounced scene without re-voicing the others. To find the
    right spelling by ear: `npm run voice -- 005 --try rule --word Queueable --as "Q-able|Kyoo-able"` writes one
    clip per spelling to `out/pronunciation/`.
  - Each ElevenLabs clip comes with **word timings** (`audio/<scene-id>.align.json`) and is shaped to
    `pace`: 130-150 wpm, about 0.45 s after each sentence, at least 0.2 s after commas, no pause over 0.7 s,
    and at most ±10% tempo. The audio and the word timings get the same edits, so they stay in sync.
  - `"provider": "windows"`: the voices built into Windows (`name`, `rate`), fully offline, no word
    timings. `maxPauseSeconds` (legacy) shortens every pause in generated clips.
- Captions are generated from the voiceover **text**, so they are always spelled correctly. Pages hold
  2-4 words and the spoken word sits in a mint box (karaoke). With word timings (ElevenLabs, or
  `npm run align` for recordings, using local Whisper) captions, scene cues and sound effects land
  exactly on the spoken word; without them, timing is estimated across the clip. `npm run validate`
  tells you which scenes are estimated or out of date.
- `npm run validate` warns when a video is outside the 30-60 second target.

### Music, sound effects and loudness

- `music`: a royalty-free track in `audio/`, looped with a 1 s fade in/out. With ElevenLabs or recorded
  voices, `volume` 0.03-0.04 keeps a -14 LUFS track about 20 dB under the voice (STYLE.md).
- `sfx` on any scene: `[{ "file": "sfx/pop.wav", "cue": "Subagents", "volume": 0.45 }]`. The sound plays
  when the `cue` word is spoken, or `atSeconds` after the scene starts. Files live in `audio/sfx/`.
- Every render is **mastered** to -14 LUFS / -1.5 dBTP (two-pass loudnorm with Remotion's bundled
  FFmpeg; the video stream is copied untouched), so voices from any source end up equally loud.

## Commands

| Command | Purpose |
|---|---|
| `npm run new -- "Title"` | Create a new numbered video folder |
| `npm run list` | Duration, voiceover coverage and render status of every video |
| `npm run validate [-- <video>]` | Check content, assets, audio and duration |
| `npm run voice -- <video>` / `-- --all` | Voiceovers with word timings and pace shaping (ElevenLabs) or Windows drafts (`--force`, `--dry-run`, `--voices`, `--bakeoff`) |
| `npm run align -- <video>` / `-- --all` | Word timings for recordings and older drafts with local Whisper (`--force`, `--model`) |
| `npm run voice -- <video> --try <scene> --word W --as "a\|b"` | Voice one scene with several spellings of a word, to fix pronunciation by ear (then set the scene's `lexicon`) |
| `npm run spend` | Paid API usage this month vs the budget in `project.json` |
| `npm run dev` | Open Remotion Studio |
| `npm run render -- <video>` | Render one video (`--force`, `--concurrency N`) |
| `npm run render:all` | Render every video; unchanged videos are skipped |
| `npm run brand` | Export the YouTube profile picture, banner and watermark to `out/brand/` |
| `npm run sync` | Regenerate Studio data (runs automatically with dev/render) |
| `npm run lint` / `npm test` | ESLint + TypeScript / unit tests |

`<video>` is a folder name or a unique prefix, e.g. `001`.

## Project structure

```
engine/      Node CLI: new, list, validate, voice, align, render, spend, sync, brand
src/
  schema/      video.json and project.json contracts (zod)
  lib/         timeline, captions, word alignment and shared types
  brand/       colours, fonts, safe zones, logo path
  components/  animated text, code block, captions, header, progress bar
  scenes/      one component per scene type
  compositions/ShortVideo.tsx   the video itself; BrandStills.tsx = YouTube channel artwork
public/      fonts (OFL) and brand logo
videos/      one folder per video
schema/      generated JSON Schema for editor autocomplete
tests/       unit tests
docs/        channel playbook: strategy, content rules, idea bank, original scripts,
             WORKFLOW.md (start-to-finish workflow, decision log, open items),
             AUTOMATION-DESIGN.md (the approved automation plan, phase by phase)
project.json channel defaults (language, voice, lexicon, pace, caption pages, budget)
data/        local state: ledger.json = paid API usage (git-ignored)
```

## Branding and logo

Brand tokens live in [src/brand/brand.ts](src/brand/brand.ts). The logo is
[public/brand/logo.svg](public/brand/logo.svg): a frosted-glass hexagon with a tick on a blue
gradient tile. Every video uses it in the header and the CTA scene.

`npm run brand` renders the YouTube channel artwork from the same logo into `out/brand/` (not committed):

| File | Size | Upload in YouTube Studio |
|------|------|--------------------------|
| `youtube-profile-picture.png` | 800 x 800 | Customisation > Branding > Picture |
| `youtube-banner.png` | 2560 x 1440 (text inside the 1546 x 423 safe area) | Customisation > Branding > Banner image |
| `youtube-watermark.png` | 150 x 150 | Customisation > Branding > Video watermark |

To change the logo, edit `logo.svg` (keep it text-free and inside the centre circle, since YouTube
crops avatars to a circle), then run `npm run brand` and re-render the videos.

## Contributing and AI agents

Read [AGENTS.md](AGENTS.md) first. It covers the language setting, the one-folder-per-video
rule, corporate-PC safety rules, the proxy setting and the git workflow.

## Licences

- Fonts: Poppins, Inter and JetBrains Mono are licensed under the SIL Open Font License 1.1
  (`public/fonts/OFL-*.txt`).
- Remotion is free for individuals and small companies; see the
  [Remotion licence](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md).
- Background music must be royalty-free and cleared for YouTube and Instagram. Record each track and
  sound effect (source, licence) in the video's `script.md` / `audio/sfx/SOURCES.txt`.
- ElevenLabs: the free plan is for non-commercial use only. Publishing a video with an ElevenLabs voice
  needs a paid plan; the channel is on **Starter** (bought 2026-12-18), which includes commercial use.
