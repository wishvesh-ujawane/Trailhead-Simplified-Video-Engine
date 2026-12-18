// audio/<scene-id>.align.json: word timings for a voiceover clip, valid only for that exact
// audio file and voiceover text (both are fingerprinted).
import { createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { captionWords, type AlignmentFile } from "../src/lib/alignment.ts";
import { audioDir } from "./paths.ts";

export const sha256 = (data: string | Buffer) => createHash("sha256").update(data).digest("hex");

export const alignmentPath = (slug: string, sceneId: string) => path.join(audioDir(slug), `${sceneId}.align.json`);

export const writeAlignment = (slug: string, sceneId: string, alignment: AlignmentFile) =>
  writeFileSync(alignmentPath(slug, sceneId), `${JSON.stringify(alignment, null, 1)}\n`);

export type AlignmentStatus = "ok" | "missing" | "stale-audio" | "stale-text" | "invalid";

// The alignment for a scene's current audio file and voiceover, or why it can't be used.
export const readAlignment = (
  slug: string,
  sceneId: string,
  audioFile: string,
  voiceover: string,
): { status: AlignmentStatus; alignment: AlignmentFile | null } => {
  const file = alignmentPath(slug, sceneId);
  if (!existsSync(file)) return { status: "missing", alignment: null };
  let alignment: AlignmentFile;
  try {
    alignment = JSON.parse(readFileSync(file, "utf8")) as AlignmentFile;
  } catch {
    return { status: "invalid", alignment: null };
  }
  if (alignment.version !== 1 || !Array.isArray(alignment.words)) return { status: "invalid", alignment: null };
  if (alignment.audioSha256 !== sha256(readFileSync(audioFile))) return { status: "stale-audio", alignment: null };
  const expected = captionWords(voiceover);
  const same = alignment.words.length === expected.length && alignment.words.every((w, i) => w.text === expected[i]);
  if (alignment.textSha256 !== sha256(voiceover) || !same) return { status: "stale-text", alignment: null };
  return { status: "ok", alignment };
};
