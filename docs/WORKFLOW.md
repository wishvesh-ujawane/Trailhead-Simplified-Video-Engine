# Production workflow and decision log

How a Trailhead Simplified video gets made with this workspace, start to finish, and what was decided
along the way and why. Details live in the linked docs; this page ties them together.

| Doc | What it covers |
|-----|----------------|
| [README.md](../README.md) | The engine: `video.json`, scene types, voice/music/SFX fields, commands |
| [AGENTS.md](../AGENTS.md) | Non-negotiable rules (language setting, one folder per video, approved APIs, corporate-PC safety) |
| [SETUP.md](../SETUP.md) | The five tools (Remotion, HyperFrames, FFmpeg, Whisper, yt-dlp), ElevenLabs, music and SFX sources |
| [STYLE.md](../STYLE.md) | Edit style learned from three reference Shorts, translated to the brand |
| [CONTENT-RULES.md](CONTENT-RULES.md) | Script skeleton, signature lines, screen-share rules |
| `videos/<NNN-slug>/script.md` | Per video: goal, script, facts checked with sources, audio credits, review checklist |

---

## 1. Make a video, start to finish

```powershell
cd "C:\Trailhead Simplified"
$env:NODE_USE_ENV_PROXY = "1"      # corporate proxy for Node network calls
$env:PYTHONIOENCODING = "utf-8"    # Whisper/yt-dlp output on this console
```

1. **Pick the idea** from [IDEA-BANK.md](IDEA-BANK.md) and create the folder:
   `npm run new -- "Intro to Agentforce"` → `videos/003-intro-to-agentforce/`.
2. **Check the facts first.** Search official Salesforce docs (Help, release notes, Developers blog),
   then record every claim with its source in `script.md`. Salesforce renames features often; for
   example, topics became **subagents** in April 2026.
3. **Write `video.json`** (VS Code autocompletes it from the schema):
   - Follow the STYLE.md opening: the hook is spoken at 0 s, the first proof appears by 1.5 s and the
     payoff lands by 3 s.
   - Use about 100-120 words of voiceover for 45-55 s.
   - Pick scene types that show rather than tell: `breakdown` for "X has N parts", `chat` for agent or
     user conversations, `code` for Apex, `compare` for this-vs-that, `bridge` for "usual advice fails +
     roadmap", `counter` for limits, `flow` for Flow-vs-code, `reveal` for before/after answers.
   - Add `cue` words so animations land on the spoken word.
4. **Make the voice:** `npm run voice -- 003` (check the cost first with `--dry-run`).
   - The ElevenLabs channel voice comes from `project.json`; each clip gets word timings
     (`audio/<scene-id>.align.json`) and is shaped to 130-150 wpm with a pause after every sentence.
     Captions, scene cues and SFX then land on the real spoken word.
   - Use audio tags (`[excited]`, `[curious]`) sparingly, 1-2 per scene. Tags are never captioned.
   - Your own recordings (`audio/<scene-id>.wav|mp3|m4a`) still win and are never overwritten; run
     `npm run align -- 003` (local Whisper, free) to give them exact caption timings too.
5. **Add music and SFX:**
   - Copy a normalised CC0 track into `audio/` and set `music.volume` about 0.035.
   - Copy the sounds you need into `audio/sfx/`, list them in `audio/sfx/SOURCES.txt`, and add `sfx`
     cues on scenes. Keep it to about one effect every 3-5 s.
6. **Preview and validate:** `npm run dev` (Studio), then `npm run validate -- 003`.
7. **Render:** `npm run render -- 003`. This creates the MP4, `cover.png`, the `.srt` and `post.txt`,
   with audio mastered to -14 LUFS automatically.
8. **Review the render** (STYLE.md checklist). Contact sheet, loudness and pace:

   ```powershell
   ffmpeg -i videos\003-intro-to-agentforce\out\003-intro-to-agentforce.mp4 -vf "fps=1/2,scale=200:-2,tile=9x3" -frames:v 1 sheet.png
   ffmpeg -hide_banner -i <mp4> -af ebur128=peak=true -f null -          # expect I about -14 LUFS, Peak <= -1
   npx hyperframes measure cuts <mp4>; npx hyperframes measure look <mp4>
   ```

9. **Definition of done** (AGENTS.md section 5): run `npm run lint`, `npm test` and `npm run validate`,
   render and watch once on a phone, then tick every box in `script.md`.
10. **Commit** by explicit path (`video.json`, `script.md`, `audio/sfx/*`, music, and the voice files with
    `audio/.tts.json` and `*.align.json`). Write the message to a file and use `git commit -F`.

---

## 2. What exists now

| Area | State |
|------|-------|
| Tools | Remotion 4.0.549, HyperFrames 0.10.46 (telemetry off), FFmpeg 9.1, Whisper + yt-dlp in `.venv` (`tools\test-tools.ps1` passes all five) |
| Style | STYLE.md, from 3 references measured with HyperFrames, Whisper and FFmpeg (`references/analysis/`) |
| Scene types | hook (`rise`/`slam`, badge-wall `myth`), title, bullets, compare, code, question, image, cta (+ YouTube/Instagram `channels`), breakdown, chat, **bridge**, **counter**, **flow**, **reveal**; any scene can show a `step` chip ("1 / 3") |
| Voice | **ElevenLabs** (`eleven_v4`, Starter plan) with word timings and pace shaping, channel defaults in `project.json`; Windows TTS (offline) still available; `npm run align` adds Whisper word timings to recordings |
| Captions | Karaoke pages of 2-4 words with the mint active-word box, timed from real word timings when present |
| Language | `project.json` default `hi-Latn` (Hinglish, Roman script); 001-004 pinned to `en` |
| Audio | Per-scene `sfx` cues timed to spoken words, a looped music bed, automatic -14 LUFS / -1.5 dBTP mastering |
| Videos | 001 Flow vs Apex, 002 Trigger.new vs Trigger.old (Windows TTS drafts); **003 Intro to Agentforce** (ElevenLabs Liam draft, music, SFX; 48.8 s); **004 Channel intro** "Badges won't get you hired" (first upload; ElevenLabs **Ishaan** draft, Indian-English accent; pauses trimmed; 54.9 s) |
| Local libraries (git-ignored) | `references/` holds the reference Shorts, analysis, voice samples, Kenney CC0 packs and FreePD CC0 tracks |

---

## 3. Decision log

| Date | Decision | Why |
|------|----------|-----|
| 2026-12-18 | Five-tool toolkit installed per user, no admin, no Docker | Corporate PC. FFmpeg comes from winget (hash-verified); Whisper and yt-dlp are PyPI packages, not standalone `.exe` files |
| 2026-12-18 | HyperFrames telemetry disabled; no HeyGen cloud/auth/share commands | Zero corporate footprint |
| 2026-12-18 | STYLE.md written from 3 reference Shorts: inspired, not copied | Keep your face, voice and brand. Take principles (pace, hard cuts, short captions, first 3 s), never palettes, scripts or layouts |
| 2026-12-18 | 003 is **faceless** | Your request. STYLE.md's face-on-screen rules don't apply to faceless videos |
| 2026-12-18 | New scene types `breakdown` and `chat`, revealed on spoken cue words | The old scenes looked sparse; motion synced to the voice reads better on a phone |
| 2026-12-18 | Claims are limited to what Salesforce docs state (e.g. no "data masking" claim: it is disabled for agents) | Technical accuracy rule |
| 2026-12-18 | **ElevenLabs approved** for draft voices; key in git-ignored `.env` | Windows TTS sounded robotic. You chose ElevenLabs over Google Gemini |
| 2026-12-18 | Kokoro offline TTS **not** installed | It bundles a likely-unsigned espeak-ng DLL (needs approval); you chose cloud instead |
| 2026-12-18 | Published videos use **your own recorded voice**; AI voice is a draft | Brand rule, and the ElevenLabs free plan is non-commercial. **Superseded below (ElevenLabs library voice is the published voice)** |
| 2026-12-18 | Draft voice: **Liam** on `eleven_v4` | The most expressive of 6 male voices measured (pitch SD 4.40 semitones vs Zira 2.57) |
| 2026-12-18 | Music: FreePD CC0 via archive.org; SFX: Kenney CC0 + a synthesised whoosh | Free for commercial use with no attribution. Pixabay works but has a Content ID claim risk |
| 2026-12-18 | Every render is loudness-mastered (-14 LUFS, -1.5 dBTP) | ElevenLabs drafts came out at about -21 LUFS; platforms expect about -14 |
| 2026-12-18 | Node floor raised to 22.21 / 24.5 | `npm run voice` uses `--use-env-proxy` and `--env-file-if-exists` |
| 2026-12-18 | Logo: the existing hexagon + tick, redrawn as a frosted-glass hexagon on a blue gradient tile (`public/brand/logo.svg`); `npm run brand` exports the YouTube avatar, banner and watermark | You chose it over mountain, S-trail, 4-colour and cloud "TS" concepts (4 colours read as Google). Colour orbs behind the glass were removed at your request |
| 2026-12-18 | The channel is **faceless for now**; the first upload is 004 "Badges won't get you hired" (interview angle), ending on YouTube Subscribe + Instagram Follow (`@trailheadsimplified`) | Your choice. Script: [scripts/channel-intro.md](scripts/channel-intro.md) |
| 2026-12-18 | Video template **Hook → Bridge → Point 1 → Point 2 (re-hook) → Payoff → CTA** is built in: new scene types `bridge`, `counter`, `flow`, `reveal`, hook `slam`/`myth`, CTA `channels`, header `step` chip, `danger` brand token | Your script format; the motion prompts TS-03/04/07/11/13/14 from MOTION-PROMPTS.md, all drawn in code (no org screenshots) |
| 2026-12-18 | 004 voice: **Ishaan** (Indian-English accent) on an English script; Point 2 rewritten as an "interview trap" (`flow` scene gains `question`, typing `versus` panel and `buildCue`) | Your choice: English text keeps the English-only rule; the old Point 2 felt flat. Library voices need ElevenLabs Starter for API use |
| 2026-12-18 | Automation design approved ([AUTOMATION-DESIGN.md](AUTOMATION-DESIGN.md)): realism-first pipeline in 7 phases, each reviewed before the next | Your brief: one command from topic to a reviewed, publish-ready video, with a learning loop |
| 2026-12-18 | Channel language **Hinglish in Roman script** (`hi-Latn`), set in `project.json`; 001-004 pinned to `en`; Devanagari rejected | PLAN.md's audience; Roman script is what viewers type and search |
| 2026-12-18 | **ElevenLabs Starter** bought; the ElevenLabs library voice is the **published** voice | Your choice (realism, consistent delivery); your own recordings still work and are never overwritten |
| 2026-12-18 | Pace **130-150 wpm** with a pause after every sentence; captions **2-4 words** | Your brief and CONTENT-RULES; replaces STYLE.md's 165-185 wpm / 1-3 words |
| 2026-12-18 | Approved APIs: ElevenLabs, YouTube Data/Analytics, Pexels, Anthropic; all paid APIs capped at **USD 10/month** (`project.json` budget, `npm run spend`) | Your approval; the cap protects against runaway costs |
| 2026-12-18 | YouTube "altered or synthetic content" ticked by default when an AI voice is used; uploads private until you approve | Conservative default; human approval gate |
| 2026-12-18 | Metrics will be committed once the repo is **private** | The repo is public today |
| 2026-12-18 | Channel voice **Viraj** (`FmBhnvP58BK0vz65OOj7`, "Energetic, Clear Narrator") on `eleven_v4`, no `language_code` (auto) | Your pick from an 8-sample Hinglish bake-off (Ishaan, Ani, Raju, Viraj × "hi"/auto) |
| 2026-12-18 | `.venv` kept (Whisper is used by `npm run align`); hidden from VS Code's explorer, search and watcher via `.vscode/settings.json` | It was already git-ignored; the noise came from VS Code indexing its ~27,800 files |
| 2026-12-19 | Generated voice files are **committed** with `.tts.json` and `.align.json` | Your call: ElevenLabs is the published voice; regenerating costs credits and changes the take |
| 2026-12-19 | First Hinglish video **005 "Future vs Queueable"** built as the Phase 1 test (facts from the Apex Developer Guide) | Your go-ahead; tests word timings, pauses, karaoke captions and loudness end to end |
| 2026-12-19 | **Phase 1 accepted.** Pace of about 150-155 wpm (Viraj, -10% max slow-down) is fine; 005's last two "Queueable"s use the scene lexicon "Q-able" | You reviewed 005 ("the video is fine") |
| 2026-12-18 | Word timings: ElevenLabs `/with-timestamps` (character timings → words), pauses and tempo shaped with one edit list applied to audio **and** timings; local Whisper for recordings | Exact captions and cues without paid speech recognition; v4 has no SSML breaks |

---

## 4. HeyGen avatar clip review (2026-12-18)

Source: a public HeyGen share link, downloaded to `references/heygen-avatar-flow-vs-apex [45c79870].mp4`
(git-ignored). It is a 14.6 s, 720x1280, 25 fps talking head about Flow vs Apex.

| Check | Result |
|-------|--------|
| Accuracy / hook / pace / loudness / lighting | Good (177 wpm, -13.9 LUFS) |
| **Watermark** | **"HeyGen" tiled across the whole frame (free plan): not publishable** |
| Captions, graphics, brand | None. The CTA says "Follow me" instead of "Follow Trailhead Simplified" |
| First word / visual change | 0.88 s; nothing new on screen for 14 s |
| Length | 14.6 s, below the 30-60 s target |

**Next step:** use a watermark-free export or your own recording as the face layer for 001, in the
split or face-in-a-circle layouts from STYLE.md. This needs a new video scene type in the engine (see
section 6).

---

## 5. Lessons from this PC and network

| Problem | Fix |
|---------|-----|
| Node `fetch` fails with `ECONNRESET` | Set `$env:NODE_USE_ENV_PROXY = "1"`. `npm run voice` does this itself (`--use-env-proxy`) |
| yt-dlp batch downloads hit proxy resets, then "Sign in to confirm you're not a bot" | Download one URL at a time with `--retries 10 --extractor-retries 5 --sleep-requests 2`. No cookies needed |
| `whisper --help` crashes with `UnicodeEncodeError` | Set `$env:PYTHONIOENCODING = "utf-8"` |
| PowerShell `Set-Content -Encoding utf8` breaks `video.json` (BOM) | Write with `[IO.File]::WriteAllText(path, text, (New-Object Text.UTF8Encoding $false))` or edit in VS Code |
| `git commit -m` with double quotes breaks | Write the message to a file and use `git commit -F <file>` |
| FFmpeg not found in an old terminal | Open a new terminal (winget changed the user PATH) |
| HeyGen share-page MP4 link returns 403 | Open the embed page in a browser and use the player's own video URL |
| FreePD.com times out; Pixabay returns 403 to scripts | FreePD closed; use the archive.org CC0 mirror. Download Pixabay in a browser |
| ElevenLabs 402 "Free users cannot use library voices via the API" | Use default voices, or the Starter plan for library voices (e.g. the Indian-English Ishaan / Ani) |
| ElevenLabs 401 `missing_permissions` (`user_read`, `models_read`) | The API key is scoped. `npm run voice` then skips the quota check with a warning; give the key "User: read" and "Models: read" when you rotate it |
| Remotion's bundled FFmpeg has no `silenceremove`/`ebur128` filter and no raw (`f32le`) muxer, but has `atempo` and `libmp3lame` | `engine/pauses.ts` decodes to 16-bit WAV, edits pauses in JS, applies `atempo` and re-encodes (offline, no system FFmpeg needed) |
| Whisper needs `ffmpeg` on PATH, which agent shells don't see | `npm run align` adds the user PATH (winget FFmpeg) for the Whisper process; transcribing about 50 s takes about 5 minutes on this CPU |
| ElevenLabs puts a pause's time inside the punctuation mark or the space after a word (e.g. `hai,` 3840-4160 ms), so words looked 300-500 ms long and pauses doubled to ~900 ms | Words are timed by their letters only, and word edges are snapped to the real silences in the audio before pauses are shaped (pipeline version 3) |
| Whisper word starts run 150-250 ms early (each word starts where the previous one ended) | Don't use Whisper as the sync reference; `npm run align` snaps its edges to real silences |
| A crash during `npm run voice` once left a half-made clip that looked like a human recording | Clips are generated under `.<id>.generating.mp3` and renamed only after shaping succeeds |
| Remotion volume > 1 would clip | Don't boost voice gain in the composition; the render's mastering step sets the final loudness |

---

## 6. Open items

- [x] ElevenLabs API key: **not rotated** (your decision, 2026-12-18). It lacks "User: read", so `npm run voice`
      skips the quota check with a warning; check the remaining characters on elevenlabs.io instead.
- [x] Channel voice picked: **Viraj (auto)** from `out/voice-bakeoff/`, set in `project.json`.
- [x] Create the Hinglish sample video: **005 "Future vs Queueable"** (47.9 s, Viraj). Watch it on a phone.
- [x] **Pace:** Viraj's Hinglish lands at 150-164 wpm after the maximum -10% slow-down (target 130-150). You
      accepted 005 as it is (2026-12-19), so the current settings stay; the voice step keeps printing a warning above 150.
- [ ] Listen to the music and voice alternatives (`references/audio-library/music-freepd-cc0/`,
      `references/voice-samples/`) and swap if preferred.
- [ ] Decide whether the signature intro line moves **after** the first 3 seconds (STYLE.md) or stays
      first (CONTENT-RULES.md, PLAN.md).
- [ ] Engine upgrades suggested by STYLE.md: a face/video-footage scene, hard cuts instead of
      crossfades. (The `danger` token and the mint active-word-box captions now exist.)
- [ ] 003/004: their ElevenLabs drafts are now the published voice (Starter plan). Optionally regenerate them with
      word timings (`npm run voice -- 004 --force`, about 800 characters each) or time them for free with `npm run align`
      (done for 004).
- [ ] Re-render 001 and 002 with `--force` so they get the loudness mastering.
- [ ] Upload `out/brand/` (profile picture, banner, watermark) in YouTube Studio > Customisation > Branding.
- [x] Commit the work so far (4f401df, 15a065b, 4297d02 on 2026-12-18; ad849b6, 2e84b12, 8b6b118 later the same day;
      Phase 1 7419b4b; voice files of 001-004 committed 2026-12-19).
- [x] Push to `origin` (2026-12-18, up to 8b6b118).
