import { describe, expect, it } from "vitest";
import { buildCaptionPages, buildCaptions } from "../src/lib/captions.ts";
import { emptyMeta } from "../src/lib/meta.ts";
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
});

describe("applyLexicon", () => {
  it("replaces whole words only", () => {
    const lex = { "Trigger.old": "Trigger dot old", SOQL: "sock-el" };
    expect(applyLexicon("Use Trigger.old and Trigger.oldMap with SOQL.", lex)).toBe(
      "Use Trigger dot old and Trigger.oldMap with sock-el.",
    );
  });
});
