// Word timings for voiceovers: from TTS character timings to caption words, plus the pause and
// tempo edits that shape a generated clip while keeping every word timing exact.
// Shared with Node - imports must keep their .ts extension; no React/Remotion imports.
import type { Pace } from "../schema/video.ts";
import type { Word, WordSource } from "./meta.ts";
import { stripAudioTags } from "./timing.ts";

const AUDIO_TAG = /(\[[^\]]*\])/;

// Caption words of a voiceover, in order. Audio tags are direction, never words.
export const captionWords = (voiceover: string): string[] =>
  stripAudioTags(voiceover).split(/\s+/).filter(Boolean);

// ---------------------------------------------------------------------------
// Spoken text (what the TTS receives) with the character range of each caption word.

export type SpokenText = {
  text: string;
  // [start, end) in `text` for every caption word, in order.
  ranges: Array<[number, number]>;
};

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const wordRegex = (word: string) => new RegExp(`\\b${escapeRegex(word)}\\b`, "g");
const LEADING = /^[^\p{L}\p{N}]*/u;
const TRAILING = /[^\p{L}\p{N}]*$/u;

type Segment = { tag: string } | { words: string[] };

const segments = (voiceover: string): Segment[] =>
  voiceover
    .split(AUDIO_TAG)
    .flatMap((part): Segment[] => {
      if (AUDIO_TAG.test(part) && part.startsWith("[") && part.endsWith("]")) return [{ tag: part }];
      const words = part.split(/\s+/).filter(Boolean);
      return words.length ? [{ words }] : [];
    });

// Multi-word lexicon entry starting at tokens[i]: returns how many tokens it covers and the spoken text.
const matchPhrase = (tokens: string[], i: number, phrases: Array<[string, string]>) => {
  for (const [key, say] of phrases) {
    const count = key.split(/\s+/).length;
    if (i + count > tokens.length) continue;
    const candidate = tokens.slice(i, i + count).join(" ");
    const lead = candidate.match(LEADING)![0].length;
    const trail = candidate.match(TRAILING)![0].length;
    const re = new RegExp(`\\b${escapeRegex(key)}\\b`);
    const m = re.exec(candidate);
    if (m && m.index <= lead && m.index + m[0].length >= candidate.length - trail) {
      return { count, spoken: candidate.replace(re, say) };
    }
  }
  return null;
};

export const buildSpokenText = (voiceover: string, lexicon: Record<string, string>): SpokenText => {
  const entries = Object.entries(lexicon);
  const phrases = entries.filter(([k]) => /\s/.test(k.trim())).sort((a, b) => b[0].length - a[0].length);
  const singles = entries.filter(([k]) => !/\s/.test(k.trim()));
  const applySingles = (token: string) => singles.reduce((acc, [k, say]) => acc.replace(wordRegex(k), say), token);

  const pieces: string[] = [];
  const ranges: Array<[number, number]> = [];
  let length = 0;
  const push = (piece: string) => {
    const start = length + (pieces.length ? 1 : 0);
    pieces.push(piece);
    length = start + piece.length;
    return start;
  };

  for (const segment of segments(voiceover)) {
    if ("tag" in segment) {
      push(segment.tag);
      continue;
    }
    const tokens = segment.words;
    for (let i = 0; i < tokens.length; ) {
      const phrase = matchPhrase(tokens, i, phrases);
      if (phrase) {
        const start = push(phrase.spoken);
        // Share the spoken range between the original words, by their length.
        const originals = tokens.slice(i, i + phrase.count);
        const total = originals.reduce((n, w) => n + w.length, 0);
        let cursor = start;
        originals.forEach((w, k) => {
          const end = k === originals.length - 1 ? start + phrase.spoken.length : cursor + Math.round((phrase.spoken.length * w.length) / total);
          ranges.push([cursor, end]);
          cursor = end;
        });
        i += phrase.count;
        continue;
      }
      const spoken = applySingles(tokens[i]);
      const start = push(spoken);
      ranges.push([start, start + spoken.length]);
      i++;
    }
  }
  return { text: pieces.join(" "), ranges };
};

// ---------------------------------------------------------------------------
// Character timings -> caption word timings.

export type CharAlignment = {
  characters: string[];
  character_start_times_seconds: number[];
  character_end_times_seconds: number[];
};

const MAX_DIFF_CELLS = 4_000_000;
export const MIN_ALIGNMENT_MATCH = 0.98;
const WORD_CHAR = /[\p{L}\p{N}]/u;

// Index map from `a` to `b` via the longest common subsequence (-1 = no counterpart).
const lcsMap = (a: string, b: string): Int32Array | null => {
  const n = a.length;
  const m = b.length;
  if (n * m > MAX_DIFF_CELLS) return null;
  const dp = new Int32Array((n + 1) * (m + 1));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * (m + 1) + j] =
        a[i] === b[j] ? dp[(i + 1) * (m + 1) + j + 1] + 1 : Math.max(dp[(i + 1) * (m + 1) + j], dp[i * (m + 1) + j + 1]);
    }
  }
  const map = new Int32Array(n).fill(-1);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      map[i++] = j++;
    } else if (dp[(i + 1) * (m + 1) + j] >= dp[i * (m + 1) + j + 1]) {
      i++;
    } else {
      j++;
    }
  }
  return map;
};

// Null when the alignment doesn't describe this text (then callers fall back to the estimator).
export const wordsFromAlignment = (spoken: SpokenText, captions: string[], alignment: CharAlignment): Word[] | null => {
  if (captions.length !== spoken.ranges.length) return null;
  // Flatten (an alignment entry may hold more than one UTF-16 unit).
  let aligned = "";
  const starts: number[] = [];
  const ends: number[] = [];
  alignment.characters.forEach((c, k) => {
    for (let u = 0; u < c.length; u++) {
      aligned += c[u];
      starts.push(alignment.character_start_times_seconds[k] ?? 0);
      ends.push(alignment.character_end_times_seconds[k] ?? 0);
    }
  });

  let map: Int32Array | null;
  if (aligned === spoken.text) {
    map = Int32Array.from({ length: aligned.length }, (_, i) => i);
  } else {
    map = lcsMap(spoken.text, aligned);
    if (!map) return null;
    let wanted = 0;
    let found = 0;
    for (let i = 0; i < spoken.text.length; i++) {
      if (/\s/.test(spoken.text[i])) continue;
      wanted++;
      if (map[i] >= 0) found++;
    }
    if (wanted === 0 || found / wanted < MIN_ALIGNMENT_MATCH) return null;
  }

  const raw = spoken.ranges.map(([a, b], w): Word | null => {
    // Time a word by its letters and digits: ElevenLabs puts the pause after a word inside its
    // punctuation (or the following space), which would otherwise stretch the word into the pause.
    const span = (letters: boolean) => {
      let s = Number.POSITIVE_INFINITY;
      let e = Number.NEGATIVE_INFINITY;
      for (let i = a; i < b; i++) {
        const j = map![i];
        const c = spoken.text[i];
        if (j < 0 || /\s/.test(c) || (letters && !WORD_CHAR.test(c))) continue;
        s = Math.min(s, starts[j]);
        e = Math.max(e, ends[j]);
      }
      return Number.isFinite(s) ? { s, e } : null;
    };
    const t = span(true) ?? span(false);
    return t ? { text: captions[w], startMs: Math.round(t.s * 1000), endMs: Math.round(t.e * 1000) } : null;
  });
  return fillAndOrder(raw, captions);
};

// ---------------------------------------------------------------------------
// Silence snapping: TTS and Whisper word edges are only accurate to about ±150 ms, but pauses are
// plainly visible in the audio. Where a silent run sits between two words, the first word ends where
// the silence starts and the next word starts where it ends.

export type Span = [number, number];

const SNAP_SEARCH_MS = 300;
const SNAP_MARGIN_MS = 30;

export const snapToSilences = (words: readonly Word[], silences: readonly Span[]): Word[] => {
  const out = words.map((w) => ({ ...w }));
  if (out.length === 0) return out;
  const lead = silences.find(([a]) => a <= 10);
  if (lead && lead[1] > out[0].startMs - SNAP_SEARCH_MS && lead[1] < out[0].endMs - SNAP_MARGIN_MS) out[0].startMs = lead[1];
  for (let i = 0; i < out.length - 1; i++) {
    const cur = out[i];
    const next = out[i + 1];
    const candidates = silences.filter(
      ([a, b]) =>
        a > cur.startMs + SNAP_MARGIN_MS &&
        b < next.endMs - SNAP_MARGIN_MS &&
        a < next.startMs + SNAP_SEARCH_MS &&
        b > cur.endMs - SNAP_SEARCH_MS,
    );
    if (!candidates.length) continue;
    const [a, b] = candidates.reduce((best, run) => (run[1] - run[0] > best[1] - best[0] ? run : best));
    cur.endMs = a;
    next.startMs = b;
  }
  const last = out[out.length - 1];
  const tail = silences.find(([a, b]) => a > last.startMs + SNAP_MARGIN_MS && a < last.endMs + SNAP_SEARCH_MS && b >= a);
  if (tail && silences[silences.length - 1] === tail) last.endMs = tail[0];
  return out;
};

// Missing words share the gap between their neighbours evenly; times never run backwards.
const fillAndOrder = (raw: Array<Word | null>, captions: string[]): Word[] => {
  const out: Word[] = [];
  let i = 0;
  while (i < raw.length) {
    const word = raw[i];
    const prevEnd = out.length ? out[out.length - 1].endMs : 0;
    if (word) {
      const startMs = Math.max(word.startMs, out.length ? out[out.length - 1].startMs : 0);
      out.push({ text: word.text, startMs, endMs: Math.max(word.endMs, startMs) });
      i++;
      continue;
    }
    let j = i;
    while (j < raw.length && !raw[j]) j++;
    const next = raw[j];
    const from = prevEnd;
    const to = Math.max(from, next ? next.startMs : from + 250 * (j - i));
    const step = (to - from) / (j - i);
    for (let k = i; k < j; k++) {
      out.push({ text: captions[k], startMs: Math.round(from + step * (k - i)), endMs: Math.round(from + step * (k - i + 1)) });
    }
    i = j;
  }
  return out;
};

// ---------------------------------------------------------------------------
// Script words <- words heard by speech recognition (Whisper), for recordings and old drafts.

const norm = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");

const similarity = (a: string, b: string) => {
  if (!a || !b) return 0;
  const prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let diag = prev[0];
    prev[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const tmp = prev[j];
      prev[j] = Math.min(prev[j] + 1, prev[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1));
      diag = tmp;
    }
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
};

const matchScore = (script: string, heard: string) => {
  const a = norm(script);
  const b = norm(heard);
  if (a === b) return 3;
  if (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a))) return 2;
  return similarity(a, b) >= 0.7 ? 1 : -2;
};

// Needleman-Wunsch over words; unmatched script words share the time around them.
export const alignHeardWords = (script: readonly string[], heard: readonly Word[]): Word[] => {
  const n = script.length;
  const m = heard.length;
  const GAP = -1;
  const dp = Array.from({ length: n + 1 }, (_, i) => Float64Array.from({ length: m + 1 }, (__, j) => (i + j) * GAP));
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      dp[i][j] = Math.max(dp[i - 1][j - 1] + matchScore(script[i - 1], heard[j - 1].text), dp[i - 1][j] + GAP, dp[i][j - 1] + GAP);
    }
  }
  const raw: Array<Word | null> = Array.from({ length: n }, () => null);
  let i = n;
  let j = m;
  while (i > 0 && j > 0) {
    const s = matchScore(script[i - 1], heard[j - 1].text);
    if (dp[i][j] === dp[i - 1][j - 1] + s) {
      if (s > 0) raw[i - 1] = { text: script[i - 1], startMs: heard[j - 1].startMs, endMs: heard[j - 1].endMs };
      i--;
      j--;
    } else if (dp[i][j] === dp[i - 1][j] + GAP) {
      i--;
    } else {
      j--;
    }
  }
  return fillAndOrder(raw, [...script]);
};

// ---------------------------------------------------------------------------
// Pause and tempo shaping. Edits refer to the clip's timeline before they are applied, sorted by time:
// deltaMs > 0 inserts silence at atMs; deltaMs < 0 removes |deltaMs| ms starting at atMs.

export type TimeEdit = { atMs: number; deltaMs: number; reason: string };

export const remapMs = (t: number, edits: readonly TimeEdit[]): number => {
  let shift = 0;
  for (const e of edits) {
    if (e.deltaMs >= 0) {
      if (t >= e.atMs) shift += e.deltaMs;
    } else {
      const end = e.atMs - e.deltaMs;
      if (t >= end) shift += e.deltaMs;
      else if (t > e.atMs) shift -= t - e.atMs;
    }
  }
  return Math.round(t + shift);
};

export const applyEditsToWords = (words: readonly Word[], edits: readonly TimeEdit[]): Word[] =>
  words.map((w) => ({ text: w.text, startMs: remapMs(w.startMs, edits), endMs: remapMs(w.endMs, edits) }));

// Speeding audio up by `tempo` (1.05 = 5% faster) divides every time by it.
export const scaleWords = (words: readonly Word[], tempo: number): Word[] =>
  words.map((w) => ({ text: w.text, startMs: Math.round(w.startMs / tempo), endMs: Math.round(w.endMs / tempo) }));

const SENTENCE_END = /[.?!…]["'”’)\]]*$/;
const CLAUSE_END = /[,;:]["'”’)\]]*$/;
export const LEAD_MS = 60;
export const TAIL_MS = 120;
const MIN_EDIT_MS = 20;
// Keep this much of every pause next to speech (breath tails); only the middle is cut.
const EDGE_KEEP_MS = 40;

const targetGapMs = (word: string, gapMs: number, pace: Pace) => {
  if (SENTENCE_END.test(word)) return pace.sentencePauseSeconds * 1000;
  const max = pace.maxPauseSeconds * 1000;
  if (CLAUSE_END.test(word)) return Math.min(max, Math.max(gapMs, pace.commaPauseSeconds * 1000));
  return Math.min(gapMs, max);
};

export const planPauses = (words: readonly Word[], durationMs: number, pace: Pace): TimeEdit[] => {
  if (words.length === 0) return [];
  const edits: TimeEdit[] = [];
  const lead = words[0].startMs;
  if (lead - LEAD_MS > MIN_EDIT_MS) edits.push({ atMs: 0, deltaMs: -(lead - LEAD_MS), reason: "lead" });

  for (let i = 0; i < words.length - 1; i++) {
    const end = words[i].endMs;
    const gap = Math.max(0, words[i + 1].startMs - end);
    const delta = Math.round(targetGapMs(words[i].text, gap, pace) - gap);
    if (Math.abs(delta) < MIN_EDIT_MS) continue;
    if (delta > 0) {
      edits.push({ atMs: Math.round(end + gap / 2), deltaMs: delta, reason: SENTENCE_END.test(words[i].text) ? "sentence-pause" : "clause-pause" });
    } else {
      const removable = Math.min(-delta, gap - 2 * EDGE_KEEP_MS);
      if (removable < MIN_EDIT_MS) continue;
      edits.push({ atMs: Math.round(end + (gap - removable) / 2), deltaMs: -removable, reason: "trim-pause" });
    }
  }

  const last = words[words.length - 1].endMs;
  const tail = durationMs - last;
  if (tail - TAIL_MS > MIN_EDIT_MS) edits.push({ atMs: last + TAIL_MS, deltaMs: -(tail - TAIL_MS), reason: "tail" });
  return edits;
};

export type PaceStats = { words: number; speechMs: number; wpm: number };

// Pace from the first word's start to the last word's end (lead/tail silence excluded).
export const paceStats = (words: readonly Word[]): PaceStats => {
  if (words.length === 0) return { words: 0, speechMs: 0, wpm: 0 };
  const speechMs = Math.max(1, words[words.length - 1].endMs - words[0].startMs);
  return { words: words.length, speechMs, wpm: Math.round((words.length / speechMs) * 60000) };
};

// Too few words for a meaningful rate: never re-time these clips.
export const MIN_WORDS_FOR_TEMPO = 8;

// Tempo (1 = unchanged) that brings the shaped clip into the wpm band, limited by maxTempoCorrection.
export const planTempo = (words: readonly Word[], durationMs: number, pace: Pace): number => {
  if (words.length < MIN_WORDS_FOR_TEMPO || pace.maxTempoCorrection === 0) return 1;
  const [low, high] = pace.targetWpm;
  let tempo = 1;
  for (let k = 0; k < 6; k++) {
    const scaled = scaleWords(words, tempo);
    const shaped = applyEditsToWords(scaled, planPauses(scaled, durationMs / tempo, pace));
    const { wpm } = paceStats(shaped);
    if (wpm >= low && wpm <= high) break;
    const target = wpm < low ? low : high;
    tempo = Math.min(1 + pace.maxTempoCorrection, Math.max(1 - pace.maxTempoCorrection, (tempo * target) / wpm));
  }
  return Math.round(tempo * 1000) / 1000;
};

// ---------------------------------------------------------------------------
// audio/<scene-id>.align.json

export type AlignmentFile = {
  version: 1;
  source: WordSource;
  audioFile: string;
  audioSha256: string;
  textSha256: string;
  spokenText: string;
  words: Word[];
  tempo: number;
  edits: TimeEdit[];
  stats: PaceStats;
};
