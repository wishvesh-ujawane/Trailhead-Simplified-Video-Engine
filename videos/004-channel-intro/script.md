# Channel intro: "Salesforce badges won't get you hired. This will."

> Source notes for this video. The engine renders `video.json`; this file is for humans.
> First upload on the channel. Faceless explainer: animated scenes + voiceover. Style follows
> [STYLE.md](../../STYLE.md), except the "face on screen" rules (the channel is faceless for now).
> Full script with motion prompts: [docs/scripts/channel-intro.md](../../docs/scripts/channel-intro.md).

## Goal
- An aspiring Salesforce professional learns the 3 things interviewers really test, sees one real
  example of each, and subscribes on YouTube / follows `@trailheadsimplified` on Instagram.

## Script (54.9 s with the ElevenLabs draft voice, pauses trimmed to 0.15 s)
Audio tags in brackets direct the AI voice's delivery; they are not spoken or captioned.

| Scene | Type | Step | Voiceover | Sound effects |
|-------|------|------|-----------|---------------|
| `hook` | hook (slam + badge-wall myth) | | [excited] Learning Salesforce to get hired? Badges alone won't do it. Real project skills will. | whoosh on "won't", thud on "Real project" |
| `bridge` | bridge | | Most advice says: earn more badges. But interviewers ask what you'd do. Here are three things they really test. | pop on "But", tick on "three" |
| `why-it-breaks` | counter | 1 / 3 | One: the why. Why does your trigger crash on a data load? A query inside a loop. Query one hundred and one, and it fails. Learn why things break. | error on "Query one hundred", tick on "Learn why" |
| `when-not-to-code` | flow | 2 / 3 | [excited] Number two is a trap. Interviewer says: a deal closes, create a task. You start writing Apex? Wrong move. That's one Flow, three elements. Flow first, Apex when needed. | whoosh at start (re-hook), thud on "wrong move", pop on "Flow first" |
| `answer-like-you-built-it` | reveal | 3 / 3 | Three, the big one: answer like you've built it. Problem, fix, result. I'm Wishvesh, a Salesforce Tech Lead, and that's this channel: one real-project skill per Short. | whoosh on the wipe ("built it"), pop on "I'm Wishvesh" |
| `cta` | cta (channels) | | [warmly] Subscribe on YouTube, follow on Instagram, and let's get you hired. Salesforce simplified. Career amplified. | click on each tap |

## Audio
- **Draft voice:** ElevenLabs *Ishaan - Warm E-Learning Voice* (`khoiAaAS0HXgHQiclUe4`, Indian-English
  accent, English script), model `eleven_v4`, stability 0.5, seed 7. Library voices need a paid plan
  for API use (Starter or higher, which also gives the commercial licence).
- **Music:** "Inspiration" from FreePD.com (public domain, CC0), archived at
  <https://archive.org/details/abook-music-freepd-cc0>. Same normalised file as 003
  (`audio/music-inspiration.mp3`), volume 0.035.
- **Sound effects:** see `audio/sfx/SOURCES.txt` (Kenney CC0 + a synthesised whoosh).
- **Pacing:** `voice.maxPauseSeconds: 0.15` cuts every pause in the drafts to 0.15 s (STYLE.md), 64.0 s -> 54.9 s.
- **Mix:** mastered automatically from -18.8 to -14 LUFS, true peak -1.2 dBFS.

## Facts checked (2026-12-18)
- **SOQL limit:** synchronous Apex allows 100 SOQL queries per transaction; the 101st throws
  `System.LimitException: Too many SOQL queries: 101` - Salesforce Developer Guide, *Execution Governors
  and Limits*.
- **Data loads hit triggers in batches:** triggers process records in chunks of up to 200, and Data
  Loader's default batch size is 200, so a query inside a loop over `Trigger.new` runs once per record
  and fails past 100 records - Apex Developer Guide, *Triggers and Bulk Request Best Practices*; Data
  Loader Guide, *Configure Data Loader* (batch size).
- **The fix:** collect the Ids, query once with `WHERE Id IN :ids` into a `Map<Id, Account>`, then read
  from the Map inside the loop: one query for any batch size - Apex Developer Guide, bulk trigger
  best practices.
- **"Flow first, Apex when needed":** Salesforce's record-triggered automation decision guide recommends
  Flow for most automation and Apex for complex or high-volume logic. Presented as advice, not a rule.
- **"That's one Flow, three elements":** a record-triggered flow on Opportunity (start), a Decision
  ("Closed Won?") and a Create Records element (Task), exactly the three drawn on screen.
- The Flow canvas (Opportunity saved → Closed Won? → Create task), the Apex panel and the answer card
  are illustrations drawn in code, not a real org or project.

## Assets used
- `assets/`: none. All visuals are drawn in code (no screenshots, no org data).
- `audio/`: ElevenLabs draft voiceover per scene (`<scene-id>.mp3`, `npm run voice -- 004`), the music
  bed and `sfx/`.

## Review checklist
- [x] English only, technically accurate (facts above)
- [x] Hook in first 3 seconds (badge wall from frame 0, strike at 3.3 s, headline at 4.3 s)
- [x] 30-60 seconds (`npm run validate`: 54.9 s)
- [x] Music and SFX licences recorded (CC0)
- [x] Frames checked at the strike, slam, wipe midpoint (frame fully covered) and end card
- [ ] Voiceover recorded in your own voice (currently ElevenLabs draft, non-commercial)
- [ ] Rendered and watched once on a phone
