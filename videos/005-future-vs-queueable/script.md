# Future vs Queueable: kab kya use karein?

> First Hinglish video and the Phase 1 test video (word-timed voice, karaoke captions, pace shaping).
> The engine renders `video.json`; this file is for humans.

## Goal
- After 50 seconds the viewer knows the three things Queueable has that `@future` lacks, and that
  Salesforce now recommends Queueable for new async code.

## Structure
Hook (question) → compare (`@future` vs Queueable) → code (6-line Queueable) → rule (Salesforce recommends
Queueable) → CTA (Subscribe / Follow).

## Facts checked (2026-12-18)

| Claim in the video | Source | Verified |
|---|---|---|
| Future methods take only primitive parameters (or arrays/collections of primitives); no sObjects | [Apex Developer Guide: Future Methods](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_invoking_future_methods.htm) | [x] |
| Queueable classes can hold non-primitive member variables (sObjects, custom types) | [Apex Developer Guide: Queueable Apex](https://developer.salesforce.com/docs/atlas.en-us.apexcode.meta/apexcode/apex_queueing_jobs.htm) | [x] |
| `System.enqueueJob` returns a job ID (the AsyncApexJob record) to monitor the job | Queueable Apex page | [x] |
| A running Queueable job can enqueue (chain) another job; a future method can't call another future method | Queueable Apex page; Future Methods page | [x] |
| "Salesforce now recommends that you use Queueable Apex instead of Apex future methods" | Both pages (callout boxes) | [x] |
| Queueable = class implementing `Queueable` with `execute(QueueableContext)` | Queueable Apex page (example) | [x] |

"Job ID nahi milta" refers to `@future` returning `void` (the method must return void), so there is no ID to
track the call.

## Assets and audio
- Voice: ElevenLabs **Viraj** (`eleven_v4`, channel default in `project.json`), generated with word timings and
  pace shaping (`npm run voice -- 005`).
- Music: "Inspiration" from FreePD.com (public domain, CC0), archived at
  <https://archive.org/details/abook-music-freepd-cc0>. Same normalised file as 003/004, volume 0.035.
- Sound effects: see `audio/sfx/SOURCES.txt` (Kenney CC0 + a synthesised whoosh).
- No screenshots or org data: the code is a generic example written for this video.

## Review checklist
- [x] Hinglish in Roman script (tech terms in English spelling), technically accurate
- [x] Hook in first 3 seconds ("Future ya Queueable?" spoken and on screen from 0 s)
- [x] 30-60 seconds (47.9 s)
- [ ] Voiceover generated (`npm run voice`); 130-150 wpm. **Measured 150-164 wpm**: Viraj speaks about
      170 wpm and the tempo correction is capped at -10% (see WORKFLOW open items)
- [x] Captions on the spoken word: caption word edges within a median 14 ms of the real pauses in the audio;
      sentence pauses 430-460 ms; loudness -14.1 LUFS / -1.2 dBTP
- [ ] Rendered and watched once on a phone
