# Channel intro: "Badges won't get you hired" (~58 s, faceless)

> First video on the channel. It replaces the Hinglish, on-camera [channel-trailer.md](channel-trailer.md)
> while the channel is **faceless**.
> Goal: in under a minute, show an aspiring Salesforce professional **why this channel helps them get
> hired**, prove it with one real example, then ask them to subscribe and follow on Instagram.
> Follows [STYLE.md](../../STYLE.md) and [MOTION-PROMPTS.md](../MOTION-PROMPTS.md). Voiceover only, English.
> **Built as [videos/004-channel-intro](../../videos/004-channel-intro/video.json)** (54.9 s with the ElevenLabs **Ishaan** draft voice: Indian-English accent, English script).

- **Format:** 1080x1920, 30 fps, 54.9 s (about 135 spoken words, pauses trimmed to 0.15 s).
- **Look:** night background, blue for structure, mint for "the right way", burned-in captions
  (mint active-word box). No face, no real org screenshots: every UI is drawn in code.
- **Section times** are scaled down from the long-form template (Hook 0-15 s, Bridge 15-45 s) to fit a Short.

---

## Script

| Time / Section | Audio (what you say) | Visual / B-roll (what's on screen) |
|---|---|---|
| **0:00-0:06 Hook** | "Learning Salesforce to get hired? Badges alone won't do it. Real project skills will." | Frame 0: a wall of badge icons fills the screen. On "won't" a big mint strike-through slashes across it. On "Real project skills" the badges shatter away and the words **REAL PROJECT SKILLS** slam in. |
| **0:06-0:17 Bridge** | "Most advice says: earn more badges. But interviewers ask what you'd do. Here are three things they really test." | A chat bubble "Just earn more badges" gets a cross. An interview card slides up: "What would you do if...?" Then a numbered roadmap: **1 Why it breaks · 2 When not to code · 3 Answer like you built it**. |
| **0:17-0:28 Point 1** | "One: the why. Why does your trigger crash on a data load? A query inside a loop. Query one hundred and one, and it fails. Learn why things break." | Code block types on: a `for` loop over `Trigger.new` with a SOQL query inside, the query line glowing. A counter "SOQL queries" ticks 1 → 100, then turns red at 101 and the error slides up: `System.LimitException: Too many SOQL queries: 101`. A mint "Learn why things break" pill ticks in. A "1 / 3" progress chip sits in the header. |
| **0:28-0:38 Point 2 (re-hook)** | "Number two is a trap. Interviewer says: a deal closes, create a task. You start writing Apex? Wrong move. That's one Flow, three elements. Flow first, Apex when needed." | Hard cut + whoosh to a faint blue grid; "Number two is a trap" from frame 0 and the "2 / 3" chip. An **Interviewer** card: "A deal closes. Create a task." A full-width Apex file types frantically with a line counter. On "wrong move" (thud) it shakes, greys out and shrinks right while a Flow canvas grows in and builds node by node (Opportunity saved → Closed Won? → Create task). Highlighter sweep on **Flow first. Apex when needed.** |
| **0:36-0:48 Point 3 / Payoff** | "Three, the big one: answer like you've built it. Problem, fix, result. I'm Wishvesh, a Salesforce Tech Lead, and that's this channel: one real-project skill per Short." | Before/after wipe. **Before** card (muted): "A trigger runs code when a record is saved." **After** card (mint border): "Problem: hit the SOQL limit loading 200 records. Fix: one query outside the loop, a Map for lookups. Result: every batch passes." Labels Problem / Fix / Result pop in one by one. Then the logo pill "Trailhead Simplified" scale-pops in under it. |
| **0:48-0:55 CTA** | "Subscribe on YouTube, follow on Instagram, and let's get you hired. Salesforce simplified. Career amplified." | End card: logo spring-in, two stacked pills: YouTube **Trailhead Simplified · Subscribe** and Instagram **@trailheadsimplified · Follow**. A cursor taps Subscribe (turns "Subscribed ✓"), then Follow ("Following ✓"). Tagline in mint underneath. Hold 2 s. |

The first draft (about 150 words) ran 63.3 s, so "Anyone can define a trigger." and "Simple beats clever." were cut and two lines shortened.

---

## Motion prompts

Paste the **house style block** from [MOTION-PROMPTS.md §2](../MOTION-PROMPTS.md#2-house-style-block-paste-before-every-prompt)
before each prompt. Engine mapping is noted per prompt (existing scene vs new scene type).

### M1. Hook: badge wall strike-through (new scene type `kinetic`, or `hook` with a background layer)

```text
Hook scene, starts at frame 0 with no fade-in. A 5x7 grid of generic circular badge icons (simple
code-drawn shapes in navy #00386B and blue #0070D2, no Salesforce logos or real badge art) fills the
safe zone and gently drifts upward. On the word "won't" (about 1.4 s) a thick mint #A8E6C4 stroke
draws diagonally across the grid in 6 frames and the grid dims to 30%. On "Real project skills"
(about 2.6 s) the badges scatter outward with a seeded spread and fade, while "REAL PROJECT SKILLS"
slams in, Poppins Bold 120 px white, one word every 4 frames, scale 1.3 -> 1 with a small overshoot.
Mint underline draws under "SKILLS". Settled by 3.5 s; hold to the end of the scene.
SFX: soft whoosh on the strike-through, low thud on the slam.
```

### M2. Bridge: myth card → interview card → checklist (existing `bullets`, plus a card intro)

```text
Three beats inside one scene, hard cuts between them. Beat 1: a panel chat bubble "Just earn more
badges" pops in (scale 0 -> 1.05 -> 1 in 10 frames); a danger-colour cross stamps over it on "But".
Beat 2: an interview card slides up from below the caption band: label "Interview question" in
muted #9AA8BD, body "What would you do if...?" in white Poppins SemiBold. Beat 3: a checklist with
three empty boxes types on, one line every 8 frames: "Why it breaks", "When not to code",
"Answer like you built it". A small "1 / 3" chip fades in at the top of the safe zone and stays for
the rest of the video. Captions must not overlap the checklist.
```

### M3. Point 1: SOQL-in-a-loop counter crash (existing `code` + new `counter` scene, see TS-07)

```text
Top half: code block types on (JetBrains Mono, ligatures off):
  for (Contact c : Trigger.new) {
      Account a = [SELECT Name FROM Account WHERE Id = :c.AccountId];
  }
The SOQL line gets a pulsing blue outline. Bottom half: counter labelled "SOQL queries" counts
1 -> 100 with ease-in (it speeds up), tabular numerals. At 101 the number turns danger red, shakes once
(seeded, 6 frames) and an error box slides up: "System.LimitException: Too many SOQL queries: 101".
Hold 1 s, then checklist item 1 flashes in at the top with a mint tick.
SFX: ticking that accelerates with the counter, one sharp error buzz at 101.
Needs a `danger` token in src/brand/brand.ts first.
```

### M4. Point 2: interview trap, world shift + Flow vs Apex highlighter (new `ui-mock` flow variant + `hook` sweep, see TS-11/TS-04)

```text
Re-hook: hard cut on "Number two" with a light whoosh; the background gains a faint blue grid and a
soft blue glow so it reads as a new section. Progress chip animates "1 / 3" -> "2 / 3".
Left: code-drawn vertical Flow canvas (generic): Start "Record-Triggered" -> Decision -> Update
Records, nodes connect with drawing lines. Right: a tall Apex file of grey placeholder lines scrolls
slowly. On "Flow first" the Flow canvas scales to 1.05 with a mint outline and the Apex file dims to
40%. Then "Flow first. Apex when needed." appears word by word under both, and a mint highlighter bar
sweeps behind "Flow first", text flips to night #0B111D. Settled by 60% of the scene.
```

### M5. Payoff: before/after wipe (new `reveal` scene, see TS-14)

```text
Card A (muted panel, grey text): "A trigger runs code when a record is saved." with a small grey
label "Textbook answer". On "Answer like you've built it", three diagonal bands (navy, blue, mint)
sweep across in 0.8 s and fully cover the frame at the midpoint, then reveal Card B (panel with mint
border), label "Project answer". Three rows pop in one by one, each with a coloured tag:
"Problem" (blue): Hit the SOQL limit on a 200-record load.
"Fix" (mint): One query outside the loop, a Map for lookups.
"Result" (mint): Every batch passes.
On "That's this channel" a logo pill "Trailhead Simplified" (logo from public/brand/logo.svg)
scale-pops in under the card. Checklist chip shows "3 / 3" with all ticks mint.
```

### M6. CTA: subscribe + follow clicks with brand sting (existing `cta`, see TS-13/TS-08)

```text
Brand sting: logo springs in at the top of the safe zone, "TRAILHEAD SIMPLIFIED" letter-spacing
tightens in under it. Two rounded pills side by side above the bottom safe band:
left "YouTube" with handle and a blue #0070D2 "Subscribe" button; right "Instagram" with handle and
a blue "Follow" button. A cursor glides to Subscribe, taps (scale 0.94), it turns panel grey and reads
"Subscribed" with a mint check; then the same on Follow -> "Following". Tagline
"Salesforce Simplified. Career Amplified." fades up in mint. Hold the settled frame for 2 s.
SFX: one click per tap. Use the real handles only (do not invent them).
```

---

## Sound

- **Music:** soft instrumental bed, 100-125 BPM, no vocals, about 18-22 dB under the voice. Royalty-free
  only; record title and licence below before publishing.
- **SFX:** whoosh (M1, M4), thud (M1), accelerating ticks + error buzz (M3), click ×2 (M6). Nothing more.

## Facts checked

| Claim | Fact |
|---|---|
| "Query one hundred and one, and it fails" | Synchronous Apex limit: 100 SOQL queries per transaction; query 101 throws `System.LimitException: Too many SOQL queries: 101`. |
| "crash on a data load" / "200-record load" | Triggers receive records in chunks of up to 200; Data Loader's default batch size is 200, so a query inside a loop over `Trigger.new` runs once per record. |
| "Flow first, Apex when needed" | Salesforce's record-triggered automation guidance favours Flow for most automation and Apex for complex or high-volume logic. Presented as advice, not a rule. |
| "A Map for lookups" | Query once with `WHERE Id IN :ids` into a `Map<Id, Account>`, then read from the Map inside the loop: one query for any batch size. |

## Before publishing

- [x] Real handles: YouTube channel "Trailhead Simplified", Instagram `@trailheadsimplified`.
- [x] Music: "Inspiration", FreePD (CC0) via archive.org, at volume 0.035. SFX: Kenney CC0 (see `audio/sfx/SOURCES.txt`).
- [ ] Captions never split `Trigger.new` or `System.LimitException`, and never cover the code block.
- [ ] Check frames at 10%, 50% and 95% of each scene; total length 40-60 s.
- [ ] Title idea: *"Salesforce badges won't get you hired. This will."*
- [ ] Pinned comment: *"Which Salesforce interview question scares you most? I'll answer it in a Short."*
