// ElevenLabs text-to-speech with character timings (cloud; needs ELEVENLABS_API_KEY in .env).
// Docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps
//       https://elevenlabs.io/docs/api-reference/text-to-dialogue/convert-with-timestamps
import type { CharAlignment } from "../src/lib/alignment.ts";
import type { VideoSpec } from "../src/schema/video.ts";

export type ElevenLabsSettings = NonNullable<VideoSpec["voice"]["elevenlabs"]>;

const API = "https://api.elevenlabs.io";
// MP3 works on every plan (WAV/PCM at 44.1 kHz needs the Pro plan).
const OUTPUT_FORMAT = "mp3_44100_128";
export const ELEVENLABS_EXTENSION = ".mp3";
const CONTEXT_CHARS = 100;
const RETRIES = 3;

const apiKey = () => {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) {
    throw new Error("ELEVENLABS_API_KEY is not set. Add it to .env in the repo root (see SETUP.md).");
  }
  return key;
};

class ElevenLabsError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const call = async (url: string, init: RequestInit = {}) => {
  for (let attempt = 1; ; attempt++) {
    const res = await fetch(url, { ...init, headers: { "xi-api-key": apiKey(), ...init.headers } });
    if (res.ok) return res;
    const detail = (await res.text()).replace(/\s+/g, " ").slice(0, 400);
    const retryable = res.status === 429 || res.status >= 500;
    if (!retryable || attempt >= RETRIES) {
      throw new ElevenLabsError(res.status, `ElevenLabs ${res.status} ${res.statusText}: ${detail}`);
    }
    await sleep(1000 * 2 ** attempt);
  }
};

// Eleven v4 is only served by the text-to-dialogue endpoint (one speaker is fine).
const usesDialogueEndpoint = (model: string) => model.startsWith("eleven_v4");
const isV3OrLater = (model: string) => /^eleven_v[3-9]/.test(model);
// language_code is not accepted by the multilingual v2 models.
const acceptsLanguageCode = (model: string) => !model.startsWith("eleven_multilingual_v2");

export type SpeechContext = {
  // Neighbouring scenes' text, so the delivery flows across cuts.
  previousText?: string;
  nextText?: string;
};

export type TimedSpeech = {
  audio: Buffer;
  alignment: CharAlignment | null;
};

const tail = (s: string | undefined) => (s ? s.slice(-CONTEXT_CHARS) : undefined);
const head = (s: string | undefined) => (s ? s.slice(0, CONTEXT_CHARS) : undefined);

const requestBody = (text: string, s: ElevenLabsSettings, ctx: SpeechContext | null) => {
  const seed = s.seed === undefined ? {} : { seed: s.seed };
  const language = s.languageCode && acceptsLanguageCode(s.model) ? { language_code: s.languageCode } : {};
  if (usesDialogueEndpoint(s.model)) {
    return {
      url: `${API}/v1/text-to-dialogue/with-timestamps?output_format=${OUTPUT_FORMAT}`,
      body: {
        inputs: [{ text, voice_id: s.voiceId }],
        model_id: s.model,
        settings: { stability: s.stability, similarity: s.similarityBoost },
        ...language,
        ...(ctx ? { previous_text: tail(ctx.previousText), future_text: head(ctx.nextText) } : {}),
        ...seed,
      },
    };
  }
  return {
    url: `${API}/v1/text-to-speech/${encodeURIComponent(s.voiceId)}/with-timestamps?output_format=${OUTPUT_FORMAT}`,
    body: {
      text,
      model_id: s.model,
      // v3+ ignores style/speed and is directed with audio tags instead.
      voice_settings: isV3OrLater(s.model)
        ? { stability: s.stability, similarity_boost: s.similarityBoost }
        : { stability: s.stability, similarity_boost: s.similarityBoost, style: s.style, speed: s.speed, use_speaker_boost: true },
      ...language,
      ...(ctx ? { previous_text: ctx.previousText, next_text: ctx.nextText } : {}),
      ...seed,
    },
  };
};

type TimestampResponse = { audio_base64: string; alignment?: CharAlignment | null };

export const elevenLabsSpeechWithTimestamps = async (
  text: string,
  settings: ElevenLabsSettings,
  context: SpeechContext = {},
): Promise<TimedSpeech> => {
  const send = async (ctx: SpeechContext | null) => {
    const { url, body } = requestBody(text, settings, ctx);
    const res = await call(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return (await res.json()) as TimestampResponse;
  };
  const hasContext = Boolean(context.previousText || context.nextText);
  let json: TimestampResponse;
  try {
    json = await send(hasContext ? context : null);
  } catch (e) {
    // Continuity context is "not supported by every model": retry once without it.
    if (!(hasContext && e instanceof ElevenLabsError && (e.status === 400 || e.status === 422))) throw e;
    json = await send(null);
  }
  return { audio: Buffer.from(json.audio_base64, "base64"), alignment: json.alignment ?? null };
};

// Characters left this billing period, or null when the key may not read the subscription.
export const elevenLabsQuota = async (): Promise<{ used: number; limit: number; resetsAt: string | null } | null> => {
  try {
    const res = await call(`${API}/v1/user/subscription`);
    const sub = (await res.json()) as { character_count: number; character_limit: number; next_character_count_reset_unix?: number };
    const reset = sub.next_character_count_reset_unix;
    return {
      used: sub.character_count,
      limit: sub.character_limit,
      resetsAt: reset ? new Date(reset * 1000).toISOString().slice(0, 10) : null,
    };
  } catch (e) {
    if (e instanceof ElevenLabsError && (e.status === 401 || e.status === 403)) return null;
    throw e;
  }
};

type VoiceList = {
  voices: {
    voice_id: string;
    name: string;
    category?: string;
    labels?: Record<string, string>;
    description?: string | null;
  }[];
};

export const listElevenLabsVoices = async () => {
  const res = await call(`${API}/v2/voices?page_size=100`);
  const { voices } = (await res.json()) as VoiceList;
  return voices.map((v) => {
    const labels = Object.values(v.labels ?? {}).filter(Boolean).join(", ");
    return `${v.voice_id}  ${v.name}${labels ? `  (${labels})` : ""}`;
  });
};
