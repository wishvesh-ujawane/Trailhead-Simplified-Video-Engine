import { mkdirSync } from "node:fs";
import path from "node:path";
import { bundle } from "@remotion/bundler";
import {
  ensureBrowser,
  renderStill,
  selectComposition,
} from "@remotion/renderer";
import { BRAND_STILLS } from "../src/lib/brand-stills.ts";
import { BRAND_OUT_DIR, ENTRY_POINT, PUBLIC_DIR } from "./paths.ts";
import { sync } from "./sync.ts";

// Renders the YouTube profile picture, banner and watermark from public/brand/logo.svg.
export const exportBrandKit = async (): Promise<string[]> => {
  await sync({ quiet: true });
  await ensureBrowser();
  console.log("Bundling...");
  const serveUrl = await bundle({
    entryPoint: ENTRY_POINT,
    publicDir: PUBLIC_DIR,
    rspack: true,
  });
  mkdirSync(BRAND_OUT_DIR, { recursive: true });

  const written: string[] = [];
  for (const still of BRAND_STILLS) {
    const composition = await selectComposition({
      serveUrl,
      id: still.id,
      inputProps: {},
    });
    const output = path.join(BRAND_OUT_DIR, still.file);
    await renderStill({
      composition,
      serveUrl,
      inputProps: {},
      output,
      imageFormat: "png",
      overwrite: true,
    });
    console.log(`  ${still.file} (${still.width}x${still.height})`);
    written.push(output);
  }
  return written;
};
