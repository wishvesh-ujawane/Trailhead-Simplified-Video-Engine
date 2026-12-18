import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const VIDEOS_DIR = path.join(ROOT, "videos");
export const PUBLIC_DIR = path.join(ROOT, "public");
export const PUBLIC_MEDIA_DIR = path.join(PUBLIC_DIR, "media");
export const GENERATED_DIR = path.join(ROOT, "src", "generated");
export const GENERATED_META_DIR = path.join(GENERATED_DIR, "meta");
export const ENTRY_POINT = path.join(ROOT, "src", "index.ts");
export const SCHEMA_FILE = path.join(ROOT, "schema", "video.schema.json");
export const PROJECT_FILE = path.join(ROOT, "project.json");
export const PROJECT_SCHEMA_FILE = path.join(ROOT, "schema", "project.schema.json");
export const DATA_DIR = path.join(ROOT, "data");
export const LEDGER_FILE = path.join(DATA_DIR, "ledger.json");
export const BRAND_OUT_DIR = path.join(ROOT, "out", "brand");

// Order matters: the first match wins when looking up a scene's voiceover.
export const AUDIO_EXTENSIONS = [".wav", ".mp3", ".m4a", ".aac"] as const;

export const videoDir = (slug: string) => path.join(VIDEOS_DIR, slug);
export const videoFile = (slug: string) => path.join(videoDir(slug), "video.json");
export const audioDir = (slug: string) => path.join(videoDir(slug), "audio");
export const assetsDir = (slug: string) => path.join(videoDir(slug), "assets");
export const outDir = (slug: string) => path.join(videoDir(slug), "out");
