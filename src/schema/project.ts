// Channel-wide defaults (project.json at the repo root) and how they merge into a video.json.
// Shared by the Remotion bundle AND the Node engine: keep imports to packages or
// relative paths WITH the .ts extension, and never import React/Remotion here.
import { z } from "zod";
import { captionPagesSchema, LANGUAGES, paceSchema, videoSchema, voiceSchema } from "./video.ts";

export const projectSchema = z.strictObject({
  $schema: z.string().optional(),
  language: z.enum(LANGUAGES).default("hi-Latn").describe("Default language of new videos (video.json can override)."),
  voice: voiceSchema.partial().optional().describe("Default voice. A video's elevenlabs block with its own voiceId replaces this one."),
  lexicon: z
    .record(z.string(), z.string())
    .default({})
    .describe("Pronunciation fixes for every video, e.g. { \"SOQL\": \"so-quel\" }. A video's voice.lexicon wins."),
  pace: paceSchema.partial().optional(),
  captionPages: captionPagesSchema.partial().optional(),
  budget: z
    .object({
      monthlyUsd: z.number().min(0).default(10).describe("Cap for ALL paid APIs together (USD per calendar month)."),
      elevenlabsPlanUsd: z.number().min(0).default(6).describe("ElevenLabs subscription, counted against the cap first."),
    })
    .prefault({}),
});

export type ProjectSpec = z.output<typeof projectSchema>;

type Json = Record<string, unknown>;
const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const obj = (v: unknown): Json => (isObject(v) ? v : {});

const mergeVoice = (project: ProjectSpec, video: unknown): Json => {
  const base = obj(project.voice);
  const own = obj(video);
  const ownEleven = isObject(own.elevenlabs) ? own.elevenlabs : undefined;
  const baseEleven = isObject(base.elevenlabs) ? base.elevenlabs : undefined;
  // A video that names its own ElevenLabs voice keeps its settings as they are; otherwise it tweaks the default.
  const elevenlabs = ownEleven && typeof ownEleven.voiceId === "string" ? ownEleven : { ...baseEleven, ...ownEleven };
  return {
    ...base,
    ...own,
    lexicon: { ...project.lexicon, ...obj(base.lexicon), ...obj(own.lexicon) },
    ...(Object.keys(elevenlabs).length ? { elevenlabs } : {}),
  };
};

// Raw video.json + project defaults -> input for videoSchema. Fields set in video.json always win.
export const resolveVideoInput = (raw: unknown, project: ProjectSpec): unknown => {
  if (!isObject(raw)) return raw;
  return {
    ...raw,
    language: raw.language ?? project.language,
    voice: mergeVoice(project, raw.voice),
    pace: { ...project.pace, ...obj(raw.pace) },
    captionPages: { ...project.captionPages, ...obj(raw.captionPages) },
  };
};

export const parseVideo = (raw: unknown, project: ProjectSpec) => videoSchema.safeParse(resolveVideoInput(raw, project));

export const parseProject = (raw: unknown) => projectSchema.safeParse(raw ?? {});
