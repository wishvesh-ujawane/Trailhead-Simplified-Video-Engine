import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { ALL_FORMATS, FilePathSource, Input } from "mediabunny";
import { AUDIO_EXTENSIONS, audioDir } from "./paths.ts";

const open = (file: string) => new Input({ source: new FilePathSource(file), formats: ALL_FORMATS });

export const mediaDurationSeconds = async (file: string): Promise<number> => {
  const input = open(file);
  try {
    return await input.computeDuration();
  } finally {
    input.dispose();
  }
};

export const probeVideo = async (file: string) => {
  const input = open(file);
  try {
    const video = await input.getPrimaryVideoTrack();
    const audio = await input.getPrimaryAudioTrack();
    return {
      durationInSeconds: await input.computeDuration(),
      width: video?.displayWidth ?? 0,
      height: video?.displayHeight ?? 0,
      hasAudio: audio !== null,
    };
  } finally {
    input.dispose();
  }
};

// All audio files for a scene id (more than one is a mistake that validate reports).
export const findSceneAudioFiles = (slug: string, sceneId: string): string[] =>
  AUDIO_EXTENSIONS.map((ext) => path.join(audioDir(slug), `${sceneId}${ext}`)).filter((f) =>
    existsSync(f),
  );

export const listAudioFiles = (slug: string): string[] => {
  const dir = audioDir(slug);
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((f) =>
    (AUDIO_EXTENSIONS as readonly string[]).includes(path.extname(f).toLowerCase()),
  );
};
