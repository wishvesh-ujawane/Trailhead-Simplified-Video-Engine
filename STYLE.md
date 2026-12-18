# Trailhead Simplified edit style

How Trailhead Simplified videos are paced, captioned, coloured, animated, scored and opened. This guide
is based on three reference Shorts, measured frame by frame, then **translated into our brand**.
Use it as a style guide, not a template: copy the principles, never their look.

**Fixed for every video:** the Trailhead Simplified brand (the colours and fonts in
[src/brand/brand.ts](src/brand/brand.ts)), the safe zones, the channel language (Hinglish in Roman script by
default, see `project.json`), and the rules in [AGENTS.md](AGENTS.md) and [docs/CONTENT-RULES.md](docs/CONTENT-RULES.md).
The channel is faceless for now, and the published voice is the ElevenLabs channel voice (decision log in
[docs/WORKFLOW.md](docs/WORKFLOW.md)); the face rules below apply once you appear on camera.

## References

| ID | Video | Creator | Length | What it does well |
|----|-------|---------|--------|-------------------|
| **R1** | [Hostinger Black Friday Sale 2026](https://www.youtube.com/shorts/DVbYN0S20AY) | Saddam Kassim | 54 s, 60 fps | Talking head + one consistent graphics "world"; UI cards that pop in; face kept as a circle PIP |
| **R2** | [6 Claude skills to animate anything](https://www.youtube.com/shorts/IcZxl3v-nLo) | Nilo Minihan | 44 s, 30 fps | List format with a progress tracker; demo → result loop; active-word captions |
| **R3** | [Claude Motion turns any file into an animated explainer](https://www.youtube.com/shorts/3dMzPcze39Y) | David Iya | 26 s, 60 fps | Split screen (graphic over face); very dense opening; label captions on the seam |

The local copies live in `references/` and the analysis output in `references/analysis/` (both
git-ignored). See [How this was measured](#how-this-was-measured) to repeat the analysis on new references.

## Measured side by side

| Metric | R1 | R2 | R3 | **Ours today** (001) |
|--------|----|----|----|----------------------|
| Hard cuts | 11 | 16 | 16 | **0** (scenes crossfade) |
| Average / median shot | 4.5 s / 4.4 s | 2.6 s / 2.2 s | 1.6 s / 0.9 s | 51 s (one continuous shot) |
| Moments with something new on screen | 6.8 per 10 s | 8.2 per 10 s | 8.7 per 10 s | 6.6 per 10 s |
| Typical gap between new things (median) | 1.3 s | 1.3 s | 1.2 s | - |
| Static holds (≥ 0.5 s with no change) | 14 | 24 | 12 | **36** |
| Speaking rate | ≈ 200 wpm | ≈ 190 wpm | ≈ 256 wpm | TTS draft |
| First spoken word | 0.00 s | 0.00 s | 0.00 s | 0.30 s (`VOICE_DELAY_SECONDS`), plus a gap at every scene change |
| First visual change | 1.58 s (cut) | 0.40 s (cut) | 0.1 s (logo grows), first cut 1.45 s | - |
| Brightness / contrast / saturation | 124 / 63 / 0.34 | 122 / 48 / 0.18 | 140 / 42 / 0.11 | **27 / 31 / 0.67** |
| Music bed | none or very light | soft, continuous | strong, about 131 BPM | - |

Brightness is mean luma from 0 to 255. Shots were measured with `hyperframes measure cuts`, changes with
`measure events` and the look with `measure look`. Speech was transcribed with Whisper `small.en`.

**What the numbers say:** our rate of on-screen change is already close to the references. What we
lack is **cuts**: they cut on sentence beats, while we crossfade. We also have far more static
holds, and our picture is much darker and flatter.

---

## 1. Pacing

**What the references do**

- **Speech never stops.** Every video starts talking at 0.00 s and stops in the last half second.
  Pauses are cut out:
  - R2's longest pause is 0.54 s.
  - R3 has no pause longer than 0.3 s.
- **Something new appears about every 1.2-1.3 s**, even when the shot itself is long. R1 holds one
  graphics shot for 14 s, but cards, ticks and labels keep popping in inside it.
- **Two speeds:**
  - **Hook:** rapid. R3 cuts 6 times in the first 3 s, with shots of 0.15-0.5 s.
  - **Body:** steadier shots of 2-5 s that stay busy inside.
- **Holds are short and earned:** a hold lasts 0.5-1.8 s, on a payoff such as a finished chart,
  a price or the CTA. The longest is 3 s, on R1's offer.

**Our rules**

| Rule | Target |
|------|--------|
| First word | at 0.00 s: no intro music, logo sting or "hi guys" |
| New visual element | every **1-1.5 s**: a cut, card, highlight, counter tick or zoom |
| Static frame | never more than **2 s**, except a payoff hold of up to 2.5 s |
| Median shot | **1.5-2.5 s** overall; 0.3-0.8 s cuts allowed in the hook; one 4-8 s shot is fine if something animates inside it |
| Pauses | **130-150 wpm with a pause after every sentence** (CONTENT-RULES; owner decision 2026-12-18). `npm run voice` shapes ElevenLabs clips from their word timings (`pace` in `project.json`): about 0.45 s after `. ? !`, at least 0.2 s after `, ; :`, every other pause trimmed to 0.7 s at most, and up to ±10% tempo to reach the band. The engine's 0.3 s voice delay and scene tail (`src/lib/timing.ts`) add a gap at every scene change, so keep those short too. (The earlier "trim to 0.15 s, 165-185 wpm" rule is retired; 004 still uses it via `voice.maxPauseSeconds`) |
| Speed-up | never time-stretch your voice beyond **1.1x**; clarity for learners comes first (R3's 256 wpm is too fast for us) |
| Length | 30-60 s (what `npm run validate` checks today) |

---

## 2. Captions

**What the references do**

| | R1 | R2 | R3 |
|---|----|----|----|
| Running captions | **None**; key words are shown as graphics instead | Yes | Yes |
| Words per page | - | 1-3 | 2-3 |
| Style | Big tracked-out keyword titles ("BRANDS", about 98 px cap height, white with a soft shadow) and glowing pill chips | Bold geometric sans, about 52-56 px; the **active word sits in an inverted rounded box** that jumps word to word | Geometric sans (Poppins-like) SemiBold, about 54 px, black on a cream label with a black outline; no per-word highlight |
| Position | Keywords at the top, chips in the centre | Lower third, centred at y ≈ 1566 (82%) | On the seam between the split halves; lower third when the graphic is full-screen |
| How it changes | Letters track in | A whole page appears at once and the highlight follows the voice; pages swap instantly | Pages swap instantly, with a pop on the first page |

Shared traits: short pages, one high-contrast box, no fades longer than about 2 frames, and the
same style for the whole video.

**Our version (brand captions)**

- **Font:** Poppins Bold (`FONTS.heading`), **56 px** (house minimum 44 px), white (`COLORS.white`).
- **Pages:** **2-4 words** and at most about 22 characters per page (`captionPages` in `project.json`;
  owner decision 2026-12-18). A page also ends at a sentence end, at a clause end or a pause of 250 ms
  or more. Never split code tokens such as `Trigger.new`, `@AuraEnabled` or `List<Account>`.
- **Active word:** **night text (`COLORS.night`) on a mint (`COLORS.mint`) rounded box**, radius about
  10 px, padding about 4 x 12 px. The box jumps from word to word. This is our signature: R2's
  inverted box idea, in our colours.
- **Timing:** a page appears with a short pop (scale 0.9 → 1, at most 4 frames) and swaps instantly.
  Keep the linger short (≤ 400 ms, as the engine does now).
- **Position:**
  - Full-screen layouts: the caption box's bottom edge sits **at least 400 px above the bottom**
    (`CAPTION_BOTTOM`), so y ≤ 1520. The references sit lower, in the band that Shorts/Reels UI
    covers. We don't.
  - Split layout: captions sit on the seam between the graphic and your face.
  - Never over your mouth, over code that is being explained, or outside `SAFE_ZONE.x`.
- **Keyword slams:** 1-2 per video, for the word that carries the idea (e.g. "GOVERNOR LIMITS").
  Use Poppins Bold 110-130 px, letter-spaced, tracking in over about 0.5 s. This is the principle from
  R1, drawn in our colours.
- Captions are always burned in (CONTENT-RULES), and there is one caption style per video.

> [Captions.tsx](src/components/Captions.tsx) implements this: Poppins Bold 56 px on a night panel,
> the spoken word in the mint box, timed from the voiceover's word timings (`audio/<scene-id>.align.json`)
> when they exist, otherwise estimated.

---

## 3. Colour and contrast

**What the references do**

- **One "world" per video plus one accent:**
  - R1: a lavender gradient with a faint grid, deep-purple UI cards and white type. Red appears
    for exactly one short urgency beat (about 29-30 s, just before the "80% off" ring).
  - R2: a cream grid-paper background, charcoal phone UI and a single orange-red accent for the
    data (dots, bars, route).
  - R3: off-white with black outlines and a terracotta accent, plus one contrasting retro
    halftone section.
- **Bright and clean:** mean brightness is 122-140 out of 255 and saturation is low to moderate.
  The accent colour does the work.
- **Face separated from the graphics:** R1 grades the face shot warm (+13) and the graphics cool
  (-39), on a dark, moody set. R2 and R3 light the face brightly against pale walls.

**Our version**

- **Our world is the night background** (`COLORS.night`) with panels (`COLORS.panel` /
  `panelBorder`). Keep it: it is the brand. Gain contrast from **bright elements on it**, not by
  switching to a light theme:
  - white or light "proof cards" (UI mocks, result cards) with night text;
  - Trailhead blue (`COLORS.blue` / `blueLight`) for information and structure;
  - **mint** (`COLORS.mint`) for "the right way", highlights and the caption box.
- **One accent per moment.** Don't put blue and mint highlights in the same beat.
- **A red for "wrong" or limits** is the only urgency colour, used at most once per video. First add a
  `danger` token to `src/brand/brand.ts` ([docs/MOTION-PROMPTS.md](docs/MOTION-PROMPTS.md) asks for this).
- **Face shots:**
  - Light your face with a key light, so the face region reads at about 120-180 luma.
  - Use a background that is darker than your face but not black. A navy or dark-teal wall or
    backdrop echoes the brand.
  - Grade the face slightly warm and keep the graphics cool, so the two never blend.
- Keep the background gradient subtle, but give it some depth (a faint blue glow or grid). That
  lifts our measured contrast (31) towards the references (42-63) without a new palette.

---

## 4. Motion graphics and transitions

**What the references do**

- **Hard cuts everywhere.** No crossfades and no flashes were detected in any of the three. Cuts land
  on sentence and phrase beats.
- **Moves inside the shot do the "transition" work:**
  - R1: UI cards **scale up from a point** (0 → full in about 0.4 s, ease-out). A 3D card swings in.
    Check marks pop onto list items, typing dots appear in a chat, a progress ring counts to 80%
    over the face, and the background flips red once.
  - R2: a pixel/mosaic dissolve reveals each result. Counters roll ($1,000 → $16,000), dot grids
    fill, a route draws itself on a 3D map and bars grow with labels. Your face stays **dimmed behind**
    the phone demo.
  - R3: the logo springs in and the wordmark types on. Product screens slide through the top half;
    there is a **circular iris wipe** to a new section, and type-on headlines and bar charts. Icons
    float around an "Export" button, and an end card features a mascot.
- **Progress devices** tell viewers where they are: R2's row of six skill icons highlights the
  current one, and R3 shows a "02 / 05" page counter.
- **The face stays present:** R1 uses a circle PIP with a name pill, R2 a dimmed face behind the
  demo, R3 a split screen.

**Our version**

Layouts (your face in every video):

| Layout | When | Spec |
|--------|------|------|
| **A. Full face** | Hook line, the "who I am" moment, CTA | Your face fills the frame; eyes about one third down; captions in the lower band |
| **B. Split** | Default for explaining | Graphic in the top part (about y 240-1000), face below in a rounded frame with a 4 px `COLORS.blue` border; captions on the seam |
| **C. Graphic + face PIP** | Code, diagrams, UI walkthroughs | Full-screen graphic with a circle face PIP (about 240 px, `COLORS.blue` ring) at the top inside the safe zone, plus an optional handle pill ("Trailhead Simplified" + logo) |

Your face (A, B or C) should be on screen for **at least half the runtime**, with no face-free
stretch longer than about 8 s.

Move set: use these, drawn in code with brand tokens, with no screenshots of orgs or employer data.

| Move | Use it for | Origin |
|------|-----------|--------|
| **Scale-pop** (0 → 1.05 → 1 over 8-12 frames) | Cards, Setup-style UI mocks, result panels | R1 |
| **Type-on** | Apex/SOQL lines, CLI commands, record names | R2/R3 |
| **Counters and bars** | Governor limits (e.g. 100 SOQL queries, synchronous), before/after numbers | R2/R3 |
| **Check / cross ticks** | Feature lists, "do / don't" lists | R1 |
| **Iris (circle) wipe** | "Wrong way → right way", or a new section; **max one per video** | R3 |
| **Keyword slam** | The one word that carries the idea | R1 |
| **Progress tracker** | "1 / 3" chips or a row of 3-5 icons at the top that highlights the current tip | R2/R3 |
| **Dimmed face behind a demo** | Long code or UI demos (face at 25-35% opacity behind the panel) | R2 |

Transitions:

- Use **hard cuts on beats** by default. At most **two** designed transitions (iris, scale-pop
  reveal) per video.
- Finish an element's entrance within 0.3-0.5 s. After that, keep something alive (a counter,
  cursor or highlight) rather than freezing.
- Animate only from `useCurrentFrame()`, inside the safe zones (see AGENTS.md).

---

## 5. Music and sound effects

**What the references do** (measured from the audio signal; confirm by ear before relying on details)

- **Voice first in all three.** Speech sits at about -19 to -21 dBFS.
  - **R1:** almost no bass under the voice (sub-bass about -45 dB), so there is little or no
    music bed.
  - **R2:** a soft continuous bed. In speech gaps the voice band drops about 15 dB while low-end
    music stays.
  - **R3:** a strong bass bed with a steady pulse of about 131 BPM under nonstop speech. Its master
    is loud (-16 LUFS integrated) and **clips at 0 dBTP**.
- **Sound effects are sparse.** None of the three puts an effect on every cut. High-frequency
  "hit" transients at cuts and pop-ins were no more frequent than at random moments.

**Our version**

- **Your voice is the star.** Record clean (close mic, quiet room). AI voices (ElevenLabs, see
  SETUP.md) are for drafts: they set the timing and the energy you aim for when you record.
- **Music:** a soft instrumental bed, 100-125 BPM, no vocals.
  - Keep it about **18-22 dB under the voice** (`music.volume` about 0.035 for a -14 LUFS track) and
    duck it further under speech.
  - Same family of track per series, for recognition.
  - Royalty-free only (CC0 FreePD tracks, Pixabay, or the YouTube Audio Library; see SETUP.md). Write
    the track title and licence in the video's `script.md`.
- **Sound effects** (the scene `sfx` field, timed to a spoken word):
  - Use a **soft pop** for scale-pops, a **light whoosh** for scene and section changes or an iris
    wipe, **ticks** for completed steps, and a **click** on the Follow button.
  - At most about one effect every 3-5 s, and never on every cut.
- **Master** to **-14 LUFS integrated, true peak ≤ -1 dBTP** (don't clip like R3). `npm run render`
  does this automatically (`engine/master.ts`). For edits made outside the engine:

  ```powershell
  ffmpeg -i edit.mp4 -af loudnorm=I=-14:TP=-1.5:LRA=11 -c:v copy -c:a aac -b:a 192k final.mp4
  ```

---

## 6. The first 3 seconds

**What the references do**

| | 0.0 s | By about 1.5 s | By 3.0 s |
|---|-------|----------------|----------|
| **R1** | On camera, mid-shot, speaking: *"If you are a content creator, if you are a brand…"* (calls out the audience) | 1.58 s: hard cut to the graphics world. "BRANDS" tracks in | A 3D "MEDIA KIT" card swings in; the viewer sees the product in use |
| **R2** | The frame is already full: a title card (*"6 Claude skills to animate anything"*) and icons popping in above the face; speaking, with captions on | 0.40 s: cut to the phone demo, a slash command being typed | 2.57 s: the result starts revealing (pixel dissolve). The promise and the proof land within 3 s |
| **R3** | Split screen, speaking: *"Claude just dropped Claude Motion…"*; the logo springs in on top and the caption label pops on the seam | The wordmark types on and the font morphs | 1.45-2.97 s: six fast cuts of example outputs in the top half while the face holds the bottom |

The shared formula is: **speak the hook at frame 0, have the topic on screen at frame 0, show the
first proof within about 1.5 s, and deliver the payoff by 3 s.** None of them opens with a logo,
greeting or self-introduction.

**Our opening formula**

1. **0.0 s:** layout A or B. Your first word *is* the hook: a Salesforce pain point or bold claim,
   like *"Flow or Apex? Most admins pick wrong."* Captions start on frame 0, and the topic (title card
   or keyword slam) is visible from frame 0.
2. **≤ 1.5 s:** the first cut or pop shows proof: the code, the UI, the number or the diagram.
3. **By 3.0 s:** the viewer knows the topic, what they'll get, and has seen one piece of real
   evidence.
4. **Brand moment after the hook:**
   - Show the handle pill ("Trailhead Simplified" + logo) at about 3-5 s, without stopping the flow.
   - Say the signature intro line (CONTENT-RULES) **after** the hook, never in the first 3 seconds.

Example for `001-flow-vs-apex`:

| Time | Picture | Voice |
|------|---------|-------|
| 0.0 s | Layout A: your face, with "FLOW vs APEX" slamming in at the top | "Flow or Apex? Most people pick wrong." |
| 0.9 s | Cut to layout B: a Flow canvas mock scale-pops in the top half | "Here's the one rule I use on real projects." |
| 2.2 s | An Apex trigger types on beside it, and the mint highlight lands on the rule | |
| 3.5 s | The handle pill pops in | |

---

## Ending (call to action)

All three end on a **specific action with a visual**:
- R1: an animated "Claim Deal" button.
- R2: "Follow and comment 3D and I'll DM you", with a mock comment and a heart.
- R3: a "Check my pinned comment" end card with a mascot.

Ours: back to layout A, one-line recap, then the CTA from CONTENT-RULES ("Follow Trailhead
Simplified"). Show an animated Follow click in brand colours and **one** concrete reason to follow or
comment (e.g. "Comment FLOW for part 2"). Hold the CTA for 1.5-2.5 s.

---

## Inspired, not copied

| Take (principles) | Don't take (their identity) |
|-------------------|-----------------------------|
| Speak at frame 0; proof by 1.5 s; payoff by 3 s | Their scripts and phrasing ("X just dropped…", "If you type…") |
| Something new every 1-1.5 s; hard cuts on beats | Their purple, terracotta or retro-yellow palettes, and their fonts |
| Short pages with a boxed active word | R3's cream sticker label with a black outline (their signature) |
| One world + one accent per video | Their layouts copied pixel for pixel, their mascot, their end cards |
| Face always present (split, PIP, dimmed) | Any frame, screen recording or audio from their videos; references are for study only |
| Progress tracker; concrete CTA | Their offers, comment keywords or DM funnels, unless they suit your audience |

## Per-video checklist

1. [ ] First word at 0.00 s is the hook; topic visible at frame 0; proof by 1.5 s; payoff by 3 s
2. [ ] Sentence pauses about 0.45 s, no pause over 0.7 s; pace 130-150 wpm (`npm run voice` prints it); voice not sped up beyond 1.1x
3. [ ] A new element every 1-1.5 s; no static frame over 2 s (2.5 s for a payoff)
4. [ ] Hard cuts on beats; at most two designed transitions
5. [ ] Face on screen for at least half the runtime; no face-free stretch over about 8 s
6. [ ] Captions: Poppins Bold 56 px, 2-4 words, mint active-word box, bottom edge ≥ 400 px from the bottom, code tokens unbroken
7. [ ] Only brand tokens; one accent per moment; at most one red "wrong" beat (`danger` token)
8. [ ] Music 18-22 dB under the voice, royalty-free, logged in `script.md`; sparse sound effects
9. [ ] Master at -14 LUFS, true peak ≤ -1 dBTP
10. [ ] Self-check: run `hyperframes measure cuts`, `events` and `look` (below) on the render and compare with the table at the top

## How this was measured

Run these commands from the repo root. They need the tools in [SETUP.md](SETUP.md); set `$env:HYPERFRAMES_NO_TELEMETRY = "1"`.

```powershell
.\.venv\Scripts\yt-dlp.exe --write-info-json "https://www.youtube.com/shorts/<id>"         # -> references/
npx hyperframes measure cuts   "references\<file>.mp4"            # hard cuts + shot lengths
npx hyperframes measure events "references\<file>.mp4" --map      # appears / changes / holds + sound onsets
npx hyperframes measure look   "references\<file>.mp4"            # brightness, contrast, saturation, warmth
npx hyperframes measure ink    "references\<file>.mp4" --at 12.3 --roi 0,1450,1080,200   # caption size/position
npx hyperframes audio          "references\<file>.mp4" --only kind,onsets,loudness,silence,beats,bpm
ffmpeg -i "references\<file>.mp4" -vn -ar 16000 -ac 1 a.wav
.\.venv\Scripts\whisper.exe a.wav --model small.en --language en --word_timestamps True --output_format json --fp16 False
ffmpeg -t 3 -i "references\<file>.mp4" -vf "fps=4,scale=240:-2,tile=6x2" -frames:v 1 open.png    # first-3-seconds sheet
```

Keep `hyperframes audio` on its default local quality. `--quality best` uploads audio to HeyGen.

Caveats:
- The music and SFX findings come from signal analysis (band levels, onsets), not from listening.
- Whisper's word timing on R1 was less reliable (fast, accented speech over a loud mix), so R1's
  pause figures are not used above.
