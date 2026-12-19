// Word timings for audio that has none (your recordings, Windows drafts, older ElevenLabs drafts):
// local Whisper (.venv, offline) transcribes with word timestamps, then the script's words are
// matched to what was heard. Writes audio/<scene-id>.align.json with source "whisper".
import { spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { alignHeardWords, captionWords, paceStats, snapToSilences, type AlignmentFile } from "../src/lib/alignment.ts";
import type { Word } from "../src/lib/meta.ts";
import { readAlignment, sha256, writeAlignment } from "./alignment-file.ts";
import { findSceneAudioFiles } from "./media.ts";
import { readSilences } from "./pauses.ts";
import { ROOT } from "./paths.ts";
import { loadVideo } from "./videos.ts";

const WHISPER = path.join(ROOT, ".venv", "Scripts", "whisper.exe");

type WhisperJson = { segments: { words?: { word: string; start: number; end: number }[] }[] };

const userPath = () => {
  if (process.platform !== "win32") return process.env.PATH ?? "";
  // winget installs FFmpeg on the *user* PATH, which older shells don't see; Whisper needs it.
  const result = spawnSync("powershell.exe", ["-NoProfile", "-Command", "[Environment]::GetEnvironmentVariable('Path','User')"], {
    encoding: "utf8",
  });
  return [result.stdout.trim(), process.env.PATH ?? ""].filter(Boolean).join(path.delimiter);
};

export const transcribeWords = (file: string, prompt: string, model: string, language: string): Word[] => {
  if (!existsSync(WHISPER)) throw new Error("Whisper is not installed in .venv (see SETUP.md).");
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-whisper-"));
  try {
    const args = [
      file, "--model", model, "--language", language, "--word_timestamps", "True",
      "--output_format", "json", "--output_dir", tmp, "--fp16", "False", "--initial_prompt", prompt,
    ];
    const result = spawnSync(WHISPER, args, {
      encoding: "utf8",
      env: { ...process.env, PATH: userPath(), PYTHONIOENCODING: "utf-8" },
    });
    if (result.status !== 0) throw new Error(`Whisper failed: ${(result.stderr || result.stdout).trim().slice(-400)}`);
    const json = JSON.parse(readFileSync(path.join(tmp, `${path.parse(file).name}.json`), "utf8")) as WhisperJson;
    return json.segments.flatMap((s) =>
      (s.words ?? []).map((w) => ({ text: w.word.trim(), startMs: Math.round(w.start * 1000), endMs: Math.round(w.end * 1000) })),
    );
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

export type AlignOptions = { force?: boolean; model?: string };

export const alignVideo = async (slug: string, { force = false, model }: AlignOptions = {}) => {
  const video = loadVideo(slug);
  if (!video.spec) throw new Error(`${slug} is invalid. Run 'npm run validate -- ${slug}'.`);
  // Hinglish is mostly Hindi phonetics: the multilingual model copes better than the English-only one.
  const whisperModel = model ?? (video.spec.language === "en" ? "base.en" : "base");
  const language = video.spec.language === "en" ? "en" : "hi";
  const done: string[] = [];
  const skipped: string[] = [];
  for (const scene of video.spec.scenes) {
    const [file] = findSceneAudioFiles(slug, scene.id);
    if (!file || !scene.voiceover) continue;
    const current = readAlignment(slug, scene.id, file, scene.voiceover);
    if (current.status === "ok" && !force) {
      skipped.push(`${scene.id} (${current.alignment!.source} timings up to date)`);
      continue;
    }
    const script = captionWords(scene.voiceover);
    const heard = transcribeWords(file, script.join(" "), whisperModel, language);
    // Whisper starts each word where the previous one ended (about 150-250 ms early); real pauses fix the edges.
    const words = snapToSilences(alignHeardWords(script, heard), await readSilences(file));
    const alignment: AlignmentFile = {
      version: 1,
      source: "whisper",
      audioFile: path.basename(file),
      audioSha256: sha256(readFileSync(file)),
      textSha256: sha256(scene.voiceover),
      spokenText: heard.map((w) => w.text).join(" "),
      words,
      tempo: 1,
      edits: [],
      stats: paceStats(words),
    };
    writeAlignment(slug, scene.id, alignment);
    done.push(`${scene.id}: ${words.length} words, ${alignment.stats.wpm} wpm`);
  }
  return { done, skipped, model: whisperModel };
};
