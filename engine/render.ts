import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { serializeSrt } from "@remotion/captions";
import { bundle } from "@remotion/bundler";
import { ensureBrowser, renderMedia, renderStill, selectComposition } from "@remotion/renderer";
import { buildCaptionPages, captionPagesToSrtLines } from "../src/lib/captions.ts";
import { buildTimeline } from "../src/lib/timing.ts";
import { masterLoudness } from "./master.ts";
import { probeVideo } from "./media.ts";
import { ENTRY_POINT, outDir, PUBLIC_DIR, ROOT, videoDir } from "./paths.ts";
import { buildMeta, sync } from "./sync.ts";
import { validateVideo } from "./validate.ts";
import { loadVideo } from "./videos.ts";

// Keep in sync with remotion.config.ts (that file only applies to the Remotion CLI).
const RENDER_SETTINGS = {
  codec: "h264",
  pixelFormat: "yuv420p",
  imageFormat: "jpeg",
  jpegQuality: 90,
  crf: 18,
  audioCodec: "aac",
  audioBitrate: "192k",
} as const;

const listFiles = (dir: string): string[] =>
  existsSync(dir)
    ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
        const p = path.join(dir, e.name);
        return e.isDirectory() ? listFiles(p) : [p];
      })
    : [];

// Fingerprint of everything that affects the output, used to skip unchanged videos.
const inputsHash = (slug: string): string => {
  const dir = videoDir(slug);
  const files = [
    path.join(dir, "video.json"),
    ...listFiles(path.join(dir, "audio")),
    ...listFiles(path.join(dir, "assets")),
    ...listFiles(path.join(ROOT, "src")).filter((f) => !f.includes(`${path.sep}generated${path.sep}`)),
    ...listFiles(path.join(PUBLIC_DIR, "fonts")),
    ...listFiles(path.join(PUBLIC_DIR, "brand")),
    path.join(ROOT, "package-lock.json"),
  ];
  const hash = createHash("sha256");
  for (const file of files.sort()) {
    hash.update(path.relative(ROOT, file));
    hash.update(readFileSync(file));
  }
  return hash.digest("hex");
};

const progressLine = (label: string, progress: number) => {
  if (!process.stdout.isTTY) return;
  process.stdout.write(`\r  ${label} ${Math.round(progress * 100)}%   `);
};

export type RenderOptions = {
  force?: boolean;
  concurrency?: number;
};

export const renderVideos = async (slugs: string[], { force = false, concurrency }: RenderOptions = {}) => {
  const ready: string[] = [];
  let invalid = 0;
  for (const slug of slugs) {
    const report = await validateVideo(slug);
    if (report.errors.length) {
      invalid++;
      console.error(`x ${slug}: invalid, skipped`);
      report.errors.forEach((e) => console.error(`    ${e}`));
      continue;
    }
    report.warnings.forEach((w) => console.warn(`  ! ${slug}: ${w}`));
    const hash = inputsHash(slug);
    const stamp = path.join(outDir(slug), "render.json");
    const mp4 = path.join(outDir(slug), `${slug}.mp4`);
    if (!force && existsSync(mp4) && existsSync(stamp)) {
      const previous = JSON.parse(readFileSync(stamp, "utf8")) as { hash?: string };
      if (previous.hash === hash) {
        console.log(`= ${slug}: unchanged, skipped (use --force to re-render)`);
        continue;
      }
    }
    ready.push(slug);
  }
  if (ready.length === 0) return { rendered: [] as string[], invalid };

  await sync({ mediaFor: ready, quiet: true });
  await ensureBrowser();
  console.log("Bundling...");
  const serveUrl = await bundle({
    entryPoint: ENTRY_POINT,
    publicDir: PUBLIC_DIR,
    rspack: true,
    onProgress: (p) => progressLine("bundle", p / 100),
  });
  if (process.stdout.isTTY) process.stdout.write("\n");

  const rendered: string[] = [];
  for (const slug of ready) {
    const started = Date.now();
    const out = outDir(slug);
    mkdirSync(out, { recursive: true });
    const video = loadVideo(slug);
    const spec = video.spec!;
    const mp4 = path.join(out, `${slug}.mp4`);

    console.log(`> ${slug}: ${spec.title}`);
    const composition = await selectComposition({ serveUrl, id: slug, inputProps: {} });
    await renderMedia({
      ...RENDER_SETTINGS,
      composition,
      serveUrl,
      inputProps: {},
      outputLocation: mp4,
      overwrite: true,
      concurrency: concurrency ?? null,
      onProgress: ({ progress }) => progressLine("render", progress),
    });
    if (process.stdout.isTTY) process.stdout.write("\n");
    const mastered = await masterLoudness(mp4);
    if (mastered) console.log(`  audio mastered: ${mastered.before.toFixed(1)} -> ${mastered.after} LUFS`);

    const coverFrame = Math.min(
      composition.durationInFrames - 1,
      Math.round(spec.coverAtSeconds * composition.fps),
    );
    await renderStill({
      composition,
      serveUrl,
      inputProps: {},
      output: path.join(out, "cover.png"),
      frame: coverFrame,
      imageFormat: "png",
      overwrite: true,
    });

    const timeline = buildTimeline(spec, await buildMeta(video));
    const srt = serializeSrt({ lines: captionPagesToSrtLines(buildCaptionPages(timeline, spec.captionPages)) });
    writeFileSync(path.join(out, `${slug}.srt`), srt);

    const hashtags = spec.publish?.hashtags.map((h) => (h.startsWith("#") ? h : `#${h}`)).join(" ") ?? "";
    writeFileSync(
      path.join(out, "post.txt"),
      [spec.title, "", spec.publish?.caption ?? "", "", hashtags].join("\n").trim() + "\n",
    );

    const probe = await probeVideo(mp4);
    const sizeMb = statSync(mp4).size / 1024 / 1024;
    const okFormat = probe.width === composition.width && probe.height === composition.height;
    writeFileSync(
      path.join(out, "render.json"),
      `${JSON.stringify(
        {
          hash: inputsHash(slug),
          renderedAt: new Date().toISOString(),
          durationInSeconds: Number(probe.durationInSeconds.toFixed(2)),
          width: probe.width,
          height: probe.height,
          hasAudio: probe.hasAudio,
          sizeMb: Number(sizeMb.toFixed(2)),
        },
        null,
        2,
      )}\n`,
    );
    console.log(
      `  ${okFormat ? "ok" : "WARNING size mismatch"} ${probe.width}x${probe.height}, ${probe.durationInSeconds.toFixed(1)}s, ` +
        `${probe.hasAudio ? "with audio" : "no audio"}, ${sizeMb.toFixed(1)} MB, ${((Date.now() - started) / 1000).toFixed(0)}s`,
    );
    console.log(`  -> ${path.relative(ROOT, out)}${path.sep}`);
    rendered.push(slug);
  }
  return { rendered, invalid };
};
