# Video editing workspace setup

This folder is set up with five video tools. They were installed and tested on **2026-12-18** on
Windows 11 (Node.js 24.22.2, Python 3.12.10). Everything installs per user: no admin rights, no Docker.

| Tool | What it's for | Version | Installed as |
|------|---------------|---------|--------------|
| Remotion | Build the video and motion graphics in code (React) | 4.0.549 | npm dependency (already in `package.json`) |
| HyperFrames | HTML + GSAP motion graphics rendered to MP4 | 0.10.46 | npm dev dependency (`node_modules/.bin/hyperframes`) |
| FFmpeg / FFprobe | Cut, mix, convert and export video | 9.1 (gyan.dev full build) | `winget install --id Gyan.FFmpeg -e --scope user` (added to the user PATH) |
| Whisper | Transcribe footage with word-level timestamps | openai-whisper 20250625 (torch 2.16.0, CPU) | Python venv `.venv/` (`tools/requirements.txt`) |
| yt-dlp | Download reference videos from a link | 2026.12.12 + yt-dlp-ejs 0.9.0 | Python venv `.venv/` (`tools/requirements.txt`) |

Also downloaded on first use (outside this folder):

- HyperFrames' headless Chrome 158: `%USERPROFILE%\.cache\hyperframes\chrome\`
- Whisper model `base.en` (139 MB): `%USERPROFILE%\.cache\whisper\`. Other models download on first use.
- HyperFrames usage telemetry is **off** (`npx hyperframes telemetry disable`, saved in
  `%USERPROFILE%\.hyperframes\config.json`). The test script also sets `HYPERFRAMES_NO_TELEMETRY=1`.

Git-ignored: `.venv/`, `tools/test-output/`, `references/`. `.vscode/settings.json` also hides `.venv/` from
VS Code's explorer, search and file watcher. To free about 900 MB, delete `.venv` and rebuild it later with the
commands in "Python tools" below (only `npm run align` and the reference tools need it).

## Before you start (each new terminal)

```powershell
cd "C:\Trailhead Simplified"
$env:NODE_USE_ENV_PROXY = "1"   # corporate proxy: needed for any Node network call (HyperFrames' GSAP CDN, installs)
$env:PYTHONIOENCODING = "utf-8" # otherwise `whisper --help` / non-ASCII transcripts crash on this console's cp1252 encoding
```

FFmpeg is on the user PATH. Terminals opened **before** the install won't see it until you restart
them (or run `$env:Path = [Environment]::GetEnvironmentVariable('Path','User') + ';' + $env:Path`).

Call the Python tools by path (`.\.venv\Scripts\whisper.exe`, `.\.venv\Scripts\yt-dlp.exe`). You
don't need to activate the venv.

## Test all five tools

```powershell
powershell -ExecutionPolicy Bypass -File tools\test-tools.ps1          # about 4 minutes
powershell -ExecutionPolicy Bypass -File tools\test-tools.ps1 -Skip yt-dlp
```

| Step | What it does | Output (`tools/test-output/`) |
|------|--------------|-------------------------------|
| remotion | Renders the first 3 s of the first video in `videos/` | `remotion-3s.mp4` |
| hyperframes | Scaffolds a portrait project, renders a 3 s GSAP animation | `hyperframes-3s.mp4`, `hyperframes-test/` |
| ffmpeg | Makes test speech with Windows TTS, cuts it to exactly 5 s, joins both clips and mixes the speech with a tone | `speech-5s.wav`, `ffmpeg-mix.mp4` |
| whisper | Transcribes the 5 s speech with word-level timestamps | `speech-5s.json` / `.srt` / `.vtt` / `.txt` / `.tsv` |
| yt-dlp | Downloads "Me at the zoo" (19 s, public) at 360p | `yt-dlp-test.mp4` |

Each step writes a `<step>.log`. The script ends with a PASS/FAIL table and exits with code 1 if
any step fails.

Result on 2026-12-18: all five **PASS**. Whisper returned `Salesforce Flow and Apex both automate
business logic. Start.` (9 words, `Salesforce` at 0.00-0.72 s).

## How to run each tool

### 1. Remotion (videos in code)

This repository's engine is built on Remotion; see [README.md](README.md) for the full workflow.

```powershell
npm run dev                                  # Remotion Studio (live preview)
npm run render -- 001                        # full render of a video folder
npx remotion render src/index.ts 001-flow-vs-apex out.mp4 --frames=0-89   # quick 3 s test clip
```

### 2. HyperFrames (HTML motion graphics)

A HyperFrames project is a folder with an `index.html`. Elements with `class="clip"` and `data-start` /
`data-duration` are timed clips, animated by a paused GSAP timeline registered in
`window.__timelines`. Keep video-specific projects inside the video's folder, e.g.
`videos/<NNN-slug>/hyperframes/<name>/`.

```powershell
cd videos\001-flow-vs-apex
npx hyperframes init hyperframes\intro --example blank --resolution portrait --non-interactive --skip-skills
cd hyperframes\intro
npx hyperframes preview                      # browser studio with live reload
npx hyperframes check                        # lint + runtime + layout checks
npx hyperframes render -o ..\..\out\intro.mp4 --quality draft   # use --quality delivery for finals
npx hyperframes render --format webm -o ..\..\out\intro.webm    # transparent overlay for Remotion/FFmpeg
npx hyperframes doctor                       # check FFmpeg/Chrome
```

- `--skip-skills` stops `init` from installing AI-agent skills into your user profile.
- The starter template loads GSAP from a CDN, so rendering needs the network and `NODE_USE_ENV_PROXY=1`.
- `npx hyperframes docs` opens the docs in the terminal. Skip `cloud`, `auth`, `share` and `publish`:
  they use HeyGen's online services.

### 3. FFmpeg (cut, mix, export)

```powershell
# Cut 00:12-00:20 without re-encoding (fast; cuts land on keyframes)
ffmpeg -ss 00:00:12 -to 00:00:20 -i input.mp4 -c copy cut.mp4
# Frame-accurate cut (re-encodes)
ffmpeg -i input.mp4 -ss 12 -to 20 -c:v libx264 -crf 18 -c:a aac cut.mp4
# Join clips with the same codec/size (list.txt lines: file 'a.mp4')
ffmpeg -f concat -safe 0 -i list.txt -c copy joined.mp4
# Mix music under a voiceover (music at 15%, length = video)
ffmpeg -i video.mp4 -i music.mp3 -filter_complex "[1:a]volume=0.15[m];[0:a][m]amix=inputs=2:duration=first:normalize=0[a]" -map 0:v -map "[a]" -c:v copy -c:a aac mixed.mp4
# Landscape footage -> 1080x1920 vertical (crop the centre)
ffmpeg -i wide.mp4 -vf "scale=-2:1920,crop=1080:1920" -c:v libx264 -crf 18 -c:a aac vertical.mp4
# Extract 16 kHz mono audio for Whisper
ffmpeg -i footage.mp4 -vn -ar 16000 -ac 1 footage.wav
# Inspect a file
ffprobe -v error -show_entries format=duration:stream=codec_name,width,height,r_frame_rate -of compact file.mp4
```

### 4. Whisper (word-level transcription for captions)

```powershell
.\.venv\Scripts\whisper.exe footage.mp4 --model small.en --language en --word_timestamps True --output_format json --output_dir transcripts --fp16 False
# Caption-ready SRT, at most 4 words per line
.\.venv\Scripts\whisper.exe footage.mp4 --model small.en --language en --word_timestamps True --max_words_per_line 4 --output_format srt --output_dir transcripts --fp16 False
```

- In the JSON output, `segments[].words[]` holds `{ word, start, end, probability }` in seconds.
  That's the word timing for captions.
- Models: `tiny.en` / `base.en` are fast drafts, `small.en` is a good default, `medium.en` is the most
  accurate English model but slow. This PC has no CUDA GPU, so Whisper runs on the CPU
  (`--fp16 False` avoids a warning). The first use of a model downloads it once.
- Whisper reads video files directly (it calls FFmpeg).

### 5. yt-dlp (reference downloads)

```powershell
.\.venv\Scripts\yt-dlp.exe "https://www.youtube.com/watch?v=VIDEO_ID"
.\.venv\Scripts\yt-dlp.exe -F "URL"                     # list available formats
.\.venv\Scripts\yt-dlp.exe --download-sections "*0:10-0:40" "URL"   # only 0:10-0:40
```

Run it from this folder so it picks up [yt-dlp.conf](yt-dlp.conf):

- It uses Node.js as the JavaScript runtime that YouTube now requires (`--js-runtimes node`).
- It prefers H.264/AAC MP4 up to 1080p, so the files edit cleanly.
- It saves to `references/<title> [<id>].mp4` (git-ignored).

Use downloads only as private reference; don't re-publish other creators' footage.

When YouTube changes and downloads break, update with
`.\.venv\Scripts\python.exe -m pip install -U "yt-dlp[default]"`.

## Voices, music and sound effects

Researched and set up on 2026-12-18 for `003-intro-to-agentforce`. Since the automation design was
approved (same day), the ElevenLabs channel voice on the **Starter plan** is the published voice; your
own recordings still work and are never overwritten.

### Voice: ElevenLabs (chosen, Starter plan)

1. Sign in at [elevenlabs.io](https://elevenlabs.io) with a **personal** account, then go to
   Developers → API Keys → Create. Permissions: Text to Speech, Voices (read), User (read, for the
   quota check) and Models (read).
2. Put the key in `.env` in the repo root (git-ignored; never paste it in chats or code):
   `ELEVENLABS_API_KEY=...` (see [.env.example](.env.example)).
3. `npm run voice -- --voices` lists the voices you can use; `npm run voice -- --bakeoff` renders a
   Hinglish sample in four candidate voices to `out/voice-bakeoff/`. `npm run voice -- <video>`
   generates MP3s with word timings. The npm script loads `.env` and uses the corporate proxy by itself
   (`node --use-env-proxy --env-file-if-exists=.env`).

What the free plan allowed (tested 2026-12-18, before the Starter upgrade):
- 10,000 credits/month (about 10 minutes of speech), MP3 output, and the **default voices**
  (Liam, Brian, Eric, Chris, Daniel, George, Sarah, Alice and others).
- **Library voices** (e.g. the Indian-English *Ishaan* and *Ani*) return "Free users cannot use library
  voices via the API": they need the Starter plan ($6/month).
- **Non-commercial only:** publishing a video with an ElevenLabs voice needs a paid plan.

Male narrators compared on the hook line (pitch variation in semitones, higher = less robotic; Zira = 2.57):

| Voice | Model | Pitch SD | 90% pitch range | Notes |
|-------|-------|---------:|----------------:|-------|
| **Liam** (Energetic, Social Media Creator) | **eleven_v4** | **4.40** | 14.8 | Chosen for 003 |
| Liam | eleven_v3 | 4.31 | 13.2 | |
| Brian (Deep, Resonant) | eleven_v4 | 4.23 | 14.6 | Good calmer alternative |
| Chris (Charming, Down-to-Earth) | eleven_v3 | 4.22 | 15.6 | |
| Brian | eleven_v3 | 3.95 | 10.3 | |
| Eric (Smooth, Trustworthy) | eleven_v3 | 3.16 | 10.9 | |
| Microsoft Zira (old draft) | Windows | 2.57 | 8.8 | |

The samples are in `references\voice-samples\` (git-ignored), so you can listen and swap the `voiceId`.
All of them were transcribed correctly by Whisper, and none read an audio tag out loud.

Other options researched (not set up):

| Option | Why not (yet) |
|--------|---------------|
| Kokoro-82M (offline, Apache-2.0, 54 voices) | Needs `kokoro-onnx`, which bundles an unsigned espeak-ng DLL; not approved |
| Google Gemini TTS / Azure Speech neural voices | Good free tiers, but another cloud account; ElevenLabs was chosen |
| Instant clone of your own voice (ElevenLabs) | Needs the Starter plan; recording yourself is the brand rule anyway |
| Windows "natural" Narrator voices | Not reachable from System.Speech without third-party adapters |

### Music: FreePD (CC0)

FreePD.com closed in 2026. Its CC0 catalogue survives on archive.org; use
[abook-music-freepd-cc0](https://archive.org/details/abook-music-freepd-cc0), which documents each
file's origin. Don't use the larger `freepd` item: it also contains unrelated, non-CC0 uploads.
Eight candidates are in `references\audio-library\music-freepd-cc0\`, with `ATTRIBUTION.txt`:

| Track | FreePD category | Tempo | Notes |
|-------|-----------------|------:|-------|
| **Inspiration** | upbeat | 120 BPM | Used in 003 |
| Be Chillin | upbeat | 133 BPM | Brighter alternative |
| Meditating Beat | electronic | 92 BPM | Calmer, techy |
| Celebration / Energizing / Connecting Rainbows | misc / world | 80-90 BPM | Slower |

Other sources:
- **Pixabay Music:** free commercial use with no credit, but some tracks are registered for YouTube
  Content ID, so a legal upload can still be claimed. Download in a browser; it blocks scripts.
- **YouTube Audio Library:** fine on YouTube. For Instagram, check each track's licence.
- **Instagram's in-app music:** the safest choice for Reels, added when posting.
- **ElevenLabs Music:** generates unique tracks, but needs a paid plan for commercial use.

To use a track in a video, loudness-normalise a copy into the video's `audio/` folder and reference
it from `music`:

```powershell
ffmpeg -i "references\audio-library\music-freepd-cc0\Be Chillin.mp3" -t 90 -af "loudnorm=I=-14:TP=-1.5,afade=t=out:st=86:d=4" videos\<video>\audio\music.mp3
```

### Sound effects: Kenney (CC0) + synthesised

`references\audio-library\kenney_*` holds four CC0 packs (about 345 sounds) from
[kenney.nl](https://kenney.nl/assets/category:Audio): Interface Sounds, UI Audio, Impact Sounds and
Digital Audio. Commercial use is allowed and credit is optional. Mixkit's free SFX licence also allows
monetised video; Freesound is fine only for sounds marked CC0.

Kenney has no real whoosh, so `whoosh.wav` is synthesised (no licence involved):

```powershell
ffmpeg -f lavfi -i "anoisesrc=color=pink:duration=0.55:seed=7:amplitude=0.9" -af "bandpass=f=1400:width_type=o:w=2.5,afade=t=in:d=0.25:curve=exp,afade=t=out:st=0.25:d=0.3:curve=exp,volume=6dB,alimiter=limit=0.7" -ar 48000 -ac 1 whoosh.wav
```

Copy the sounds a video uses into its `audio/sfx/` folder and list them in `audio/sfx/SOURCES.txt`.
003's kit is pop, click, tick, reply and whoosh.

## Reinstalling from scratch

```powershell
npm install                                                    # Remotion + HyperFrames
winget install --id Gyan.FFmpeg -e --scope user                # then open a new terminal
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r tools\requirements.txt
$env:NODE_USE_ENV_PROXY = "1"; npx hyperframes browser ensure; npx hyperframes telemetry disable
powershell -ExecutionPolicy Bypass -File tools\test-tools.ps1
```

## Choices made for this corporate PC

- **No unsigned downloads beyond FFmpeg.** FFmpeg comes from winget's verified package (the installer
  hash is checked). Whisper and yt-dlp are installed from PyPI into the venv rather than as the
  standalone `whisper.cpp` / `yt-dlp.exe` binaries.
- **HyperFrames' optional extras are not installed:** whisper.cpp, Kokoro TTS, MusicGen and Docker.
  `npx hyperframes doctor` lists them as optional warnings, which is expected. Use the Whisper venv
  above for transcription.
- **Accounts:** ElevenLabs (Starter, personal account; key in `.env`, approved 2026-12-18). Approved for
  later phases: YouTube Data/Analytics API, Pexels, Anthropic (AGENTS.md rule 3). Nothing signs in to
  HeyGen or any other service.
