import { existsSync } from "node:fs";
import path from "node:path";
import { cueOffsetFrames } from "../src/lib/captions.ts";
import { buildTimeline, TARGET_MAX_SECONDS, TARGET_MIN_SECONDS } from "../src/lib/timing.ts";
import { readAlignment } from "./alignment-file.ts";
import { findSceneAudioFiles, listAudioFiles } from "./media.ts";
import { assetsDir, audioDir } from "./paths.ts";
import { buildMeta } from "./sync.ts";
import { loadVideo } from "./videos.ts";

export type ValidationReport = {
  slug: string;
  title: string | null;
  errors: string[];
  warnings: string[];
  durationInSeconds: number | null;
  voicedScenes: number;
  recordedOrTtsScenes: number;
};

const MAX_CODE_LINE = 50;
const MAX_CODE_LINES = 16;

export const validateVideo = async (slug: string): Promise<ValidationReport> => {
  const video = loadVideo(slug);
  const report: ValidationReport = {
    slug,
    title: video.spec?.title ?? null,
    errors: [...video.errors],
    warnings: [],
    durationInSeconds: null,
    voicedScenes: 0,
    recordedOrTtsScenes: 0,
  };
  const spec = video.spec;
  if (!spec) return report;

  const sceneIds = new Set(spec.scenes.map((s) => s.id));
  let estimated = 0;
  for (const scene of spec.scenes) {
    const files = findSceneAudioFiles(slug, scene.id);
    if (files.length > 1) {
      report.errors.push(
        `Scene '${scene.id}' has several audio files (${files.map((f) => path.basename(f)).join(", ")}). Keep one.`,
      );
    }
    if (scene.voiceover && files.length === 1) {
      const { status } = readAlignment(slug, scene.id, files[0], scene.voiceover);
      if (status === "stale-audio" || status === "stale-text" || status === "invalid") {
        report.warnings.push(
          `Scene '${scene.id}': word timings are out of date (${status}); captions use the estimate. Run 'npm run voice' or 'npm run align'.`,
        );
      }
      if (status !== "ok") estimated++;
    }
    if (scene.voiceover) {
      report.voicedScenes++;
      if (files.length) report.recordedOrTtsScenes++;
    } else if (files.length) {
      report.warnings.push(`Scene '${scene.id}' has audio but no voiceover text, so no captions.`);
    }
    if (scene.type === "image" && !existsSync(path.join(assetsDir(slug), scene.file))) {
      report.errors.push(`Scene '${scene.id}': assets/${scene.file} not found.`);
    }
    for (const sfx of scene.sfx) {
      if (!existsSync(path.join(audioDir(slug), sfx.file))) {
        report.errors.push(`Scene '${scene.id}': sfx audio/${sfx.file} not found.`);
      }
      if (sfx.cue && (!scene.voiceover || cueOffsetFrames(scene.voiceover, sfx.cue, 100) === null)) {
        report.warnings.push(`Scene '${scene.id}': sfx cue '${sfx.cue}' is not in the voiceover; it plays at ${sfx.atSeconds ?? 0}s.`);
      }
    }
    if ((scene.type === "code" || scene.type === "counter") && scene.code) {
      const lines = scene.code.split("\n");
      const longest = Math.max(...lines.map((l) => l.replace(/\t/g, "  ").length));
      if (longest > MAX_CODE_LINE) {
        report.warnings.push(
          `Scene '${scene.id}': longest code line is ${longest} chars; text gets small on phones (aim for <= ${MAX_CODE_LINE}).`,
        );
      }
      if (lines.length > MAX_CODE_LINES) {
        report.warnings.push(`Scene '${scene.id}': ${lines.length} code lines; keep it <= ${MAX_CODE_LINES} for phones.`);
      }
    }
  }

  for (const file of listAudioFiles(slug)) {
    const id = path.basename(file, path.extname(file));
    if (!sceneIds.has(id) && file !== spec.music?.file) {
      report.warnings.push(`audio/${file} is not used by any scene.`);
    }
  }
  if (spec.music && !existsSync(path.join(audioDir(slug), spec.music.file))) {
    report.errors.push(`music: audio/${spec.music.file} not found.`);
  }

  const meta = await buildMeta(video);
  const timeline = buildTimeline(spec, meta);
  report.durationInSeconds = timeline.durationInFrames / timeline.fps;

  for (const item of timeline.scenes) {
    const clip = meta.audio[item.scene.id];
    if (clip && item.scene.durationInSeconds && item.scene.durationInSeconds < clip.durationInSeconds) {
      report.warnings.push(
        `Scene '${item.scene.id}': durationInSeconds (${item.scene.durationInSeconds}s) cuts off its ${clip.durationInSeconds.toFixed(1)}s voiceover.`,
      );
    }
  }
  if (report.voicedScenes > report.recordedOrTtsScenes) {
    report.warnings.push(
      `${report.voicedScenes - report.recordedOrTtsScenes} scene(s) have no voiceover audio yet (timing is estimated). Run 'npm run voice -- ${slug}' or add recordings to audio/.`,
    );
  }
  if (estimated > 0) {
    report.warnings.push(
      `${estimated} voiced scene(s) have no word timings, so captions and cues are estimated. Run 'npm run align -- ${slug}' (free, local) or regenerate with 'npm run voice'.`,
    );
  }
  if (report.durationInSeconds < TARGET_MIN_SECONDS || report.durationInSeconds > TARGET_MAX_SECONDS) {
    report.warnings.push(
      `Duration ${report.durationInSeconds.toFixed(1)}s is outside the ${TARGET_MIN_SECONDS}-${TARGET_MAX_SECONDS}s target.`,
    );
  }
  return report;
};
