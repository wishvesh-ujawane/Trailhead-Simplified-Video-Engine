// Data produced by `npm run sync` (engine/sync.ts) and consumed by the composition.
// Shared with Node - no React/Remotion imports.

export type CodeToken = {
  content: string;
  color: string;
  bold?: boolean;
  italic?: boolean;
};

export type HighlightedCode = {
  // Source the tokens were generated from. If the JSON changed since the last
  // sync, the composition falls back to plain (unhighlighted) code.
  code: string;
  lines: CodeToken[][];
};

export type AudioClip = {
  // Path relative to public/ (use with staticFile()).
  src: string;
  durationInSeconds: number;
};

// One caption word with its timing inside the scene's voiceover clip (ms from the clip start).
export type Word = {
  text: string;
  startMs: number;
  endMs: number;
};

export type WordSource = "elevenlabs" | "whisper";

export type VideoMeta = {
  slug: string;
  audio: Record<string, AudioClip>;
  music: AudioClip | null;
  code: Record<string, HighlightedCode>;
  // Real word timings per scene (from audio/<scene-id>.align.json); scenes without them use the estimator.
  words: Record<string, Word[]>;
  wordSource: Record<string, WordSource>;
};

export const emptyMeta = (slug: string): VideoMeta => ({
  slug,
  audio: {},
  music: null,
  code: {},
  words: {},
  wordSource: {},
});

export const mediaPath = (slug: string, ...parts: string[]) =>
  ["media", slug, ...parts].join("/");
