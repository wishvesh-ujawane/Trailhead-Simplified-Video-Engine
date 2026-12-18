import { describe, expect, it } from "vitest";
import { buildCaptionPages, buildCaptions, cueOffsetFrames } from "../src/lib/captions.ts";
import { emptyMeta } from "../src/lib/meta.ts";
import { buildSfxEvents } from "../src/lib/sfx.ts";
import {
  buildTimeline,
  estimateSpeechSeconds,
  MIN_SCENE_SECONDS,
  SCENE_TAIL_SECONDS,
  VOICE_DELAY_SECONDS,
} from "../src/lib/timing.ts";
import { videoSchema, type VideoInput } from "../src/schema/video.ts";
import { applyLexicon } from "../engine/voice.ts";

const spec = (input: Partial<VideoInput> = {}) =>
  videoSchema.parse({
    title: "Test",
    scenes: [
      { type: "hook", id: "hook", headline: "Flow or Apex?", voiceover: "Flow or Apex? Decide now." },
      { type: "cta", id: "cta" },
    ],
    ...input,
  });

describe("videoSchema", () => {
  it("applies defaults", () => {
    const v = spec();
    expect(v.fps).toBe(30);
    expect(v.language).toBe("en");
    expect(v.captions).toBe(true);
    expect(v.voice.name).toBe("Microsoft Zira Desktop");
  });

  it("rejects duplicate scene ids and non-English language", () => {
    const dup = videoSchema.safeParse({
      title: "T",
      scenes: [
        { type: "cta", id: "a" },
        { type: "cta", id: "a" },
      ],
    });
    expect(dup.success).toBe(false);
    expect(videoSchema.safeParse({ title: "T", language: "hi", scenes: [{ type: "cta", id: "a" }] }).success).toBe(false);
  });

  it("rejects highlight lines beyond the code", () => {
    const result = videoSchema.safeParse({
      title: "T",
      scenes: [{ type: "code", id: "c", code: "a\nb", highlightLines: [3] }],
    });
    expect(result.success).toBe(false);
  });
});

describe("buildTimeline", () => {
  it("sizes voiced scenes from real audio, unvoiced from defaults", () => {
    const meta = emptyMeta("t");
    meta.audio.hook = { src: "media/t/audio/hook.wav", durationInSeconds: 4 };
    const t = buildTimeline(spec(), meta);

    expect(t.scenes[0].durationInFrames).toBe(Math.round((VOICE_DELAY_SECONDS + 4 + SCENE_TAIL_SECONDS) * 30));
    expect(t.scenes[0].voice).toMatchObject({ source: "audio", startFrame: 9, durationInFrames: 120 });
    expect(t.scenes[1].from).toBe(t.scenes[0].durationInFrames);
    expect(t.scenes[1].voice).toBeNull();
    expect(t.durationInFrames).toBe(t.scenes[0].durationInFrames + t.scenes[1].durationInFrames);
  });

  it("estimates speech without audio and honours explicit durations", () => {
    const v = spec({
      scenes: [
        { type: "hook", id: "a", headline: "x", voiceover: "one two three four five" },
        { type: "hook", id: "b", headline: "x", durationInSeconds: 1 },
      ],
    });
    const t = buildTimeline(v, emptyMeta("t"));
    expect(t.scenes[0].voice?.source).toBe("estimate");
    expect(t.scenes[0].durationInFrames).toBe(
      Math.round((VOICE_DELAY_SECONDS + estimateSpeechSeconds("one two three four five") + SCENE_TAIL_SECONDS) * 30),
    );
    expect(t.scenes[1].durationInFrames).toBe(MIN_SCENE_SECONDS * 30);
  });
});

describe("captions", () => {
  it("covers each voiceover window and never spans scenes", () => {
    const v = spec({
      scenes: [
        { type: "hook", id: "a", headline: "x", voiceover: "First scene words here." },
        { type: "hook", id: "b", headline: "x", voiceover: "Second scene." },
      ],
    });
    const t = buildTimeline(v, emptyMeta("t"));
    const caps = buildCaptions(t);
    const msPerFrame = 1000 / 30;

    expect(caps.map((c) => c.text.trim())).toEqual(["First", "scene", "words", "here.", "Second", "scene."]);
    expect(caps[0].startMs).toBe(Math.round(t.scenes[0].voice!.startFrame * msPerFrame));
    expect(caps[3].endMs).toBeCloseTo(
      (t.scenes[0].voice!.startFrame + t.scenes[0].voice!.durationInFrames) * msPerFrame,
      -1,
    );
    expect(caps[3].pageBreakAfter).toBe(true);

    const pages = buildCaptionPages(t);
    expect(pages.some((p) => p.text.includes("here.") && p.text.includes("Second"))).toBe(false);
  });

  it("finds when a cue word is spoken, matching caption word timing", () => {
    // Weights are word length + 3: "Every"=8, "agent"=8, "has"=6, "three"=8, "subagents."=13 (total 43).
    const text = "Every agent has three subagents.";
    expect(cueOffsetFrames(text, "Every", 430)).toBe(0);
    expect(cueOffsetFrames(text, "Subagent", 430)).toBe(300);
    expect(cueOffsetFrames(text, "has three", 430)).toBe(160);
    expect(cueOffsetFrames(text, "actions", 430)).toBeNull();
  });

  it("never captions or times ElevenLabs audio tags", () => {
    const v = spec({
      scenes: [{ type: "hook", id: "a", headline: "x", voiceover: "[excited] Agents get the work [pause] done." }],
    });
    const caps = buildCaptions(buildTimeline(v, emptyMeta("t")));
    expect(caps.map((c) => c.text.trim())).toEqual(["Agents", "get", "the", "work", "done."]);
    expect(estimateSpeechSeconds("[excited] Agents get the work [pause] done.")).toBe(estimateSpeechSeconds("Agents get the work done."));
  });
});

describe("buildSfxEvents", () => {
  it("places sounds on their cue word, or at atSeconds after the scene start", () => {
    const v = spec({
      scenes: [
        { type: "hook", id: "a", headline: "x", durationInSeconds: 2 },
        {
          type: "hook",
          id: "b",
          headline: "x",
          voiceover: "Every agent has three subagents.",
          sfx: [{ file: "sfx/pop.wav", cue: "subagents" }, { file: "sfx/whoosh.wav", atSeconds: 1 }, { file: "sfx/x.wav", cue: "missing" }],
        },
      ],
    });
    const meta = emptyMeta("t");
    meta.audio.b = { src: "media/t/audio/b.wav", durationInSeconds: 4.3 };
    const t = buildTimeline(v, meta);
    const b = t.scenes[1];
    const [pop, whoosh, missing] = buildSfxEvents(t);

    expect(pop).toMatchObject({ sceneId: "b", file: "sfx/pop.wav", volume: 0.5 });
    expect(pop.frame).toBe(b.voice!.startFrame + cueOffsetFrames("Every agent has three subagents.", "subagents", b.voice!.durationInFrames)!);
    expect(whoosh.frame).toBe(b.from + 30);
    expect(missing.frame).toBe(b.from);
  });
});

describe("applyLexicon", () => {
  it("replaces whole words only", () => {
    const lex = { "Trigger.old": "Trigger dot old", SOQL: "sock-el" };
    expect(applyLexicon("Use Trigger.old and Trigger.oldMap with SOQL.", lex)).toBe(
      "Use Trigger dot old and Trigger.oldMap with sock-el.",
    );
  });
});
