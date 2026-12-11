// Draft voiceovers with the text-to-speech voices built into Windows (System.Speech).
// Fully offline: no accounts, API keys or network calls.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { VideoSpec } from "../src/schema/video.ts";
import { findSceneAudioFiles } from "./media.ts";
import { audioDir } from "./paths.ts";
import { loadVideo } from "./videos.ts";

// Tracks which audio files were generated (vs. recorded by a human).
const MANIFEST = ".tts.json";
type Manifest = Record<string, { hash: string; size: number }>;

// Single-quoted strings only: the script is passed as one -Command argument.
const PS_SCRIPT = [
  "$ErrorActionPreference = 'Stop'",
  "Add-Type -AssemblyName System.Speech",
  "$jobs = Get-Content -Raw -Encoding UTF8 -LiteralPath $env:TS_TTS_JOBS | ConvertFrom-Json",
  "$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer",
  "try { $synth.SelectVoice($env:TS_TTS_VOICE) } catch { [Console]::Error.WriteLine('Voice not found: ' + $env:TS_TTS_VOICE + '. Using the default voice.') }",
  "$synth.Rate = [int]$env:TS_TTS_RATE",
  "$format = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(24000, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)",
  "foreach ($job in @($jobs)) { $synth.SetOutputToWaveFile($job.out, $format); $synth.Speak($job.text); $synth.SetOutputToNull() }",
  "$synth.Dispose()",
].join("; ");

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const applyLexicon = (text: string, lexicon: Record<string, string>) =>
  Object.entries(lexicon).reduce(
    (acc, [word, say]) => acc.replace(new RegExp(`\\b${escapeRegex(word)}\\b`, "g"), say),
    text,
  );

export const listWindowsVoices = (): string[] => {
  const result = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      "Add-Type -AssemblyName System.Speech; (New-Object System.Speech.Synthesis.SpeechSynthesizer).GetInstalledVoices() | ForEach-Object { $_.VoiceInfo.Name }",
    ],
    { encoding: "utf8" },
  );
  return result.status === 0 ? result.stdout.split(/\r?\n/).filter(Boolean) : [];
};

const ttsHash = (text: string, voice: VideoSpec["voice"]) =>
  createHash("sha256").update(JSON.stringify([text, voice.name, voice.rate])).digest("hex").slice(0, 16);

export const generateVoiceovers = (slug: string, { force = false } = {}) => {
  if (process.platform !== "win32") {
    throw new Error("Offline TTS uses Windows voices. On other systems, record audio/<scene-id>.wav instead.");
  }
  const video = loadVideo(slug);
  if (!video.spec) throw new Error(`${slug} is invalid. Run 'npm run validate -- ${slug}'.`);
  const { voice } = video.spec;

  const dir = audioDir(slug);
  mkdirSync(dir, { recursive: true });
  const manifestFile = path.join(dir, MANIFEST);
  const manifest: Manifest = existsSync(manifestFile)
    ? (JSON.parse(readFileSync(manifestFile, "utf8")) as Manifest)
    : {};

  const jobs: { id: string; text: string; out: string; hash: string }[] = [];
  const kept: string[] = [];
  for (const scene of video.spec.scenes) {
    if (!scene.voiceover) continue;
    const text = applyLexicon(scene.voiceover, voice.lexicon);
    const hash = ttsHash(text, voice);
    const existing = findSceneAudioFiles(slug, scene.id);
    const generated = manifest[scene.id];
    // A file we did not generate (or that was replaced since) is a human recording: never overwrite it.
    const isRecording =
      existing.length > 0 &&
      (!generated ||
        existing.length > 1 ||
        path.extname(existing[0]) !== ".wav" ||
        statSync(existing[0]).size !== generated.size);
    if (isRecording) {
      kept.push(`${scene.id} (recorded audio kept)`);
      continue;
    }
    if (existing.length && generated?.hash === hash && !force) {
      kept.push(`${scene.id} (up to date)`);
      continue;
    }
    jobs.push({ id: scene.id, text, out: path.join(dir, `${scene.id}.wav`), hash });
  }

  if (jobs.length) {
    const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-tts-"));
    try {
      const jobsFile = path.join(tmp, "jobs.json");
      writeFileSync(jobsFile, JSON.stringify(jobs.map(({ text, out }) => ({ text, out }))), "utf8");
      const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", PS_SCRIPT], {
        encoding: "utf8",
        env: {
          ...process.env,
          TS_TTS_JOBS: jobsFile,
          TS_TTS_VOICE: voice.name,
          TS_TTS_RATE: String(voice.rate),
        },
      });
      if (result.stderr.trim()) console.warn(result.stderr.trim());
      if (result.status !== 0) throw new Error(`Windows TTS failed (exit ${result.status}).`);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
    for (const job of jobs) manifest[job.id] = { hash: job.hash, size: statSync(job.out).size };
    writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  }

  return { generated: jobs.map((j) => j.id), kept };
};
