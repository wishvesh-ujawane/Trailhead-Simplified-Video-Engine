// Burned-in captions are generated from the script text (not speech recognition), so they are
// always spelled correctly. Word timings come from the voiceover's .align.json when it exists
// (exact), otherwise they are spread across the scene's voiceover window, weighted by word length.
// Shared with Node - imports must keep their .ts extension.
import type { Caption } from "@remotion/captions";
import type { CaptionPageRules } from "../schema/video.ts";
import type { Word } from "./meta.ts";
import { stripAudioTags, type Timeline, type TimelineScene } from "./timing.ts";

const splitWords = (text: string) => stripAudioTags(text).split(/\s+/).filter(Boolean);
const wordWeight = (word: string) => word.length + 3;
const normalizeWord = (word: string) => word.toLowerCase().replace(/[^a-z0-9]/g, "");

export const DEFAULT_CAPTION_PAGES: CaptionPageRules = { minWords: 2, maxWords: 4, maxChars: 22, breakOnPauseMs: 250 };

// Length-weighted word timings across a voiceover window (used when there is no .align.json).
export const estimateWords = (voiceover: string, voiceMs: number): Word[] => {
  const words = splitWords(voiceover);
  const total = words.reduce((n, w) => n + wordWeight(w), 0);
  let t = 0;
  return words.map((text) => {
    const duration = (voiceMs * wordWeight(text)) / total;
    const word = { text, startMs: Math.round(t), endMs: Math.round(t + duration) };
    t += duration;
    return word;
  });
};

// Frames after the voice starts at which `keyword` is spoken. Each keyword word only has to be
// the start of a spoken word ("subagent" matches "subagents"). Uses real word timings when given,
// else the same length-weighted estimate as the captions. Null when the keyword isn't spoken.
export const cueOffsetFrames = (
  voiceover: string,
  keyword: string,
  voiceDurationInFrames: number,
  timing?: { readonly words: readonly Word[] | null; readonly fps: number },
): number | null => {
  const words = splitWords(voiceover);
  const target = splitWords(keyword).map(normalizeWord).filter(Boolean);
  if (target.length === 0) return null;
  const index = words.findIndex((_, i) =>
    target.every((t, k) => normalizeWord(words[i + k] ?? "").startsWith(t)),
  );
  if (index === -1) return null;
  if (timing?.words && timing.words.length === words.length) {
    return Math.min(voiceDurationInFrames, Math.round((timing.words[index].startMs / 1000) * timing.fps));
  }
  const weights = words.map(wordWeight);
  const total = weights.reduce((a, b) => a + b, 0);
  const before = weights.slice(0, index).reduce((a, b) => a + b, 0);
  return Math.round((voiceDurationInFrames * before) / total);
};

export type CaptionToken = {
  text: string;
  // Highlight window: from this word's start until the next word starts.
  fromMs: number;
  toMs: number;
  // When the word itself ends (for pause detection and page ends).
  endMs: number;
};

export type CaptionPage = {
  sceneId: string;
  startMs: number;
  endMs: number;
  tokens: CaptionToken[];
};

// Absolute word timings for one scene, clamped to its voiceover window.
const sceneTokens = (item: TimelineScene, fps: number): CaptionToken[] => {
  const text = item.scene.voiceover;
  if (!item.voice || !text) return [];
  const startMs = (item.voice.startFrame * 1000) / fps;
  const voiceMs = (item.voice.durationInFrames * 1000) / fps;
  const words = item.voice.words ?? estimateWords(text, voiceMs);
  const clamp = (ms: number) => Math.round(startMs + Math.min(Math.max(0, ms), voiceMs));
  return words.map((w, i) => {
    const fromMs = clamp(w.startMs);
    const endMs = Math.max(fromMs + 1, clamp(w.endMs));
    const next = words[i + 1];
    return { text: w.text, fromMs, endMs, toMs: next ? Math.max(endMs, clamp(next.startMs)) : endMs };
  });
};

// One caption per word; the last word of each scene ends a page.
export const buildCaptions = (timeline: Timeline): Caption[] =>
  timeline.scenes.flatMap((item) => {
    const tokens = sceneTokens(item, timeline.fps);
    return tokens.map((t, i) => ({
      text: i === 0 ? t.text : ` ${t.text}`,
      startMs: t.fromMs,
      endMs: t.toMs,
      timestampMs: Math.round((t.fromMs + t.endMs) / 2),
      confidence: null,
      pageBreakAfter: i === tokens.length - 1,
    }));
  });

const SENTENCE_END = /[.?!…]["'”’)\]]*$/;
const CLAUSE_END = /[,;:]["'”’)\]]*$/;
const pageChars = (tokens: CaptionToken[]) => tokens.reduce((n, t, i) => n + t.text.length + (i ? 1 : 0), 0);
// A page may run this many characters over maxChars to absorb an orphan word (the box wraps).
const ORPHAN_CHAR_SLACK = 8;

// Pages shorter than minWords borrow from a neighbour in the same sentence: merge into the previous
// page when it fits, else take its last word, else take the next page's first word.
const fixShortPages = (pages: CaptionToken[][], rules: CaptionPageRules): CaptionToken[][] => {
  const out = pages.map((p) => [...p]);
  const ends = (p: CaptionToken[]) => SENTENCE_END.test(p[p.length - 1].text);
  for (let i = 0; i < out.length; i++) {
    const page = out[i];
    if (page.length >= rules.minWords) continue;
    const prev = out[i - 1];
    const next = out[i + 1];
    if (prev && !ends(prev)) {
      if (prev.length + page.length <= rules.maxWords && pageChars([...prev, ...page]) <= rules.maxChars + ORPHAN_CHAR_SLACK) {
        prev.push(...page);
        out.splice(i--, 1);
        continue;
      }
      if (prev.length > rules.minWords) {
        page.unshift(prev.pop()!);
        continue;
      }
    }
    if (next && !ends(page) && next.length > rules.minWords) page.push(next.shift()!);
  }
  return out;
};

// Pages of minWords-maxWords words (STYLE.md §2). A page ends at a sentence end, at a clause end or a
// pause once it has minWords, at maxWords or maxChars, and always at the end of a scene.
export const buildCaptionPages = (timeline: Timeline, rules: CaptionPageRules = DEFAULT_CAPTION_PAGES): CaptionPage[] => {
  const pages: CaptionPage[] = [];
  for (const item of timeline.scenes) {
    const tokens = sceneTokens(item, timeline.fps);
    const scenePages: CaptionToken[][] = [];
    let page: CaptionToken[] = [];
    const flush = () => {
      if (!page.length) return;
      scenePages.push(page);
      page = [];
    };
    tokens.forEach((token, i) => {
      if (page.length && pageChars([...page, token]) > rules.maxChars) flush();
      page.push(token);
      const next = tokens[i + 1];
      const pause = next ? next.fromMs - token.endMs : 0;
      const enough = page.length >= rules.minWords;
      if (SENTENCE_END.test(token.text) || (enough && (CLAUSE_END.test(token.text) || pause >= rules.breakOnPauseMs))) {
        flush();
      } else if (page.length >= rules.maxWords) {
        // Don't strand a sentence's last word on its own page: hand it this page's last word.
        const orphan = next && (SENTENCE_END.test(next.text) || i + 1 === tokens.length - 1);
        if (orphan && page.length > rules.minWords) {
          const carry = page.pop()!;
          flush();
          page.push(carry);
        } else {
          flush();
        }
      }
    });
    flush();
    for (const p of fixShortPages(scenePages, rules)) {
      pages.push({ sceneId: item.scene.id, startMs: p[0].fromMs, endMs: p[p.length - 1].endMs, tokens: p });
    }
  }
  return pages;
};

// One SRT cue per caption page (for YouTube/Instagram caption uploads).
export const captionPagesToSrtLines = (pages: CaptionPage[]): Caption[][] =>
  pages.map((page) =>
    page.tokens.map((token, i) => ({
      text: i === 0 ? token.text : ` ${token.text}`,
      startMs: i === 0 ? page.startMs : token.fromMs,
      endMs: i === page.tokens.length - 1 ? page.endMs : token.toMs,
      timestampMs: null,
      confidence: null,
    })),
  );
