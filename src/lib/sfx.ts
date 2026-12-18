// Places each scene's sound effects on the video timeline.
// Shared with Node - imports must keep their .ts extension.
import { cueOffsetFrames } from "./captions.ts";
import type { Timeline } from "./timing.ts";

export type SfxEvent = {
  sceneId: string;
  file: string;
  frame: number;
  volume: number;
};

export const buildSfxEvents = (timeline: Timeline): SfxEvent[] =>
  timeline.scenes.flatMap((item) =>
    item.scene.sfx.map((sfx): SfxEvent => {
      let offset = Math.round((sfx.atSeconds ?? 0) * timeline.fps);
      if (sfx.cue && item.scene.voiceover && item.voice) {
        const spoken = cueOffsetFrames(item.scene.voiceover, sfx.cue, item.voice.durationInFrames, {
          words: item.voice.words,
          fps: timeline.fps,
        });
        if (spoken !== null) offset = item.voice.startFrame - item.from + spoken;
      }
      return {
        sceneId: item.scene.id,
        file: sfx.file,
        frame: item.from + Math.min(Math.max(0, offset), item.durationInFrames - 1),
        volume: sfx.volume,
      };
    }),
  );
