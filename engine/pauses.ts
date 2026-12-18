// Shortens long pauses in generated voiceover drafts (STYLE.md: trim pauses to about 0.15 s).
// Decoding and encoding use Remotion's bundled FFmpeg (offline); the silence detection is plain JS.
import { mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import type { TimeEdit } from "../src/lib/alignment.ts";
import { ffmpeg } from "./master.ts";

const SAMPLE_RATE = 48000;
const WINDOW_SECONDS = 0.01;
const SILENCE_DB = -40;
const LEAD_SECONDS = 0.05;

// Sample ranges [start, end) to keep so that no silent run (window RMS below `thresholdDb`) lasts
// longer than `maxPause` seconds. Leading/trailing silence is cut to LEAD_SECONDS / `maxPause`.
export const keptRanges = (
  samples: Float32Array,
  sampleRate: number,
  maxPause: number,
  thresholdDb = SILENCE_DB,
): Array<[number, number]> => {
  const win = Math.max(1, Math.round(sampleRate * WINDOW_SECONDS));
  const windows = Math.ceil(samples.length / win);
  const limit = 10 ** (thresholdDb / 20);
  const silent = Array.from({ length: windows }, (_, w) => {
    let sum = 0;
    const end = Math.min(samples.length, (w + 1) * win);
    for (let i = w * win; i < end; i++) sum += samples[i] * samples[i];
    return Math.sqrt(sum / Math.max(1, end - w * win)) < limit;
  });

  const keep = Math.round(maxPause * sampleRate);
  const lead = Math.round(LEAD_SECONDS * sampleRate);
  const ranges: Array<[number, number]> = [];
  let cursor = 0;
  let w = 0;
  while (w < windows) {
    if (!silent[w]) {
      w++;
      continue;
    }
    const runStart = w * win;
    while (w < windows && silent[w]) w++;
    const runEnd = Math.min(samples.length, w * win);
    const atStart = runStart === 0;
    const atEnd = runEnd === samples.length;
    const allowed = atStart ? lead : keep;
    if (runEnd - runStart <= allowed) continue;
    // Keep the edges of the pause next to speech (breath tails), drop the middle.
    const before = atStart ? 0 : atEnd ? allowed : Math.floor(allowed / 2);
    const after = atStart ? allowed : atEnd ? 0 : allowed - before;
    if (runStart + before > cursor) ranges.push([cursor, runStart + before]);
    cursor = runEnd - after;
  }
  if (cursor < samples.length) ranges.push([cursor, samples.length]);
  return ranges;
};

// Minimal 16-bit mono PCM WAV read/write (FFmpeg's raw muxers are not in Remotion's build).
const readWav = (bytes: Buffer) => {
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    if (id === "data") {
      const end = Math.min(bytes.length, offset + 8 + size);
      const samples = new Float32Array((end - offset - 8) >> 1);
      for (let i = 0; i < samples.length; i++) samples[i] = bytes.readInt16LE(offset + 8 + i * 2) / 32768;
      return samples;
    }
    offset += 8 + size + (size % 2);
  }
  throw new Error("WAV has no data chunk.");
};

const writeWav = (samples: Float32Array, sampleRate: number) => {
  const data = samples.length * 2;
  const out = Buffer.alloc(44 + data);
  out.write("RIFF", 0, "ascii");
  out.writeUInt32LE(36 + data, 4);
  out.write("WAVEfmt ", 8, "ascii");
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(sampleRate, 24);
  out.writeUInt32LE(sampleRate * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write("data", 36, "ascii");
  out.writeUInt32LE(data, 40);
  for (let i = 0; i < samples.length; i++) {
    out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, samples[i])) * 32767), 44 + i * 2);
  }
  return out;
};

export const tightenPauses = async (file: string, maxPause: number) => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-pauses-"));
  try {
    const decoded = path.join(tmp, "in.wav");
    await ffmpeg(["-hide_banner", "-y", "-i", file, "-ac", "1", "-ar", String(SAMPLE_RATE), "-c:a", "pcm_s16le", decoded]);
    const samples = readWav(readFileSync(decoded));
    const ranges = keptRanges(samples, SAMPLE_RATE, maxPause);
    const total = ranges.reduce((n, [a, b]) => n + (b - a), 0);
    const out = new Float32Array(total);
    let offset = 0;
    for (const [a, b] of ranges) {
      out.set(samples.subarray(a, b), offset);
      offset += b - a;
    }
    const trimmed = path.join(tmp, "out.wav");
    writeFileSync(trimmed, writeWav(out, SAMPLE_RATE));
    const encoded = path.join(tmp, `out${path.extname(file)}`);
    await ffmpeg(["-hide_banner", "-y", "-i", trimmed, encoded]);
    renameSync(encoded, file);
    return { before: samples.length / SAMPLE_RATE, after: total / SAMPLE_RATE };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};

const FADE_SECONDS = 0.005;

const fade = (samples: Float32Array, from: number, length: number, fadeIn: boolean) => {
  for (let i = 0; i < length; i++) {
    const k = from + i;
    if (k < 0 || k >= samples.length) continue;
    const gain = fadeIn ? i / length : 1 - i / length;
    samples[k] *= gain;
  }
};

// Applies pause edits (see src/lib/alignment.ts TimeEdit) to samples. Inserted pauses are digital
// silence; cut points get a short fade so they never click.
export const applyTimeEdits = (samples: Float32Array, sampleRate: number, edits: readonly TimeEdit[]): Float32Array => {
  const at = (ms: number) => Math.min(samples.length, Math.max(0, Math.round((ms * sampleRate) / 1000)));
  const fadeLength = Math.max(1, Math.round(FADE_SECONDS * sampleRate));
  const total = edits.reduce((n, e) => n + Math.round((e.deltaMs * sampleRate) / 1000), samples.length);
  const out = new Float32Array(Math.max(0, total));
  let cursor = 0;
  let offset = 0;
  const copy = (end: number) => {
    const part = samples.subarray(cursor, Math.max(cursor, end));
    out.set(part.subarray(0, Math.max(0, Math.min(part.length, out.length - offset))), offset);
    offset += part.length;
    cursor = Math.max(cursor, end);
  };
  for (const edit of [...edits].sort((a, b) => a.atMs - b.atMs)) {
    copy(at(edit.atMs));
    const n = Math.round((Math.abs(edit.deltaMs) * sampleRate) / 1000);
    fade(out, offset - fadeLength, fadeLength, false);
    if (edit.deltaMs > 0) {
      offset += n; // zeros
    } else {
      cursor = Math.min(samples.length, cursor + n);
    }
    const before = offset;
    copy(Math.min(samples.length, cursor + fadeLength));
    fade(out, before, offset - before, true);
  }
  copy(samples.length);
  return out.subarray(0, Math.min(out.length, offset));
};

// Re-times a generated voiceover in place: optional tempo change, then the pause edits.
export const shapeVoice = async (file: string, tempo: number, edits: readonly TimeEdit[]) => {
  const tmp = mkdtempSync(path.join(os.tmpdir(), "ts-shape-"));
  try {
    const decoded = path.join(tmp, "in.wav");
    const tempoFilter = Math.abs(tempo - 1) > 0.0005 ? ["-af", `atempo=${tempo}`] : [];
    await ffmpeg(["-hide_banner", "-y", "-i", file, ...tempoFilter, "-ac", "1", "-ar", String(SAMPLE_RATE), "-c:a", "pcm_s16le", decoded]);
    const shaped = applyTimeEdits(readWav(readFileSync(decoded)), SAMPLE_RATE, edits);
    const wav = path.join(tmp, "out.wav");
    writeFileSync(wav, writeWav(shaped, SAMPLE_RATE));
    const encoded = path.join(tmp, `out${path.extname(file)}`);
    const quality = path.extname(file).toLowerCase() === ".mp3" ? ["-q:a", "2"] : [];
    await ffmpeg(["-hide_banner", "-y", "-i", wav, ...quality, encoded]);
    renameSync(encoded, file);
    return { durationMs: Math.round((shaped.length / SAMPLE_RATE) * 1000) };
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
};