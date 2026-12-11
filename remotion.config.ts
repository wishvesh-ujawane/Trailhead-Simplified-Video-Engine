// Settings for `npx remotion studio` / `npx remotion render`.
// The Node render pipeline (engine/render.ts) does NOT read this file - it passes the same
// options explicitly. Keep both in sync.
// See https://remotion.dev/docs/config

import { Config } from "@remotion/cli/config";

Config.setEntryPoint("src/index.ts");
Config.setRspack(true);
Config.setVideoImageFormat("jpeg");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(18);
Config.setOverwriteOutput(true);
