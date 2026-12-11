// Burned-in captions are generated from the script text (not speech recognition),
// so they are always spelled correctly. Word timings are spread across each
// scene's voiceover window, weighted by word length.
// Shared with Node - imports must keep their .ts extension.
import {
  createTikTokStyleCaptions,
  type Caption,
  type TikTokPage,
} from "@remotion/captions";
import type { Timeline } from "./timing.ts";

export const buildCaptions = (timeline: Timeline): Caption[] => {
  const captions: Caption[] = [];
  const msPerFrame = 1000 / timeline.fps;

  for (const item of timeline.scenes) {
    const text = item.scene.voiceover;
    if (!item.voice || !text) continue;

    const words = text.trim().split(/\s+/).filter(Boolean);
    const weights = words.map((w) => w.length + 3);
    const totalWeight = weights.reduce((a, b) => a + b, 0);
    const startMs = item.voice.startFrame * msPerFrame;
    const voiceMs = item.voice.durationInFrames * msPerFrame;

    let t = startMs;
    words.forEach((word, i) => {
      const duration = (voiceMs * weights[i]) / totalWeight;
      captions.push({
        text: i === 0 ? word : ` ${word}`,
        startMs: Math.round(t),
        endMs: Math.round(t + duration),
        timestampMs: Math.round(t + duration / 2),
        confidence: null,
        // Never let a caption page run across two scenes.
        pageBreakAfter: i === words.length - 1,
      });
      t += duration;
    });
  }

  return captions;
};

export const buildCaptionPages = (timeline: Timeline): TikTokPage[] =>
  createTikTokStyleCaptions({
    captions: buildCaptions(timeline),
    combineTokensWithinMilliseconds: 1400,
  }).pages;

// One SRT cue per caption page (for YouTube/Instagram caption uploads).
export const captionPagesToSrtLines = (pages: TikTokPage[]): Caption[][] =>
  pages.map((page) =>
    page.tokens.map((token) => ({
      text: token.text,
      startMs: token.fromMs,
      endMs: token.toMs,
      timestampMs: null,
      confidence: null,
    })),
  );
