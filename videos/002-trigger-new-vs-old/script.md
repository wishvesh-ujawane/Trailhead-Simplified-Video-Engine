# Trigger.new vs Trigger.old - interview question

> Source notes for this video. The engine renders `video.json`; this file is for humans.

## Goal
- The viewer can explain the difference between `Trigger.new` and `Trigger.old` in an interview.

## Facts checked
- `Trigger.new`: new versions of the sObject records; available in insert, update and undelete triggers; records can be modified only in `before` triggers.
- `Trigger.old`: old versions of the sObject records; available in update and delete triggers; always read-only.
- `Trigger.oldMap`: map of IDs to old versions; available in update and delete triggers.

## Sources / references
- Apex Developer Guide: Trigger Context Variables.

## Assets used
- `assets/`: none.
- `audio/`: one voiceover file per scene id (`hook`, `question`, `example`, `availability`, `cta`).

## Review checklist
- [ ] English only, technically accurate
- [ ] Hook in first 3 seconds
- [ ] 30-60 seconds (`npm run validate`)
- [ ] Voiceover recorded or generated (`npm run voice`)
- [ ] Rendered and watched once on a phone
