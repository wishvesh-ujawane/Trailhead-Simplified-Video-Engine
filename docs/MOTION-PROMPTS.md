# Motion graphics prompts - Trailhead Simplified edition

Source of the original ideas: [Claude Motion Graphics: 16 Prompts and the Animations They Made](https://chatcut.io/blog/claude-motion-graphics)
(ChatCut blog, Fuxuan Guo, Nov 15, 2026). The original prompts are kept word for word in the
[appendix](#appendix-original-prompts-verbatim). Everything above the appendix rewrites them for this
channel and this engine.

How to use this file:

1. Copy the **house style** block, then add one of the **channel prompts** after it.
2. Give the combined prompt to the AI agent working in this repo. Prompts marked "existing scene" become
   `video.json` content. Prompts marked "new scene type" mean the agent first builds the component,
   following the "Adding a scene type" steps in [AGENTS.md](../AGENTS.md).
3. Before you publish, check the technical claims against the **Facts** line and record them in the
   video's `script.md`.

---

## 1. What the article teaches us (and where our videos stand)

| Article lesson | Our videos today | Improvement |
|---|---|---|
| A strong first second (slam type, glitch, highlighter) | `hook` = words fade up + gradient underline | Kinetic slam and highlighter-sweep hooks so the hook lands in the first 3 seconds (rule in [CONTENT-RULES.md](CONTENT-RULES.md)) |
| Numbers make a point stick (counters, bars, donuts) | No numeric scenes; governor limits are explained only in text | `counter` and `chart` scene types: "query #101 fails", sync vs async limits, batch chunks |
| UI explainers drawn in code, no screenshots | `image` scene needs screenshots, which risk showing org or employer data | Code-drawn mock UIs (Flow canvas, Permission Set card), with no corporate footprint and editable text |
| Pop captions: 2-3 words, active-word pop | Panel captions with the active word in mint | Optional outline caption style; never split `Trigger.new` and similar tokens; keep a fixed pixel gap between words |
| Brand stings, lower thirds, subscribe clicks | Static CTA, no brand sting | Logo sting inside the CTA, animated Follow click, lower third for on-camera YouTube segments |
| Wipes hide a hard cut | `compare` scene shows both sides at once | "Wrong way → right way" wipe reveal, made for mistake-and-fix content |
| Loops driven by time modulo the period | None | Async "job running" loop behind Queueable/Batch explanations |
| Check early, middle and settled frames before export | Only `cover.png` is rendered for review | Check 3 frames per scene (Studio, or `npx remotion still --frame=N`) before the MP4 |
| Prompts written like a shot list | Scenes are written as content only | Every prompt gives the format, timing, colour tokens, exact copy and the ending |

### Ways this engine differs from the article's setup

- **Vertical only:** 1080x1920 at 30 fps. Every 16:9 idea is reworked for 9:16.
- **The voiceover sets the timing.** Scene length = voiceover + padding, so prompts give a *target*, and
  animations must scale to `durationInFrames` instead of using fixed seconds.
- **Safe zones:** keep everything 240 px from the top, 400 px from the bottom and 80 px from the sides
  (`SAFE_ZONE`). The article's "bottom-left corner" placements must sit above the 400 px band.
- **Dark brand:** night background, blue and mint accents. There is no red in the brand: add a `danger`
  token to `src/brand/brand.ts` before any error-state animation. Never hard-code colours.
- **English only.** Use only facts you can verify, and use no employer data, orgs or screenshots.

---

## 2. House style block (paste before every prompt)

```text
Trailhead Simplified house style. Vertical 1080x1920, 30 fps, Remotion scene for this repo.
Colours only from src/brand/brand.ts: background night #0B111D, panels #111A2B with border #1F2C44,
primary blue #0070D2, light blue #4DA3FF, navy #00386B, mint accent #A8E6C4, muted text #9AA8BD,
white text. Headings Poppins Bold, body Inter, code JetBrains Mono with ligatures off.
Keep every element inside the safe zone: 240 px from top, 400 px from bottom, 80 px from the sides.
Minimum on-screen text size 44 px; it must be readable on a phone at 720p.
Timing must scale to the scene's durationInFrames (the voiceover decides length); finish the main
animation by 60% of the scene and hold the settled frame for reading.
Animate only from useCurrentFrame(); any randomness must be seeded. No network calls.
Expose all text, numbers and timing as video.json fields validated by src/schema/video.ts.
English only. Technical claims must be correct - list the facts you relied on.
After building, check frames at 10%, 50% and 95% of the scene for clipping, overlap and
safe-zone violations, fix them, then run npm run lint, npm test and npm run validate.
```

---

## 3. Channel prompts (the 16 ideas, reworked)

Each entry gives the original idea it comes from, the prompt to use, how it maps onto the engine, and
the facts to verify.

### Hooks and titles

#### TS-01. Series title card (from 01, editorial title card)

```text
Upgrade the "title" scene: pill "Agentforce · Learn in Public", title "Ep. 1: What is Agentforce?",
subtitle "Learning it with you, one step at a time". Title in Poppins Bold, white, centered in the
safe zone. A thin gradient rule (blue #0070D2 to mint #A8E6C4) draws in left to right under the title,
then the subtitle fades up in muted #9AA8BD. Calm easing. Target 2.5 s. Never use it as the first
scene: the hook must come first.
```

- **Engine:** existing `title` scene, plus a draw-in rule (the same gradient as the `hook` underline).
- **Use for:** series episodes (Agentforce series, interview prep numbering).

#### TS-02. Interview-prep glitch opener (from 02, glitch RGB-split)

```text
Hook variant for the "Apex Interview Prep" series. The words "INTERVIEW QUESTION" glitch in one letter
at a time in white with a light-blue (#4DA3FF) / mint (#A8E6C4) RGB-split offset, then snap into a
clean wordmark. Below it "Q.02 - Trigger.new vs Trigger.old" types out in JetBrains Mono with a
blinking block cursor. Seeded jitter so preview equals render. Everything settled by 1.5 s.
```

- **Engine:** new `hook` style option (`style: "glitch"`), or the `question` scene intro.
- **Check:** seeded randomness; the cursor blink is driven by frame number.

#### TS-03. Kinetic slam hook (from 03, beat-synced slam type)

```text
Kinetic typography hook: "Bulkify. Test. Deploy. Repeat." Each word slams in on a beat (about every
0.6 s, or on the voiceover word timings if available), huge Poppins Bold white on night #0B111D.
Earlier words shrink to 62% and stack upward as new ones land; the oldest line must stay at least
56 px tall. On "Repeat." the stack flashes once (blue #0070D2 background for 2 frames) and "Repeat."
gets a mint (#A8E6C4) underline. Keep the full stack inside the safe zone.
```

- **Engine:** new scene type `kinetic` (`lines: string[]`, optional `accent` line index).
- **Fix from the article:** a 50% step made old lines unreadable, so use a 62% step and check the settled frame.

#### TS-04. Highlighter-sweep hook (from 04, word-by-word quote)

```text
Hook: "Flow first. Apex when needed." appears word by word, white Poppins Bold on night. After the
words land, a mint (#A8E6C4) highlighter bar sweeps behind "Flow first" and then "Apex when needed",
and the highlighted text flips to night #0B111D. The bar extends below descenders (p, y, g) and stops
before the trailing full stop. Two centered lines.
```

- **Engine:** existing `hook` scene. Add `highlightStyle: "color" | "sweep"` (the default stays `color`).
- **Check:** test with descender words; the sweep must not clip the letters.

### Numbers that make a point stick

#### TS-05. Sync vs async limits bars (from 05, bar chart)

```text
Chart scene titled "Governor limits: sync vs async". Three pairs of vertical bars, each pair on its
own scale with the value counting up on top: SOQL queries 100 vs 200, Heap size 6 MB vs 12 MB,
CPU time 10 s vs 60 s. Sync bars in navy #00386B, async bars in blue #0070D2. Pairs grow one after
another; finish with a mint pill "Async = more headroom" popping in under the chart.
Labels Inter 44 px+, values JetBrains Mono with tabular numerals.
```

- **Engine:** new scene type `chart` (`variant: "bars"`, `groups[]` with label, values and unit).
- **Facts:** per-transaction Apex limits: SOQL queries 100 sync / 200 async; heap 6 MB / 12 MB; CPU 10,000 ms / 60,000 ms.

#### TS-06. Batch Apex chunks donut (from 06, donut chart)

```text
Donut chart "1,000 records, 5 batches": five equal segments sweep in clockwise from 12 o'clock, one
per execute() call, alternating blue #0070D2 / light blue #4DA3FF with small gaps. The centre counter
counts 0 to 1,000 as segments draw. The legend below the donut lists "execute() #1 - 200 records"
... "#5", each row lighting up as its segment draws. End with the mint line "Each execute() gets fresh
governor limits".
```

- **Engine:** `chart` scene, `variant: "donut"`. The legend goes *below* the donut (there is no room beside it in 9:16).
- **Facts:** default batch scope is 200 (maximum 2,000 with a QueryLocator); each `execute()` runs as its own transaction with fresh limits.

#### TS-07. "Query #101" counter (from 07, milestone counter)

```text
Counter scene for "SOQL inside a loop". A JetBrains Mono counter labelled "SOQL queries this
transaction" counts 1 to 100 with an ease-in (it speeds up), tabular numerals so digits never jump.
At 101 the number turns to the danger colour, shakes once (seeded, 6 frames) and the error box slides
up: "System.LimitException: Too many SOQL queries: 101". Hold the error for reading.
```

- **Engine:** new scene type `counter` (`from`, `to`, `label`, optional `overflow` text). Needs a `danger` brand token first.
- **Facts:** the synchronous limit is 100 SOQL queries per transaction; query 101 throws `System.LimitException: Too many SOQL queries: 101`.
- **Also:** channel milestones ("1,000 subscribers - thank you") with a mint dot burst.

### Brand moments

#### TS-08. Brand sting (from 08, logo reveal)

```text
Brand sting at the end of the CTA scene: the logo from public/brand/logo.svg scales in with a soft
spring (stroke-draw if the SVG has strokes - hide stroke caps until draw progress > 0), then
"TRAILHEAD SIMPLIFIED" fades in while its letter spacing tightens, with the tagline
"Salesforce Simplified. Career Amplified." in mint below. Total about 1.2 s. Never at the start of
a video: the first 3 seconds belong to the hook.
```

- **Engine:** existing `cta` scene, which needs a logo element (path from `BRAND.logoFile`).
- **Fix from the article:** round stroke caps show as dots at path length 0, so keep opacity at 0 until drawing starts.

#### TS-09. Three-concepts collision sting (from 09, geometric collision)

```text
Topic opener for "Async Apex in 60 seconds": three rounded cards labelled "Future", "Queueable"
and "Batch" fly in from the left, top and right edges in navy #00386B, blue #0070D2 and light blue
#4DA3FF, collide in the centre with a small squash and overshoot, and snap into one stacked badge.
Then "Async Apex" slides out from behind the badge, mint underline. Snappy, settled by 1.5 s.
```

- **Engine:** new `hook` style or `kinetic` variant. It works for any "3 options" topic (Profiles/Permission Sets/Permission Set Groups, Future/Queueable/Batch).
- **Check:** no clipping on the first letter after the slide-out.

### Product UI explainers (drawn in code, no screenshots)

#### TS-10. Permission Set click-through (from 10, to-do app)

```text
Code-drawn mock (not a real Salesforce screenshot, no real org data): a white panel card titled
"Permission Set: Sales Ops Access", section "Account - Object Permissions" with rows Read [x],
Create [x], Edit [ ], Delete [ ]. A cursor glides in and taps the Edit checkbox: it turns into a
blue check, a ripple fires, and a toast slides up at the bottom of the card: "Saved - profile
unchanged". Headline above the card: "Grant access without touching the profile".
```

- **Engine:** new scene type `ui-mock` (`variant: "permission-set"`, rows editable in JSON).
- **Facts:** permission sets add object permissions (Read, Create, Edit, Delete, View All, Modify All) on top of the profile without changing it.

#### TS-11. Flow canvas callouts (from 11, dashboard callouts)

```text
Code-drawn vertical Flow canvas (generic, not a screenshot): Start "Record-Triggered: Opportunity,
after save" -> Decision "Stage = Closed Won?" -> Create Records "Create follow-up Task". Then three
callouts appear one at a time with thin mint leader lines that never cross the canvas:
"Runs when the record is saved" -> Start, "If / else without code" -> Decision, "DML, no Apex" ->
Create Records. Each target gets a blue outline as its callout appears.
```

- **Engine:** `ui-mock` scene, `variant: "flow"` (node list + callouts in JSON). It also replaces screenshots in Flow videos.
- **Check:** each leader dot touches its node; callouts alternate left and right inside the 80 px side margins.

### Overlays for on-camera and YouTube segments

#### TS-12. Creator lower third (from 12, interview lower third)

```text
Lower third for on-camera segments: name "Wishvesh Ujawane", title "Salesforce Technical Lead".
Left-aligned, its bottom edge 420 px above the frame bottom (above the Shorts UI). A mint accent bar
slides in first, then the name (Poppins Bold white) and title (Inter, muted #9AA8BD) wipe in from
the bar. Transparent background with a soft shadow for readability over bright footage. On screen
about 4 s, then it wipes back into the bar.
```

- **Engine:** new overlay composition rendered with alpha (ProRes 4444 or WebM) for the video editor (DemoCreator). The current scenes are opaque.
- **Check:** readable over the brightest frame of the footage.

#### TS-13. Follow / Subscribe click CTA (from 13, creator pill)

```text
Upgrade the "cta" scene: a rounded panel pill (#111A2B, border #1F2C44) with the logo as a circular
avatar, the channel handle, and a blue #0070D2 "Follow" button. A cursor taps the button: it presses
in (scale 0.94), turns panel-grey and reads "Following" with a mint check. Fixed widths so the cursor
always hits the button centre. Pill centred, above the bottom safe zone.
```

- **Engine:** existing `cta` scene (`button` already exists). Add a `pressedLabel` field (default "Following"; "Subscribed" for YouTube).
- **Before use:** confirm the real channel handle; do not invent one.

### Transitions, captions and loops

#### TS-14. "Wrong way, right way" wipe (from 14, chapter wipe)

```text
Transition between two cards. Card A: "Wrong: SOQL inside a loop" (white on panel, small danger
icon). Three wide diagonal bands in navy #00386B, blue #0070D2 and mint #A8E6C4 sweep across and
fully cover the frame at the midpoint (the wipe takes about 0.8 s), then clear to reveal Card B:
"Right: query once, use a Map" with a mint check. Bands overlap so no seam shows the swap.
```

- **Engine:** new scene type `reveal` (`before`, `after`), or a `transition: "wipe"` option on the `compare` scene.
- **Check:** step frame by frame across the midpoint; no text may show through the seams.

#### TS-15. Caption style upgrade (from 15, pop captions)

```text
Add caption style "outline" next to the current panel style: 2-3 words per page, Poppins Bold 64 px
white with a thick night (#0B111D) outline, centred in the lower-middle above the 400 px bottom
band. The active word turns mint #A8E6C4 and pops 7% (not more). Fixed 24 px pixel gap between words
(never em units: the outline eats them). Never split technical tokens like "Trigger.new", "@wire" or
"System.enqueueJob". During code scenes, captions must not cover the code block.
```

- **Engine:** `src/components/Captions.tsx` + `captions.style` in the video schema (default stays `panel`).
- **Check:** the widest uppercase word at the top of its pop must not touch the next word.

#### TS-16. Async job loop (from 16, loading loop)

```text
Seamless background loop for async scenes: 8 dots in a circle pulse one after another on a
gradient from blue #0070D2 to mint #A8E6C4, with "Queueable job running..." in small muted text
under it. All motion driven by time modulo 2 s so it loops perfectly for any scene length.
Status chip cycles Queued -> Processing -> Completed once per loop.
```

- **Engine:** reusable component (`src/components/AsyncLoop.tsx`) behind `code` or `bullets` scenes on async topics.
- **Facts:** `AsyncApexJob` status values include Queued, Processing, Completed, Failed, Aborted (also Holding and Preparing).

---

## 4. Put it together: a 45-second reel shot list

Use the house style plus this prompt. It combines the ideas above for the idea-bank reel
"Stop writing SOQL in loops".

```text
Create videos/<NNN>-soql-in-loops with npm run new. Scenes, voiceover in plain English, 130-150 wpm:
1. kinetic hook (TS-03 style): "Your loop. 101 queries. Crash." - VO: "This one loop crashes your trigger."
2. counter (TS-07): queries 1 -> 100, 101 throws the LimitException.
3. reveal wipe (TS-14): "Wrong: SOQL inside a loop" -> "Right: query once, use a Map".
4. code: bulkified trigger - collect Ids in a Set, one SOQL query into a Map, loop over records.
5. bullets: "One query outside the loop", "Map by Id for lookups", "Works for 1 or 200 records".
6. cta (TS-13 + TS-08): Follow click and brand sting.
Record checked facts and sources in script.md, then npm run voice, validate and render, and check
frames at 10/50/95% of every scene.
```

---

## 5. Build order (most impact for least work)

| Priority | Change | Type | Unlocks |
|---|---|---|---|
| P1 | Highlighter sweep hook (TS-04) | Option on an existing scene | Stronger first 3 s on every video |
| P1 | Follow click + brand sting in CTA (TS-13, TS-08) | Option on an existing scene | Consistent branded ending |
| P1 | Outline caption style (TS-15) | Component option | Better muted viewing |
| P2 | `counter` scene + `danger` token (TS-07) | New scene type | Governor-limit and error stories |
| P2 | `reveal` wipe (TS-14) | New scene type | "Wrong way, right way" format |
| P2 | `kinetic` hook (TS-03, TS-09) | New scene type | Variety in hooks |
| P3 | `chart` scene (TS-05, TS-06) | New scene type | Limits, batch and comparison data |
| P3 | `ui-mock` scene (TS-10, TS-11) | New scene type | Admin and Flow topics without screenshots |
| P3 | Transparent overlays (TS-12) + async loop (TS-16) | New composition/component | Long-form YouTube editing |

**Built so far (2026-12-18, for 004):** `counter` + `danger` token (TS-07), `reveal` wipe (TS-14),
hook `style: "slam"` (TS-03) with a badge-wall `myth`, a `flow` canvas scene with a highlighter-sweep
verdict (TS-11 + TS-04), and CTA `channels` with cursor taps (TS-13). See the README scene table.

## 6. Review checklist (every video)

- [ ] Hook lands in the first 3 s; no brand sting before it.
- [ ] Every prompt was written as a shot list: format, target timing, colour tokens, exact copy, ending.
- [ ] Frames at 10%, 50% and 95% of each scene: no clipping, overlap, descender cuts or stroke-cap dots.
- [ ] All text inside `SAFE_ZONE`, at least 44 px, readable at phone size.
- [ ] Captions never cover code and never split technical tokens.
- [ ] Numbers and limits verified and recorded in `script.md`.
- [ ] No screenshots of real orgs, no employer data; mock UIs are generic.
- [ ] `npm run lint`, `npm test`, `npm run validate` pass; the render was inspected.

---

## Appendix: original prompts (verbatim)

<details>
<summary>The 16 prompts exactly as published in the article</summary>

**01. Editorial serif title card**

```text
Make a 6-second title card for my YouTube video. Title: "The Quiet Hours". Subtitle: "Episode 3 · The night bakers of Lisbon". Warm off-white paper background (#F4EFE6), big near-black serif title, centered. A thin terracotta line (#C65D3B) draws in under the title from left to right, then the subtitle fades up. Slow, calm easing. Hold for about 3 seconds, then everything fades out.
```

**02. Glitch RGB-split podcast intro**

```text
Create an 8-second intro title for my tech podcast "SIGNAL/NOISE", 1920x1080. Pure black background. The letters glitch in one at a time in electric cyan (#00E5FF) with a magenta (#FF2E88) RGB-split offset, then snap into a clean, sharp wordmark. Below it, "EP. 42 — Who owns your data?" types out in a small monospace font with a blinking cursor.
```

**03. Beat-synced stacked slam type**

```text
Kinetic typography, 7 seconds, 1080p: "Make it. Ship it. Learn. Repeat." Each phrase slams in one after another on a beat (about every 0.8 s), huge bold white sans-serif on a saturated cobalt blue background (#1F3BFF). Earlier phrases shrink and stack above as new ones land. On "Repeat." the whole stack flashes once and the last word gets an orange (#FF6B2C) underline.
```

**04. Word-by-word quote with highlighter sweep**

```text
Animate this line word by word: "Your first 100 videos are practice. Make them anyway." Dark charcoal background (#1C1C1E), clean white sans-serif text, and after the words appear a yellow (#FFD43B) highlighter stroke sweeps behind "practice" and "Make them anyway". 8 seconds, gentle pacing so it's easy to read.
```

**05. Minimalist animated bar chart**

```text
Animated bar chart, 8 seconds, white background, minimal style. Title: "Monthly active users (thousands)". Data: Jan 12, Feb 18, Mar 25, Apr 31, May 44, Jun 58. Bars grow up from the baseline one after another and each value counts up on top of its bar. Bars are slate blue (#64748B) except June, which is orange (#FF7A1A). End with a small label "June: +32% MoM" popping in next to the June bar.
```

**06. Clockwise donut chart with counting legend**

```text
Make a donut chart animation titled "Where our week goes": Editing 45%, Filming 25%, Planning 20%, Publishing 10%. Segments sweep in clockwise one after another, with a legend on the right whose percentages count up as each segment draws. Dark navy background (#0F172A), segment colors teal #2DD4BF, coral #FB7185, gold #FBBF24, lavender #A78BFA. 7 seconds.
```

**07. One-million subscriber milestone counter**

```text
I just hit a million subscribers! Make a 7-second celebration: a big number counts from 0 to 1,000,000 over 3 seconds with an ease-out, with comma separators. When it lands, a burst of small gold dots pops once and "subscribers. thank you." fades in underneath. Gold (#F5C542) number on a deep green (#0B3D2E) background.
```

**08. Coffee badge and single-stroke flame reveal**

```text
Logo reveal for my coffee brand "Ember & Oak". I don't have a logo file, so build one: a circular badge outline draws on, a simple flame mark inside draws as a single stroke, then the wordmark "EMBER & OAK" fades in while its letter spacing tightens, with the tagline "small-batch roasters" below. Cream background (#F3E9DC), dark roast brown (#3B2416) and ember orange (#E4572E). 6 seconds.
```

**09. Geometric collision startup sting**

```text
5-second logo sting for a startup called "Northwind Labs". A triangle, a circle and a square fly in from three different edges, collide in the center and snap into a compact abstract mark, then "Northwind Labs" slides out from behind the mark to the right. Flat colors: navy #1E3A8A, sky #38BDF8, mint #34D399 on white. Snappy, a little overshoot on the snap.
```

**10. Mobile to-do tap and toast explainer**

```text
Make a 9-second product explainer of a simple to-do app. Soft lavender background (#EDE9FE), a clean white phone-style card in the center with three tasks: "Book flights", "Renew passport", "Pack charger". A cursor glides in and taps the checkbox next to "Book flights": it turns into a green check, the text gets a strike-through, and a toast slides up at the bottom of the card: "1 done · 2 left". Headline above the phone: "Check things off in one tap".
```

**11. SaaS dashboard with leader-line callouts**

```text
Feature callout animation for my SaaS launch video, 8 seconds, 16:9. Build a simple analytics dashboard mockup in code (sidebar, a line chart, two KPI cards), no screenshot. Then three callouts appear one at a time, each with a thin leader line pointing at its part: "Live revenue" to the line chart, "Churn alerts" to a red KPI card, "Weekly digest" to the inbox item in the sidebar. Light gray background, indigo accent #4F46E5.
```

**12. Documentary interview lower third**

```text
Lower third for an interview clip: name "Dr. Maya Chen", title "Climate Scientist, Arctic Field Station". Left-aligned in the bottom-left safe area. A teal (#14B8A6) accent bar slides in first, then the name (bold white) and title (light gray) wipe in from the bar. Transparent background so it sits over my footage. On screen for about 4 seconds, then it slides back out. 6 seconds total.
```

**13. Creator handle pill with Subscribe click**

```text
YouTube-style lower third with my handle: a rounded dark pill with a small circular avatar, "@studio.kai", and a red "Subscribe" button that gets clicked (it presses in, turns gray and reads "Subscribed"). Bottom-left corner, transparent background, 6 seconds.
```

**14. Three-stripe diagonal chapter wipe**

```text
I need a chapter transition. Start on a card that says "Chapter 1 — The Problem" (black text on white), then three diagonal stripes in red (#EF4444), orange (#F97316) and yellow (#FACC15) sweep across and fully cover the frame, and when they clear, the card reads "Chapter 2 — The Fix". The wipe itself should take about 1 second. 6 seconds total.
```

**15. Vertical 9:16 TikTok-style pop captions**

```text
Vertical 9:16 TikTok-style animated captions for this line: "I quit my job to make videos. Here's what nobody tells you." Show 2–3 words at a time, big bold white text with a thick black outline, centered in the lower-middle of the frame. The word being "spoken" turns yellow (#FFE600) and pops slightly. About 7 seconds.
```

**16. Continuous 2-second loading loop**

```text
A seamless loading loop: 8 dots arranged in a circle pulse one after another, colored on a gradient from purple (#7C3AED) to pink (#EC4899), with "Rendering your video…" in small text under it. Dark background (#0B0B10). It has to loop perfectly every 2 seconds; give me 6 seconds.
```

**Bonus starter prompt (from the article's "try it" box)**

```text
Make a 6-second title card: big serif headline on a warm off-white background, a thin accent line that draws in under it, then a subtitle that fades up. Keep every text and color editable.
```

</details>
