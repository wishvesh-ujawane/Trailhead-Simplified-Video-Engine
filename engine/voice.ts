// Voiceovers: ElevenLabs with word timings (default), or offline Windows voices (System.Speech).
// ElevenLabs clips are shaped to the pace rules (pauses + small tempo correction) and get an
// audio/<scene-id>.align.json with exact word timings for captions and cues.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  applyEditsToWords,
  buildSpokenText,
  captionWords,
  paceStats,
  planPauses,
  planTempo,
  scaleWords,
  snapToSilences,
  wordsFromAlignment,
  type AlignmentFile,
  type PaceStats,
  type SpokenText,
} from "../src/lib/alignment.ts";
import { stripAudioTags } from "../src/lib/timing.ts";
import type { Pace, VideoSpec } from "../src/schema/video.ts";
import { alignmentPath, sha256, writeAlignment } from "./alignment-file.ts";
import { recordSpend } from "./budget.ts";
import { ELEVENLABS_EXTENSION, elevenLabsQuota, elevenLabsSpeechWithTimestamps, type ElevenLabsSettings } from "./elevenlabs.ts";
import { findSceneAudioFiles, mediaDurationSeconds } from "./media.ts";
import { readSilences, shapeVoice, tightenPauses } from "./pauses.ts";
import { audioDir, ROOT } from "./paths.ts";
import { loadProject } from "./project.ts";
import { loadVideo } from "./videos.ts";

// Tracks which audio files were generated (vs. recorded by a human).
const MANIFEST = ".tts.json";
// version 2+ = generated with word timings and pace shaping. Entries without it are legacy drafts.
type ManifestEntry = { hash: string; size: number; file?: string; version?: number; align?: "elevenlabs" | null };
type Manifest = Record<string, ManifestEntry>;
// 3 = word edges from letters only, snapped to the audio's real silences before pause shaping.
const PIPELINE_VERSION = 3;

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

// Whole-text lexicon replacement (Windows voices and the legacy hash).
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

const shortHash = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);

// The hash drafts were stored with before word timings existed (kept so legacy drafts are recognised).
const legacyHash = (voiceover: string, voice: VideoSpec["voice"]) => {
  const text = applyLexicon(voiceover, voice.lexicon);
  return shortHash([
    ...(voice.provider === "elevenlabs" ? [text, voice.provider, voice.elevenlabs] : [text, voice.name, voice.rate]),
    ...(voice.maxPauseSeconds === undefined ? [] : [voice.maxPauseSeconds]),
  ]);
};

// Everything that changes a generated ElevenLabs clip.
export const voiceHash = (spoken: string, voice: VideoSpec["voice"], pace: Pace) =>
  shortHash([PIPELINE_VERSION, spoken, voice.elevenlabs, pace, voice.maxPauseSeconds ?? null]);

// A legacy maxPauseSeconds (e.g. STYLE.md's old 0.15 s) also caps the pause targets.
export const effectivePace = (pace: Pace, maxPauseSeconds: number | undefined): Pace =>
  maxPauseSeconds === undefined
    ? pace
    : {
        ...pace,
        maxPauseSeconds: Math.min(pace.maxPauseSeconds, maxPauseSeconds),
        sentencePauseSeconds: Math.min(pace.sentencePauseSeconds, maxPauseSeconds),
        commaPauseSeconds: Math.min(pace.commaPauseSeconds, maxPauseSeconds),
      };

type Job = { id: string; voiceover: string; lexicon: Record<string, string>; spoken: SpokenText; out: string; hash: string };

const runWindowsTts = (jobs: Job[], voice: VideoSpec["voice"]) => {
  if (process.platform !== "win32") {
    throw new Error("Offline TTS uses Windows voices. Use voice.provider 'elevenlabs' or record audio/<scene-id>.wav.");
  }
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-tts-"));
  try {
    const jobsFile = path.join(tmp, "jobs.json");
    writeFileSync(
      jobsFile,
      JSON.stringify(jobs.map(({ voiceover, lexicon, out }) => ({ text: stripAudioTags(applyLexicon(voiceover, lexicon)), out }))),
      "utf8",
    );
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", PS_SCRIPT], {
      encoding: "utf8",
      env: { ...process.env, TS_TTS_JOBS: jobsFile, TS_TTS_VOICE: voice.name, TS_TTS_RATE: String(voice.rate) },
    });
    if (result.stderr.trim()) console.warn(result.stderr.trim());
    if (result.status !== 0) throw new Error(`Windows TTS failed (exit ${result.status}).`);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

export type ShapedVoice = { alignment: AlignmentFile | null; stats: PaceStats | null; tempo: number; warning?: string };

// Generates one ElevenLabs clip at `out`, shaped to the pace rules, and returns its alignment.
export const generateElevenLabsClip = async (
  out: string,
  voiceover: string,
  spoken: SpokenText,
  settings: ElevenLabsSettings,
  pace: Pace,
  context: { previousText?: string; nextText?: string } = {},
): Promise<ShapedVoice> => {
  const speech = await elevenLabsSpeechWithTimestamps(spoken.text, settings, context);
  writeFileSync(out, speech.audio);
  recordSpend({ at: new Date().toISOString(), service: "elevenlabs", units: spoken.text.length, unit: "characters", usd: 0, note: path.basename(out) });

  const raw = speech.alignment ? wordsFromAlignment(spoken, captionWords(voiceover), speech.alignment) : null;
  if (!raw) {
    return { alignment: null, stats: null, tempo: 1, warning: "no usable word timings (captions use the estimate)" };
  }
  const words = snapToSilences(raw, await readSilences(out));
  const durationMs = (await mediaDurationSeconds(out)) * 1000;
  const tempo = planTempo(words, durationMs, pace);
  const scaled = scaleWords(words, tempo);
  const edits = planPauses(scaled, durationMs / tempo, pace);
  await shapeVoice(out, tempo, edits);
  const final = applyEditsToWords(scaled, edits);
  const stats = paceStats(final);
  const alignment: AlignmentFile = {
    version: 1,
    source: "elevenlabs",
    audioFile: path.basename(out),
    audioSha256: sha256(readFileSync(out)),
    textSha256: sha256(voiceover),
    spokenText: spoken.text,
    words: final,
    tempo,
    edits,
    stats,
  };
  const [low, high] = pace.targetWpm;
  const warning =
    final.length >= 8 && (stats.wpm < low || stats.wpm > high)
      ? `${stats.wpm} wpm is outside ${low}-${high} even after a ${Math.round((tempo - 1) * 100)}% tempo change; add or remove words`
      : undefined;
  return { alignment, stats, tempo, warning };
};

const charactersLeftCheck = async (characters: number) => {
  if (characters === 0) return;
  const quota = await elevenLabsQuota();
  if (!quota) {
    console.warn("  ! ElevenLabs quota not checked: the API key lacks the 'User: read' permission.");
    return;
  }
  const left = quota.limit - quota.used;
  if (characters > left) {
    throw new Error(`ElevenLabs: ${characters} characters needed but only ${left} left this period (resets ${quota.resetsAt}).`);
  }
  console.log(`  ElevenLabs: ${characters} characters needed, ${left} of ${quota.limit} left (resets ${quota.resetsAt}).`);
};

export type VoiceOptions = { force?: boolean; dryRun?: boolean };

export const generateVoiceovers = async (slug: string, { force = false, dryRun = false }: VoiceOptions = {}) => {
  const video = loadVideo(slug);
  if (!video.spec) throw new Error(`${slug} is invalid. Run 'npm run validate -- ${slug}'.`);
  const { voice } = video.spec;
  const eleven = voice.provider === "elevenlabs" ? voice.elevenlabs : undefined;
  const pace = effectivePace(video.spec.pace, voice.maxPauseSeconds);
  const extension = eleven ? ELEVENLABS_EXTENSION : ".wav";

  const dir = audioDir(slug);
  mkdirSync(dir, { recursive: true });
  const manifestFile = path.join(dir, MANIFEST);
  const manifest: Manifest = existsSync(manifestFile) ? (JSON.parse(readFileSync(manifestFile, "utf8")) as Manifest) : {};

  const voiced = video.spec.scenes.filter((s): s is typeof s & { voiceover: string } => Boolean(s.voiceover));
  // A scene's own lexicon refines the video's, so a fix for one scene never re-voices the others.
  const lexiconOf = (scene: (typeof voiced)[number]) => (scene.lexicon ? { ...voice.lexicon, ...scene.lexicon } : voice.lexicon);
  const jobs: Job[] = [];
  const kept: string[] = [];
  for (const scene of voiced) {
    const lexicon = lexiconOf(scene);
    const spoken = buildSpokenText(scene.voiceover, lexicon);
    const hash = eleven ? voiceHash(spoken.text, voice, pace) : legacyHash(scene.voiceover, { ...voice, lexicon });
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
    if (existing.length && !force) {
      if (generated?.hash === hash) {
        kept.push(`${scene.id} (up to date)`);
        continue;
      }
      // Drafts made before word timings existed are kept until --force (regenerating costs credits).
      if (eleven && generated?.version === undefined && generated?.hash === legacyHash(scene.voiceover, { ...voice, lexicon })) {
        kept.push(`${scene.id} (legacy draft without word timings: 'npm run align' or --force)`);
        continue;
      }
    }
    jobs.push({ id: scene.id, voiceover: scene.voiceover, lexicon, spoken, out: path.join(dir, `${scene.id}${extension}`), hash });
  }

  const characters = jobs.reduce((n, j) => n + j.spoken.text.length, 0);
  if (dryRun) {
    return { generated: [] as string[], kept, planned: jobs.map((j) => j.id), characters, notes: [] as string[] };
  }

  const saveManifest = () => writeFileSync(manifestFile, `${JSON.stringify(manifest, null, 2)}\n`);
  const record = (job: Job, align: ManifestEntry["align"]) => {
    // Remove the previous generated draft if it had another format (e.g. .wav -> .mp3).
    for (const old of findSceneAudioFiles(slug, job.id)) if (old !== job.out) rmSync(old);
    manifest[job.id] = {
      hash: job.hash,
      size: statSync(job.out).size,
      file: path.basename(job.out),
      ...(eleven ? { version: PIPELINE_VERSION, align } : {}),
    };
  };

  const notes: string[] = [];
  if (eleven) {
    await charactersLeftCheck(characters);
    const order = voiced.map((s) => s.id);
    const spokenById = new Map(voiced.map((s) => [s.id, buildSpokenText(s.voiceover, lexiconOf(s)).text]));
    for (const job of jobs) {
      const i = order.indexOf(job.id);
      // Work on a temporary file: if anything fails, no half-made clip is left that looks like a recording.
      const tmp = path.join(dir, `.${job.id}.generating${extension}`);
      try {
        const shaped = await generateElevenLabsClip(tmp, job.voiceover, job.spoken, eleven, pace, {
          previousText: i > 0 ? spokenById.get(order[i - 1]) : undefined,
          nextText: i < order.length - 1 ? spokenById.get(order[i + 1]) : undefined,
        });
        if (!shaped.alignment && voice.maxPauseSeconds !== undefined) await tightenPauses(tmp, voice.maxPauseSeconds);
        rmSync(alignmentPath(slug, job.id), { force: true });
        renameSync(tmp, job.out);
        if (shaped.alignment) {
          writeAlignment(slug, job.id, { ...shaped.alignment, audioFile: path.basename(job.out) });
          const s = shaped.stats!;
          notes.push(`${job.id}: ${s.words} words, ${s.wpm} wpm${shaped.tempo !== 1 ? `, tempo ${shaped.tempo}x` : ""}`);
        }
        if (shaped.warning) notes.push(`${job.id}: ! ${shaped.warning}`);
        record(job, shaped.alignment ? "elevenlabs" : null);
        saveManifest(); // keep progress if a later request fails
      } finally {
        rmSync(tmp, { force: true });
      }
    }
  } else if (jobs.length) {
    runWindowsTts(jobs, voice);
    for (const job of jobs) {
      if (voice.maxPauseSeconds !== undefined) await tightenPauses(job.out, voice.maxPauseSeconds);
      rmSync(alignmentPath(slug, job.id), { force: true });
      record(job, null);
    }
    saveManifest();
  }

  return { generated: jobs.map((j) => j.id), kept, planned: [] as string[], characters, notes };
};

// ---------------------------------------------------------------------------
// Pronunciation trial: one scene voiced with several spellings of a word, to pick the fix by ear.

export const tryPronunciations = async (slug: string, sceneId: string, word: string, spellings: string[]) => {
  const spec = loadVideo(slug).spec;
  if (!spec) throw new Error(`${slug} is invalid. Run 'npm run validate -- ${slug}'.`);
  const scene = spec.scenes.find((s) => s.id === sceneId);
  if (!scene?.voiceover) throw new Error(`Scene '${sceneId}' has no voiceover.`);
  const eleven = spec.voice.provider === "elevenlabs" ? spec.voice.elevenlabs : undefined;
  if (!eleven) throw new Error("Pronunciation trials need voice.provider 'elevenlabs'.");
  const pace = effectivePace(spec.pace, spec.voice.maxPauseSeconds);
  const base = { ...spec.voice.lexicon, ...scene.lexicon };
  const variants = [word, ...spellings];
  const texts = variants.map((say) => buildSpokenText(scene.voiceover!, { ...base, [word]: say }));
  await charactersLeftCheck(texts.reduce((n, t) => n + t.text.length, 0));
  const outDir = path.join(ROOT, "out", "pronunciation", `${slug}-${sceneId}`);
  mkdirSync(outDir, { recursive: true });
  const lines: string[] = [];
  for (const [i, spoken] of texts.entries()) {
    const label = i === 0 ? "as-written" : variants[i].replace(/[^a-z0-9]+/gi, "-").toLowerCase();
    const file = path.join(outDir, `${i + 1}-${label}.mp3`);
    await generateElevenLabsClip(file, scene.voiceover, spoken, eleven, pace);
    lines.push(`${path.basename(file)}  ${word} -> "${variants[i]}"  ${spoken.text}`);
  }
  writeFileSync(path.join(outDir, "index.txt"), `${lines.join("\n")}\n`);
  return { outDir, lines };
};

// ---------------------------------------------------------------------------
// Voice bake-off: the same Hinglish paragraph in several voices, for choosing the channel voice.

export const BAKEOFF_VOICES = [
  { voiceId: "khoiAaAS0HXgHQiclUe4", name: "Ishaan" },
  { voiceId: "pOk40AXK0gYhreBApvj7", name: "Ani" },
  { voiceId: "zT03pEAEi0VHKciJODfn", name: "Raju" },
  { voiceId: "FmBhnvP58BK0vz65OOj7", name: "Viraj" },
];

export const BAKEOFF_TEXT =
  "Kya aapka trigger data load pe crash ho jaata hai? Problem hai loop ke andar SOQL query. " +
  "Ek transaction mein sirf sau queries allowed hain. Fix simple hai: query ko loop ke bahar le jao, aur results ko ek Map mein rakho.";

export const runBakeoff = async ({ voices = BAKEOFF_VOICES, text = BAKEOFF_TEXT } = {}) => {
  const project = loadProject();
  const base = project.voice?.elevenlabs;
  const pace: Pace = { targetWpm: [130, 150], sentencePauseSeconds: 0.45, commaPauseSeconds: 0.2, maxPauseSeconds: 0.7, maxTempoCorrection: 0.1, ...project.pace };
  const spoken = buildSpokenText(text, project.lexicon);
  const variants = voices.flatMap((v) => [
    { ...v, languageCode: "hi" as string | undefined, label: "hi" },
    { ...v, languageCode: undefined, label: "auto" },
  ]);
  await charactersLeftCheck(spoken.text.length * variants.length);

  const outDir = path.join(ROOT, "out", "voice-bakeoff");
  mkdirSync(outDir, { recursive: true });
  const lines: string[] = [`Text: ${text}`, ""];
  for (const [n, v] of variants.entries()) {
    const settings: ElevenLabsSettings = {
      voiceId: v.voiceId,
      voiceName: v.name,
      model: base?.model ?? "eleven_v4",
      languageCode: v.languageCode,
      stability: base?.stability ?? 0.5,
      similarityBoost: base?.similarityBoost ?? 0.75,
      style: 0,
      speed: 1,
      seed: base?.seed ?? 7,
    };
    const file = path.join(outDir, `${String(n + 1).padStart(2, "0")}-${v.name.toLowerCase()}-${v.label}.mp3`);
    const shaped = await generateElevenLabsClip(file, text, spoken, settings, pace);
    const line = `${path.basename(file)}  ${v.name} (${v.voiceId}) language_code=${v.languageCode ?? "none"}  ${
      shaped.stats ? `${shaped.stats.wpm} wpm, tempo ${shaped.tempo}x` : "no timings"
    }`;
    lines.push(line);
    console.log(`  ${line}`);
  }
  writeFileSync(path.join(outDir, "index.txt"), `${lines.join("\n")}\n`);
  return outDir;
};
