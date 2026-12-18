// Draft voiceovers: offline Windows voices (System.Speech) by default, or ElevenLabs
// (cloud, needs ELEVENLABS_API_KEY) when video.json sets voice.provider = "elevenlabs".
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { stripAudioTags } from "../src/lib/timing.ts";
import type { VideoSpec } from "../src/schema/video.ts";
import { ELEVENLABS_EXTENSION, elevenLabsSpeech } from "./elevenlabs.ts";
import { findSceneAudioFiles } from "./media.ts";
import { tightenPauses } from "./pauses.ts";
import { audioDir } from "./paths.ts";
import { loadVideo } from "./videos.ts";

// Tracks which audio files were generated (vs. recorded by a human).
const MANIFEST = ".tts.json";
type Manifest = Record<string, { hash: string; size: number; file?: string }>;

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

// Windows keeps its original hash inputs so existing drafts are not regenerated.
const ttsHash = (text: string, voice: VideoSpec["voice"]) =>
  createHash("sha256")
    .update(
      JSON.stringify([
        ...(voice.provider === "elevenlabs" ? [text, voice.provider, voice.elevenlabs] : [text, voice.name, voice.rate]),
        ...(voice.maxPauseSeconds === undefined ? [] : [voice.maxPauseSeconds]),
      ]),
    )
    .digest("hex")
    .slice(0, 16);


type Job = { id: string; text: string; out: string; hash: string };

const runWindowsTts = (jobs: Job[], voice: VideoSpec["voice"]) => {
  if (process.platform !== "win32") {
    throw new Error("Offline TTS uses Windows voices. Use voice.provider 'elevenlabs' or record audio/<scene-id>.wav.");
  }
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-tts-"));
  try {
    const jobsFile = path.join(tmp, "jobs.json");
    writeFileSync(jobsFile, JSON.stringify(jobs.map(({ text, out }) => ({ text: stripAudioTags(text), out }))), "utf8");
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
};

export const generateVoiceovers = async (slug: string, { force = false } = {}) => {
  const video = loadVideo(slug);
  if (!video.spec) throw new Error(`${slug} is invalid. Run 'npm run validate -- ${slug}'.`);
  const { voice } = video.spec;
  const extension = voice.provider === "elevenlabs" ? ELEVENLABS_EXTENSION : ".wav";

  const dir = audioDir(slug);
  mkdirSync(dir, { recursive: true });
  const manifestFile = path.join(dir, MANIFEST);
  const manifest: Manifest = existsSync(manifestFile)
    ? (JSON.parse(readFileSync(manifestFile, "utf8")) as Manifest)
    : {};

  const jobs: Job[] = [];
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
        path.basename(existing[0]) !== (generated.file ?? `${scene.id}.wav`) ||
        statSync(existing[0]).size !== generated.size);
    if (isRecording) {
      kept.push(`${scene.id} (recorded audio kept)`);
      continue;
    }
    if (existing.length && generated?.hash === hash && !force) {
      kept.push(`${scene.id} (up to date)`);
      continue;
    }
    jobs.push({ id: scene.id, text, out: path.join(dir, `${scene.id}${extension}`), hash });
  }

  const saveManifest = () => writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  const record = (job: Job) => {
    // Remove the previous generated draft if it had another format (e.g. .wav -> .mp3).
    for (const old of findSceneAudioFiles(slug, job.id)) if (old !== job.out) rmSync(old);
    manifest[job.id] = { hash: job.hash, size: statSync(job.out).size, file: path.basename(job.out) };
  };

  if (voice.provider === "elevenlabs" && voice.elevenlabs) {
    for (const job of jobs) {
      writeFileSync(job.out, await elevenLabsSpeech(job.text, voice.elevenlabs));
      if (voice.maxPauseSeconds !== undefined) await tightenPauses(job.out, voice.maxPauseSeconds);
      record(job);
      saveManifest(); // keep progress if a later request fails
    }
  } else if (jobs.length) {
    runWindowsTts(jobs, voice);
    if (voice.maxPauseSeconds !== undefined) {
      for (const job of jobs) await tightenPauses(job.out, voice.maxPauseSeconds);
    }
    jobs.forEach(record);
    saveManifest();
  }

  return { generated: jobs.map((j) => j.id), kept };
};
