// Burned-in captions are generated from the script text (not speech recognition),
// so they are always spelled correctly. Word timings are spread across each
// scene's voiceover window, weighted by word length.
// Shared with Node - imports must keep their .ts extension.
import {
  createTikTokStyleCaptions,
  type Caption,
  type TikTokPage,
} from "@remotion/captions";
import { stripAudioTags, type Timeline } from "./timing.ts";

const splitWords = (text: string) => stripAudioTags(text).split(/\s+/).filter(Boolean);
const wordWeight = (word: string) => word.length + 3;
const normalizeWord = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, "");

// Frames after the voice starts at which `keyword` is spoken, using the same
// length-weighted word timing as the captions. Each keyword word only has to be the
// start of a spoken word ("subagent" matches "subagents"). Null when not found.
export const cueOffsetFrames = (
  voiceover: string,
  keyword: string,
  voiceDurationInFrames: number,
): number | null => {
  const words = splitWords(voiceover);
  const target = splitWords(keyword).map(normalizeWord).filter(Boolean);
  if (target.length === 0) return null;
  const index = words.findIndex((_, i) =>
    target.every((t, k) => normalizeWord(words[i + k] ?? "").startsWith(t)),
  );
  if (index === -1) return null;
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  const before = weights.slice(0, index).reduce((a, b) => a + b, 0);
  return Math.round((voiceDurationInFrames * before) / total);
};

export const buildCaptions = (timeline: Timeline): Caption[] => {
  const captions: Caption[] = [];
  const msPerFrame = 1000 / timeline.fps;

  for (const item of timeline.scenes) {
    const text = item.scene.voiceover;
    if (!item.voice || !text) continue;

    const words = splitWords(text);
    const weights = words.map(wordWeight);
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
