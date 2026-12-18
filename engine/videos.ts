import { existsSync, readdirSync, readFileSync } from "node:fs";
import { formatIssues } from "../src/lib/format-issues.ts";
import { parseVideo } from "../src/schema/project.ts";
import type { VideoSpec } from "../src/schema/video.ts";
import { VIDEOS_DIR, videoDir, videoFile } from "./paths.ts";
import { loadProject } from "./project.ts";

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export type LoadedVideo = {
  slug: string;
  dir: string;
  raw: unknown;
  spec: VideoSpec | null;
  errors: string[];
};

// Every folder in videos/ that has a video.json (folders starting with _ or . are ignored).
export const listSlugs = (): string[] => {
  if (!existsSync(VIDEOS_DIR)) return [];
  return readdirSync(VIDEOS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !/^[_.]/.test(d.name))
    .filter((d) => existsSync(videoFile(d.name)))
    .map((d) => d.name)
    .sort();
};

export const loadVideo = (slug: string): LoadedVideo => {
  const base = { slug, dir: videoDir(slug) };
  if (!SLUG_PATTERN.test(slug)) {
    return {
      ...base,
      raw: null,
      spec: null,
      errors: [`Folder name '${slug}' must be kebab-case (e.g. 003-soql-basics).`],
    };
  }
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(videoFile(slug), "utf8"));
  } catch (e) {
    return { ...base, raw: null, spec: null, errors: [`video.json is not valid JSON: ${(e as Error).message}`] };
  }
  const parsed = parseVideo(raw, loadProject());
  return parsed.success
    ? { ...base, raw, spec: parsed.data, errors: [] }
    : { ...base, raw, spec: null, errors: formatIssues(parsed.error) };
};

// Accepts full slugs or unique prefixes ("001" -> "001-flow-vs-apex").
export const resolveSlugs = (args: string[], all: boolean): string[] => {
  const slugs = listSlugs();
  if (all) return slugs;
  if (args.length === 0) {
    throw new Error("Pass a video folder name (or prefix), or use --all.");
  }
  return args.map((arg) => {
    if (slugs.includes(arg)) return arg;
    const matches = slugs.filter((s) => s.startsWith(arg));
    if (matches.length === 1) return matches[0];
    if (matches.length > 1) {
      throw new Error(`'${arg}' is ambiguous: ${matches.join(", ")}`);
    }
    throw new Error(`No video folder matches '${arg}'. Run 'npm run list'.`);
  });
};
