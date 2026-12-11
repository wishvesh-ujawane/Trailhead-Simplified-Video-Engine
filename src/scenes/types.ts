import type { Scene, SceneType } from "../schema/video";
import type { VideoMeta } from "../lib/meta";

export type SceneProps<T extends SceneType> = {
  readonly scene: Extract<Scene, { type: T }>;
  readonly durationInFrames: number;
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
