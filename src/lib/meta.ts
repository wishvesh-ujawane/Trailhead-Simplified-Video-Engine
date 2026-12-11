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

export type VideoMeta = {
  slug: string;
  audio: Record<string, AudioClip>;
  music: AudioClip | null;
  code: Record<string, HighlightedCode>;
};

export const emptyMeta = (slug: string): VideoMeta => ({
  slug,
  audio: {},
  music: null,
  code: {},
});

export const mediaPath = (slug: string, ...parts: string[]) =>
  ["media", slug, ...parts].join("/");
