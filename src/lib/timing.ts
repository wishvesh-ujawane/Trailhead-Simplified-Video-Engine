// Turns a video spec + synced media into a frame-accurate timeline.
// Shared with Node - imports must keep their .ts extension.
import type { Scene, VideoSpec } from "../schema/video.ts";
import type { VideoMeta, Word } from "./meta.ts";

export const WORDS_PER_MINUTE = 150;
export const VOICE_DELAY_SECONDS = 0.3;
export const SCENE_TAIL_SECONDS = 0.6;
export const MIN_SCENE_SECONDS = 2;
export const TARGET_MIN_SECONDS = 30;
export const TARGET_MAX_SECONDS = 60;

// ElevenLabs audio tags such as [excited] or [whispers] direct the delivery but are not spoken,
// so they never reach captions, word counts or offline TTS.
export const stripAudioTags = (text: string) =>
  text.replace(/\[[^\]]*\]/g, " ").replace(/\s+/g, " ").trim();

export const countWords = (text: string) =>
  stripAudioTags(text).split(/\s+/).filter(Boolean).length;

export const estimateSpeechSeconds = (text: string) =>
  (countWords(text) / WORDS_PER_MINUTE) * 60;

// Word timings are only trusted when they describe exactly the current voiceover words.
const matchingWords = (words: Word[] | undefined, voiceover: string): Word[] | null => {
  if (!words) return null;
  const expected = stripAudioTags(voiceover).split(/\s+/).filter(Boolean);
  return words.length === expected.length && words.every((w, i) => w.text === expected[i]) ? words : null;
};

// Used when a scene has neither a voiceover nor an explicit duration.
export const defaultSceneSeconds = (scene: Scene): number => {
  switch (scene.type) {
    case "hook":
    case "title":
      return 3;
    case "bullets":
      return 2 + scene.items.length * 1.5;
    case "compare":
      return 6;
    case "code":
      return 4 + scene.code.split("\n").length * 0.4;
    case "question":
      return 4 + scene.answer.length * 1.5;
    case "image":
      return 4;
    case "breakdown":
      return 3 + scene.parts.length * 1.5;
    case "chat":
      return 5 + scene.steps.length;
    case "cta":
      return 4;
    case "bridge":
      return 4 + scene.roadmap.items.length;
    case "counter":
      return 6;
    case "flow":
      return 3 + scene.nodes.length;
    case "reveal":
      return 4 + scene.after.rows.length;
  }
};

export type TimelineVoice = {
  src: string | null;
  source: "audio" | "estimate";
  startFrame: number;
  durationInFrames: number;
  // Real word timings (ms from the voice start), when the clip has a matching .align.json.
  words: Word[] | null;
};

export type TimelineScene = {
  scene: Scene;
  index: number;
  from: number;
  durationInFrames: number;
  voice: TimelineVoice | null;
};

export type Timeline = {
  fps: number;
  durationInFrames: number;
  scenes: TimelineScene[];
};

export const buildTimeline = (spec: VideoSpec, meta: VideoMeta): Timeline => {
  const { fps } = spec;
  const delayFrames = Math.round(VOICE_DELAY_SECONDS * fps);
  let from = 0;

  const scenes = spec.scenes.map((scene, index): TimelineScene => {
    const clip = meta.audio[scene.id];
    const voiceSeconds = clip
      ? clip.durationInSeconds
      : scene.voiceover
        ? estimateSpeechSeconds(scene.voiceover)
        : null;

    const seconds = Math.max(
      MIN_SCENE_SECONDS,
      scene.durationInSeconds ??
        (voiceSeconds === null
          ? defaultSceneSeconds(scene)
          : VOICE_DELAY_SECONDS + voiceSeconds + SCENE_TAIL_SECONDS),
    );
    const durationInFrames = Math.round(seconds * fps);

    const voice: TimelineVoice | null =
      voiceSeconds === null
        ? null
        : {
            src: clip ? clip.src : null,
            source: clip ? "audio" : "estimate",
            startFrame: from + delayFrames,
            durationInFrames: Math.min(
              Math.round(voiceSeconds * fps),
              durationInFrames - delayFrames,
            ),
            words: clip && scene.voiceover ? matchingWords(meta.words[scene.id], scene.voiceover) : null,
          };

    const item = { scene, index, from, durationInFrames, voice };
    from += durationInFrames;
    return item;
  });

  return { fps, durationInFrames: Math.max(1, from), scenes };
};
