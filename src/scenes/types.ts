import { cueOffsetFrames } from "../lib/captions";
import type { Scene, SceneType } from "../schema/video";
import type { VideoMeta, Word } from "../lib/meta";

// Voiceover window inside the scene (frames relative to the scene start).
export type SceneVoice = {
  readonly startFrame: number;
  readonly durationInFrames: number;
  // Real word timings (ms from the voice start) when the clip has a matching .align.json.
  readonly words: readonly Word[] | null;
  readonly fps: number;
};

export type SceneProps<T extends SceneType> = {
  readonly scene: Extract<Scene, { type: T }>;
  readonly durationInFrames: number;
  readonly voice: SceneVoice | null;
  readonly slug: string;
  readonly meta: VideoMeta;
};

// Spread `count` reveals evenly across the first `share` of a scene.
export const revealSchedule = (
  count: number,
  durationInFrames: number,
  start = 12,
  share = 0.65,
) => {
  const step = Math.max(8, Math.floor((durationInFrames * share - start) / Math.max(1, count)));
  return Array.from({ length: count }, (_, i) => start + i * step);
};

// Scene frame at which `keyword` is spoken in the voiceover, else `fallback`.
export const cueFrame = (
  voiceover: string | undefined,
  voice: SceneVoice | null,
  keyword: string | undefined,
  fallback: number,
) => {
  if (!voiceover || !voice || !keyword) return fallback;
  const offset = cueOffsetFrames(voiceover, keyword, voice.durationInFrames, voice);
  return offset === null ? fallback : voice.startFrame + offset;
};
