import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { afterAll, describe, expect, it } from "vitest";
import {
  alignHeardWords,
  applyEditsToWords,
  buildSpokenText,
  captionWords,
  planPauses,
  planTempo,
  remapMs,
  snapToSilences,
  wordsFromAlignment,
  type CharAlignment,
} from "../src/lib/alignment.ts";
import { buildCaptionPages, cueOffsetFrames } from "../src/lib/captions.ts";
import { emptyMeta, type Word } from "../src/lib/meta.ts";
import { buildTimeline } from "../src/lib/timing.ts";
import { parseProject, parseVideo, resolveVideoInput } from "../src/schema/project.ts";
import { paceSchema, videoSchema } from "../src/schema/video.ts";
import { budgetCheck } from "../engine/budget.ts";
import { applyTimeEdits, silentRuns } from "../engine/pauses.ts";
import { VIDEOS_DIR } from "../engine/paths.ts";
import { effectivePace, generateVoiceovers, voiceHash } from "../engine/voice.ts";
import { loadVideo } from "../engine/videos.ts";

const pace = paceSchema.parse({});

// Character timings for `text`: every character lasts 50 ms, spaces included.
const fakeAlignment = (text: string, offsetMs = 0): CharAlignment => ({
  characters: [...text],
  character_start_times_seconds: [...text].map((_, i) => (offsetMs + i * 50) / 1000),
  character_end_times_seconds: [...text].map((_, i) => (offsetMs + (i + 1) * 50) / 1000),
});

describe("buildSpokenText", () => {
  it("applies the lexicon per word, keeps tags out of caption words and maps each word to its spoken range", () => {
    const voiceover = "[excited] SOQL, in loops? Use Trigger.oldMap and Lightning Web Components.";
    const spoken = buildSpokenText(voiceover, { SOQL: "sock-el", "Lightning Web Components": "L W C" });
    expect(spoken.text).toBe("[excited] sock-el, in loops? Use Trigger.oldMap and L W C.");
    const words = captionWords(voiceover);
    expect(spoken.ranges).toHaveLength(words.length);
    expect(spoken.text.slice(...spoken.ranges[0])).toBe("sock-el,");
    // The three caption words of the phrase share its spoken range, in order.
    const [a, b, c] = spoken.ranges.slice(-3);
    expect([a[0], c[1]]).toEqual([spoken.text.indexOf("L W C."), spoken.text.length]);
    expect(a[1]).toBe(b[0]);
  });
});

describe("wordsFromAlignment", () => {
  const voiceover = "[warmly] Query one hundred and one fails.";
  const spoken = buildSpokenText(voiceover, {});

  it("times every caption word from its characters", () => {
    const words = wordsFromAlignment(spoken, captionWords(voiceover), fakeAlignment(spoken.text))!;
    expect(words.map((w) => w.text)).toEqual(["Query", "one", "hundred", "and", "one", "fails."]);
    const start = spoken.text.indexOf("Query");
    expect(words[0]).toEqual({ text: "Query", startMs: start * 50, endMs: (start + 5) * 50 });
  });

  it("resyncs small differences and rejects alignments of another text", () => {
    const nearly = fakeAlignment(spoken.text.replace("hundred", "hundrad"));
    expect(wordsFromAlignment(spoken, captionWords(voiceover), nearly)).toBeNull();
    const extraSpace = fakeAlignment(spoken.text.replace("one fails", "one  fails"));
    expect(wordsFromAlignment(spoken, captionWords(voiceover), extraSpace)?.[5].text).toBe("fails.");
    expect(wordsFromAlignment(spoken, captionWords(voiceover), fakeAlignment("Something else entirely."))).toBeNull();
  });

  it("ends a word at its last letter when the pause sits in its punctuation", () => {
    const text = "Ruko, phir dekho.";
    const s = buildSpokenText(text, {});
    const align = fakeAlignment(s.text);
    const comma = s.text.indexOf(",");
    // ElevenLabs gives the comma the whole 400 ms pause.
    align.character_end_times_seconds[comma] += 0.4;
    for (let i = comma + 1; i < s.text.length; i++) {
      align.character_start_times_seconds[i] += 0.4;
      align.character_end_times_seconds[i] += 0.4;
    }
    const [ruko, phir] = wordsFromAlignment(s, captionWords(text), align)!;
    expect(ruko.endMs).toBe(comma * 50);
    expect(phir.startMs - ruko.endMs).toBe(500);
  });
});

describe("silences", () => {
  it("detects silent runs and snaps word edges to them", () => {
    const rate = 1000;
    const tone = (s: number) => Array.from({ length: s * rate }, (_, i) => (i % 2 ? 0.5 : -0.5));
    const quiet = (s: number) => Array.from({ length: s * rate }, () => 0);
    const runs = silentRuns(Float32Array.from([...quiet(0.1), ...tone(0.6), ...quiet(0.5), ...tone(0.4), ...quiet(0.05)]), rate);
    expect(runs).toEqual([[0, 100], [700, 1200]]);

    // Timings 150 ms late at the pause, as TTS or Whisper often are.
    const words = [w("Ruko.", 120, 850), w("Phir", 1350, 1600)];
    const snapped = snapToSilences(words, runs);
    expect(snapped).toEqual([w("Ruko.", 100, 700), w("Phir", 1200, 1600)]);
    // No silence between two words: untouched.
    expect(snapToSilences([w("a", 0, 300), w("b", 300, 600)], [[2000, 2500]])).toEqual([w("a", 0, 300), w("b", 300, 600)]);
  });
});

const w = (text: string, startMs: number, endMs: number): Word => ({ text, startMs, endMs });

describe("pause shaping", () => {
  it("sets sentence pauses, trims long pauses, trims lead and tail, and keeps word timings in step with the audio", () => {
    const words = [w("Fix", 400, 700), w("it.", 700, 1000), w("Then", 1100, 1400), w("wait", 1400, 1700), w("here", 3700, 4000)];
    const edits = planPauses(words, 5000, pace);
    expect(edits.map((e) => e.reason)).toEqual(["lead", "sentence-pause", "trim-pause", "tail"]);
    const shaped = applyEditsToWords(words, edits);
    expect(shaped[0].startMs).toBe(60);
    expect(shaped[2].startMs - shaped[1].endMs).toBe(450);
    expect(shaped[4].startMs - shaped[3].endMs).toBe(700);

    // The audio edit moves a sample exactly as remapMs moves a time.
    const rate = 1000;
    const samples = new Float32Array(5000);
    samples[3700] = 1; // the onset of "here"
    const out = applyTimeEdits(samples, rate, edits);
    expect(out.length).toBe(shaped[4].endMs + 120);
    expect(out.indexOf(1)).toBe(remapMs(3700, edits));
    // A cut that runs past the end (decoded audio shorter than the reported duration) is clamped.
    expect(applyTimeEdits(samples, rate, [{ atMs: 4500, deltaMs: -2000, reason: "tail" }]).length).toBe(4500);
  });

  it("corrects tempo by at most 10% and leaves short clips alone", () => {
    const slow = Array.from({ length: 20 }, (_, i) => w(`w${i}`, i * 600, i * 600 + 550)); // about 100 wpm
    const tempo = planTempo(slow, 12000, pace);
    expect(tempo).toBe(1.1);
    expect(planTempo(slow.slice(0, 5), 3000, pace)).toBe(1);
  });
});

describe("alignHeardWords", () => {
  it("takes timings from matching heard words and spreads missing words between neighbours", () => {
    const script = ["SOQL", "inside", "a", "loop", "fails."];
    const heard = [w("sock", 0, 300), w("el", 300, 500), w("inside", 600, 900), w("loop", 1200, 1500), w("fails", 1500, 1900)];
    const words = alignHeardWords(script, heard);
    expect(words.map((x) => x.text)).toEqual(script);
    expect(words[1]).toEqual(w("inside", 600, 900));
    expect(words[3]).toEqual(w("loop", 1200, 1500));
    expect(words[2].startMs).toBe(900);
    expect(words[4].endMs).toBe(1900);
  });
});

describe("captions with word timings", () => {
  const spec = videoSchema.parse({
    title: "T",
    scenes: [{ type: "hook", id: "a", headline: "x", voiceover: "SOQL in loops fails. Move the query out, then use a Map." }],
  });
  const timings = [w("SOQL", 0, 400), w("in", 400, 500), w("loops", 500, 900), w("fails.", 900, 1300), w("Move", 1800, 2000),
    w("the", 2000, 2100), w("query", 2100, 2400), w("out,", 2400, 2700), w("then", 2900, 3100), w("use", 3100, 3300), w("a", 3300, 3400), w("Map.", 3400, 3800)];
  const meta = emptyMeta("t");
  meta.audio.a = { src: "media/t/audio/a.mp3", durationInSeconds: 4 };
  meta.words.a = timings;
  const timeline = buildTimeline(spec, meta);
  const voiceStartMs = (timeline.scenes[0].voice!.startFrame * 1000) / 30;

  it("uses the real timings and pages 2-4 words, breaking at sentence and clause ends", () => {
    const pages = buildCaptionPages(timeline);
    expect(pages.map((p) => p.tokens.map((t) => t.text).join(" "))).toEqual([
      "SOQL in loops fails.",
      "Move the query out,",
      "then use a Map.",
    ]);
    expect(pages[1].startMs).toBe(Math.round(voiceStartMs + 1800));
    expect(pages[1].tokens[0].toMs).toBe(Math.round(voiceStartMs + 2000));
  });

  it("never leaves a sentence's last word alone on a page", () => {
    const v = videoSchema.parse({ title: "T", scenes: [{ type: "hook", id: "a", headline: "x", voiceover: "Job ID se monitor karo. Job ke baad agla job chain karo." }] });
    const pages = buildCaptionPages(buildTimeline(v, emptyMeta("t")));
    expect(pages.map((p) => p.tokens.map((t) => t.text).join(" "))).toEqual(["Job ID se", "monitor karo.", "Job ke baad agla", "job chain karo."]);
    expect(pages.every((p) => p.tokens.length >= 2)).toBe(true);
  });

  it("puts cues on the real word time", () => {
    const voice = timeline.scenes[0].voice!;
    expect(cueOffsetFrames(spec.scenes[0].voiceover!, "query", voice.durationInFrames, { words: voice.words, fps: 30 })).toBe(63);
  });

  it("ignores timings that no longer match the voiceover", () => {
    const stale = { ...meta, words: { a: timings.slice(1) } };
    expect(buildTimeline(spec, stale).scenes[0].voice!.words).toBeNull();
  });
});

describe("project defaults", () => {
  const project = parseProject({
    language: "hi-Latn",
    voice: { provider: "elevenlabs", elevenlabs: { voiceId: "default", model: "eleven_v4", languageCode: "hi" } },
    lexicon: { SOQL: "sock-el" },
    pace: { sentencePauseSeconds: 0.5 },
  });
  if (!project.success) throw project.error;
  const scenes = [{ type: "cta", id: "cta" }];

  it("fills language, voice, lexicon and pace; video values win", () => {
    const merged = parseVideo({ title: "T", scenes, voice: { lexicon: { SOQL: "soql" }, elevenlabs: { stability: 0.3 } } }, project.data);
    if (!merged.success) throw merged.error;
    expect(merged.data.language).toBe("hi-Latn");
    expect(merged.data.voice.elevenlabs).toMatchObject({ voiceId: "default", languageCode: "hi", stability: 0.3 });
    expect(merged.data.voice.lexicon).toEqual({ SOQL: "soql" });
    expect(merged.data.pace.sentencePauseSeconds).toBe(0.5);
  });

  it("keeps a video's own ElevenLabs voice and English setting untouched", () => {
    const own = resolveVideoInput({ title: "T", language: "en", scenes, voice: { elevenlabs: { voiceId: "mine" } } }, project.data) as {
      language: string;
      voice: { elevenlabs: Record<string, unknown> };
    };
    expect(own.language).toBe("en");
    expect(own.voice.elevenlabs).toEqual({ voiceId: "mine" });
  });

  it("rejects Devanagari text", () => {
    const hindi = parseVideo({ title: "T", scenes: [{ type: "cta", id: "cta", voiceover: "नमस्ते" }] }, project.data);
    expect(hindi.success).toBe(false);
  });
});

describe("budgetCheck", () => {
  it("counts only this month's pay-per-use spend against the cap minus the ElevenLabs plan", () => {
    const ledger = {
      entries: [
        { at: "2026-12-02T10:00:00Z", service: "anthropic" as const, units: 1, unit: "tokens" as const, usd: 3 },
        { at: "2026-11-30T10:00:00Z", service: "anthropic" as const, units: 1, unit: "tokens" as const, usd: 50 },
      ],
    };
    const budget = { monthlyUsd: 10, elevenlabsPlanUsd: 6 };
    expect(budgetCheck(ledger, budget, 1, "2026-12")).toMatchObject({ ok: true, remaining: 1 });
    expect(budgetCheck(ledger, budget, 1.5, "2026-12").ok).toBe(false);
  });
});

describe("generateVoiceovers (dry run)", () => {
  const slug = "990-vitest-voice-cache";
  const dir = path.join(VIDEOS_DIR, slug);
  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it("keeps recordings and up-to-date drafts, and plans only changed scenes", async () => {
    mkdirSync(path.join(dir, "audio"), { recursive: true });
    writeFileSync(
      path.join(dir, "video.json"),
      JSON.stringify({
        title: "Cache test",
        language: "en",
        voice: { provider: "elevenlabs", elevenlabs: { voiceId: "v", model: "eleven_v4" } },
        scenes: [
          { type: "hook", id: "recorded", headline: "x", voiceover: "My own voice." },
          { type: "hook", id: "current", headline: "x", voiceover: "Already generated." },
          { type: "hook", id: "changed", headline: "x", voiceover: "New words here." },
        ],
      }),
    );
    for (const id of ["recorded", "current", "changed"]) writeFileSync(path.join(dir, "audio", `${id}.mp3`), `audio-${id}`);
    const spec = loadVideo(slug).spec!;
    const hash = (text: string) => voiceHash(buildSpokenText(text, spec.voice.lexicon).text, spec.voice, effectivePace(spec.pace, undefined));
    writeFileSync(
      path.join(dir, "audio", ".tts.json"),
      JSON.stringify({
        current: { hash: hash("Already generated."), size: "audio-current".length, file: "current.mp3", version: 2 },
        changed: { hash: hash("Old words."), size: "audio-changed".length, file: "changed.mp3", version: 2 },
      }),
    );
    const result = await generateVoiceovers(slug, { dryRun: true });
    expect(result.planned).toEqual(["changed"]);
    expect(result.kept).toEqual(["recorded (recorded audio kept)", "current (up to date)"]);

    // A pronunciation fix on one scene re-voices only that scene.
    const raw = JSON.parse(readFileSync(path.join(dir, "video.json"), "utf8"));
    raw.scenes[1].lexicon = { generated: "jenerated" };
    writeFileSync(path.join(dir, "video.json"), JSON.stringify(raw));
    expect((await generateVoiceovers(slug, { dryRun: true })).planned).toEqual(["current", "changed"]);
  });
});
