// Trailhead Simplified video engine CLI. Run through npm scripts, e.g.:
//   npm run new -- "SOQL basics"      npm run render -- 001
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { alignVideo } from "./align.ts";
import { exportBrandKit } from "./brand.ts";
import { monthOf, spendSummary } from "./budget.ts";
import { elevenLabsQuota, listElevenLabsVoices } from "./elevenlabs.ts";
import { createVideo } from "./new-video.ts";
import { outDir, ROOT } from "./paths.ts";
import { loadProject } from "./project.ts";
import { renderVideos } from "./render.ts";
import { sync } from "./sync.ts";
import { validateVideo } from "./validate.ts";
import { listSlugs, resolveSlugs } from "./videos.ts";
import { generateVoiceovers, listWindowsVoices, runBakeoff, tryPronunciations } from "./voice.ts";

const HELP = `Trailhead Simplified video engine

  npm run new -- "Title"           Create videos/<NNN-slug>/ with a starter video.json
  npm run list                     Show all videos with duration, voice and render status
  npm run validate [-- <video>]    Check content, assets and timing (all videos by default)
  npm run voice -- <video>|--all   Voiceovers with word timings (ElevenLabs) or Windows drafts
                                   [--force] [--dry-run] [--voices] [--bakeoff]
                                   --try <scene> --word W --as "a|b"  voice a scene with several spellings of W
  npm run align -- <video>|--all   Word timings for recordings/old drafts with local Whisper [--force] [--model M]
  npm run render -- <video>        Render MP4 + cover + SRT + post text     [--force] [--concurrency N]
  npm run render:all               Render every video (unchanged ones are skipped)
  npm run spend                    Paid API usage this month and the budget left
  npm run brand                    Export YouTube profile picture, banner and watermark to out/brand/
  npm run sync                     Refresh generated files for Studio (run by dev/render)
  npm run dev                      Open Remotion Studio

<video> is a folder name in videos/ or a unique prefix, e.g. 001.`;

const main = async () => {
  const [command, ...rest] = process.argv.slice(2);
  const { values, positionals } = parseArgs({
    args: rest,
    allowPositionals: true,
    options: {
      all: { type: "boolean", default: false },
      force: { type: "boolean", default: false },
      voices: { type: "boolean", default: false },
      bakeoff: { type: "boolean", default: false },
      try: { type: "string" },
      word: { type: "string" },
      as: { type: "string" },
      "dry-run": { type: "boolean", default: false },
      model: { type: "string" },
      concurrency: { type: "string" },
    },
  });

  switch (command) {
    case "new": {
      const { slug, dir } = createVideo(positionals.join(" "));
      await sync({ quiet: true });
      console.log(`Created ${path.relative(ROOT, dir)}`);
      console.log(
        `Next: edit videos/${slug}/video.json, then 'npm run dev' to preview.`,
      );
      return 0;
    }
    case "sync":
      await sync();
      return 0;
    case "list": {
      const slugs = listSlugs();
      if (!slugs.length)
        console.log('No videos yet. Create one with: npm run new -- "Title"');
      for (const slug of slugs) {
        const r = await validateVideo(slug);
        const stamp = path.join(outDir(slug), "render.json");
        const rendered = existsSync(stamp)
          ? `rendered ${(JSON.parse(readFileSync(stamp, "utf8")) as { renderedAt: string }).renderedAt.slice(0, 10)}`
          : "not rendered";
        const status = r.errors.length
          ? "INVALID"
          : `${r.durationInSeconds?.toFixed(1)}s`;
        console.log(
          `${slug.padEnd(36)} ${status.padEnd(8)} voice ${r.recordedOrTtsScenes}/${r.voicedScenes}  ${rendered}  ${r.title ?? ""}`,
        );
      }
      return 0;
    }
    case "validate": {
      const slugs = positionals.length
        ? resolveSlugs(positionals, false)
        : listSlugs();
      let failed = 0;
      for (const slug of slugs) {
        const r = await validateVideo(slug);
        const head = r.errors.length ? "x" : "ok";
        const duration =
          r.durationInSeconds === null
            ? ""
            : ` (${r.durationInSeconds.toFixed(1)}s)`;
        console.log(`${head} ${slug}${duration}`);
        r.errors.forEach((e) => console.log(`    error: ${e}`));
        r.warnings.forEach((w) => console.log(`    warn:  ${w}`));
        if (r.errors.length) failed++;
      }
      return failed ? 1 : 0;
    }
    case "voice": {
      if (values.voices) {
        console.log("Windows voices (voice.name):");
        console.log(
          listWindowsVoices()
            .map((v) => `  ${v}`)
            .join("\n") || "  none found",
        );
        if (process.env.ELEVENLABS_API_KEY) {
          console.log("\nElevenLabs voices (voice.elevenlabs.voiceId):");
          console.log(
            (await listElevenLabsVoices()).map((v) => `  ${v}`).join("\n"),
          );
        } else {
          console.log(
            "\nElevenLabs: set ELEVENLABS_API_KEY in .env to list its voices.",
          );
        }
        return 0;
      }
      if (values.bakeoff) {
        const dir = await runBakeoff();
        console.log(`Listen to the samples in ${path.relative(ROOT, dir)} (index.txt lists them).`);
        return 0;
      }
      if (values.try) {
        if (!values.word || !values.as) throw new Error('Usage: npm run voice -- <video> --try <scene-id> --word Queueable --as "Kyoo-able|Q-able"');
        const [slug] = resolveSlugs(positionals, false);
        const { outDir, lines } = await tryPronunciations(slug, values.try, values.word, values.as.split("|").map((s) => s.trim()).filter(Boolean));
        lines.forEach((l) => console.log(`  ${l}`));
        console.log(`Listen in ${path.relative(ROOT, outDir)}, then add the winner to the scene's "lexicon" in video.json.`);
        return 0;
      }
      for (const slug of resolveSlugs(positionals, values.all)) {
        const { generated, kept, planned, characters, notes } = await generateVoiceovers(slug, {
          force: values.force,
          dryRun: values["dry-run"],
        });
        if (values["dry-run"]) {
          console.log(`${slug}: would generate ${planned.length} file(s)${planned.length ? ` (${planned.join(", ")}), ${characters} characters` : ""}`);
        } else {
          console.log(`${slug}: generated ${generated.length} file(s)${generated.length ? ` (${generated.join(", ")})` : ""}`);
        }
        notes.forEach((n) => console.log(`    ${n}`));
        kept.forEach((k) => console.log(`    kept ${k}`));
      }
      if (!values["dry-run"]) await sync({ quiet: true });
      return 0;
    }
    case "align": {
      for (const slug of resolveSlugs(positionals, values.all)) {
        const { done, skipped, model } = await alignVideo(slug, { force: values.force, model: values.model });
        console.log(`${slug}: aligned ${done.length} scene(s) with Whisper ${model}`);
        done.forEach((d) => console.log(`    ${d}`));
        skipped.forEach((s) => console.log(`    kept ${s}`));
      }
      await sync({ quiet: true });
      return 0;
    }
    case "spend": {
      const month = monthOf(new Date().toISOString());
      const { budget } = loadProject();
      const rows = spendSummary(month);
      const usd = rows.reduce((n, r) => n + r.usd, 0);
      console.log(`Spend ${month} (budget $${budget.monthlyUsd}/month, of which ElevenLabs plan $${budget.elevenlabsPlanUsd}):`);
      if (!rows.length) console.log("  no paid API calls yet");
      rows.forEach((r) => console.log(`  ${r.service.padEnd(11)} ${String(r.calls).padStart(4)} calls  ${r.units} ${r.unit}  $${r.usd.toFixed(2)}`));
      console.log(`  pay-per-use: $${usd.toFixed(2)} of $${Math.max(0, budget.monthlyUsd - budget.elevenlabsPlanUsd).toFixed(2)}`);
      if (process.env.ELEVENLABS_API_KEY) {
        const quota = await elevenLabsQuota();
        console.log(
          quota
            ? `  ElevenLabs: ${quota.used} of ${quota.limit} characters used (resets ${quota.resetsAt})`
            : "  ElevenLabs: quota unknown (the API key lacks 'User: read')",
        );
      }
      return 0;
    }
    case "render": {
      const concurrency = values.concurrency
        ? Number(values.concurrency)
        : undefined;
      const { rendered, invalid } = await renderVideos(
        resolveSlugs(positionals, values.all),
        {
          force: values.force,
          concurrency,
        },
      );
      console.log(
        `Done: ${rendered.length} rendered${invalid ? `, ${invalid} invalid` : ""}.`,
      );
      // Restore media for every video so Studio keeps working after a partial render.
      await sync({ quiet: true });
      return invalid ? 1 : 0;
    }
    case "brand": {
      const files = await exportBrandKit();
      console.log(
        `Done: ${files.length} files in ${path.relative(ROOT, path.dirname(files[0]))}`,
      );
      return 0;
    }
    default:
      console.log(HELP);
      return command ? 1 : 0;
  }
};

main().then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(
      `Error: ${error instanceof Error ? error.message : String(error)}`,
    );
    if (/ECONNRESET|ETIMEDOUT|ENOTFOUND|fetch failed/i.test(String(error))) {
      console.error(
        "Network error: on the corporate network set NODE_USE_ENV_PROXY=1 (see AGENTS.md).",
      );
    }
    process.exit(1);
  },
);
