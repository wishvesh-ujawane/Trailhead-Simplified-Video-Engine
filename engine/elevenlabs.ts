// ElevenLabs text-to-speech for draft voiceovers (cloud; needs ELEVENLABS_API_KEY in .env).
// Docs: https://elevenlabs.io/docs/api-reference/text-to-speech/convert
import type { VideoSpec } from "../src/schema/video.ts";

export type ElevenLabsSettings = NonNullable<VideoSpec["voice"]["elevenlabs"]>;

const API = "https://api.elevenlabs.io";
// MP3 works on every plan (WAV/PCM at 44.1 kHz needs the Pro plan).
const OUTPUT_FORMAT = "mp3_44100_128";
export const ELEVENLABS_EXTENSION = ".mp3";

const apiKey = () => {
  const key = process.env.ELEVENLABS_API_KEY?.trim();
  if (!key) {
    throw new Error("ELEVENLABS_API_KEY is not set. Add it to .env in the repo root (see SETUP.md).");
  }
  return key;
};

const call = async (url: string, init: RequestInit = {}) => {
  const res = await fetch(url, { ...init, headers: { "xi-api-key": apiKey(), ...init.headers } });
  if (!res.ok) {
    const detail = (await res.text()).replace(/\s+/g, " ").slice(0, 400);
    throw new Error(`ElevenLabs ${res.status} ${res.statusText}: ${detail}`);
  }
  return res;
};

// Eleven v4 is only served by the text-to-dialogue endpoint (one speaker is fine).
const usesDialogueEndpoint = (model: string) => model.startsWith("eleven_v4");
const isV3OrLater = (model: string) => /^eleven_v[3-9]/.test(model);

export const elevenLabsSpeech = async (text: string, s: ElevenLabsSettings): Promise<Buffer> => {
  const seed = s.seed === undefined ? {} : { seed: s.seed };
  const [url, body] = usesDialogueEndpoint(s.model)
    ? [
        `${API}/v1/text-to-dialogue?output_format=${OUTPUT_FORMAT}`,
        { inputs: [{ text, voice_id: s.voiceId }], model_id: s.model, settings: { stability: s.stability }, ...seed },
      ]
    : [
        `${API}/v1/text-to-speech/${encodeURIComponent(s.voiceId)}?output_format=${OUTPUT_FORMAT}`,
        {
          text,
          model_id: s.model,
          // v3+ ignores style/speed and is directed with audio tags instead.
          voice_settings: isV3OrLater(s.model)
            ? { stability: s.stability, similarity_boost: s.similarityBoost }
            : {
                stability: s.stability,
                similarity_boost: s.similarityBoost,
                style: s.style,
                speed: s.speed,
                use_speaker_boost: true,
              },
          ...seed,
        },
      ];
  const res = await call(url, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify(body),
  });
  return Buffer.from(await res.arrayBuffer());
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
