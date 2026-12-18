// Content contract for videos/<slug>/video.json.
// Shared by the Remotion bundle AND the Node engine: keep imports to packages or
// relative paths WITH the .ts extension, and never import React/Remotion here.
import { z } from "zod";

const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const text = (max: number) => z.string().trim().min(1).max(max);

const sfxCue = z.object({
  file: z
    .string()
    .min(1)
    .describe("File inside videos/<slug>/audio/, e.g. 'sfx/pop.wav'."),
  cue: z
    .string()
    .trim()
    .min(1)
    .optional()
    .describe("Voiceover word that triggers the sound (same matching as scene cues)."),
  atSeconds: z
    .number()
    .min(0)
    .optional()
    .describe("Seconds after the scene starts. Used when there is no cue (default 0)."),
  volume: z.number().min(0).max(1).default(0.5),
});

const sceneBase = {
  id: z
    .string()
    .regex(kebab, "Scene id must be kebab-case, e.g. 'hook' or 'code-1'.")
    .describe("Unique per video. Voiceover file: audio/<id>.wav|mp3|m4a"),
  voiceover: text(600)
    .optional()
    .describe(
      "English narration. Also used for burned-in captions. ElevenLabs audio tags like [excited] are spoken as direction, never captioned.",
    ),
  durationInSeconds: z
    .number()
    .min(1)
    .max(30)
    .optional()
    .describe("Force the scene length. Default: voiceover length + padding."),
  step: z
    .string()
    .regex(/^\d+ \/ \d+$/, "Use 'current / total', e.g. '1 / 3'.")
    .optional()
    .describe("Progress chip shown in the header while this scene plays, e.g. '1 / 3'."),
  sfx: z.array(sfxCue).max(6).default([]).describe("Sound effects played during this scene."),
};

const cue = z
  .string()
  .trim()
  .min(1)
  .optional()
  .describe("Voiceover word that reveals this element (default: its first word).");

export const hookScene = z.object({
  type: z.literal("hook"),
  ...sceneBase,
  kicker: text(40).optional(),
  headline: text(90),
  highlight: z
    .array(z.string())
    .default([])
    .describe("Words in the headline to colour as accents."),
  style: z
    .enum(["rise", "slam"])
    .default("rise")
    .describe("'rise' = words float up; 'slam' = big words punch in one after another."),
  headlineCue: cue.describe("Voiceover word that brings the headline in (default: scene start)."),
  myth: z
    .object({
      label: text(30),
      strikeCue: cue.describe("Voiceover word that strikes the myth through."),
    })
    .optional()
    .describe("Badge-wall backdrop with this label; struck through on strikeCue, cleared when the headline lands."),
});

export const titleScene = z.object({
  type: z.literal("title"),
  ...sceneBase,
  pill: text(40).optional(),
  title: text(80),
  subtitle: text(140).optional(),
});

export const bulletsScene = z.object({
  type: z.literal("bullets"),
  ...sceneBase,
  heading: text(60),
  items: z.array(text(90)).min(1).max(6),
  numbered: z.boolean().default(true),
});

const compareSide = z.object({
  label: text(24),
  items: z.array(text(60)).min(1).max(4),
});

export const compareScene = z.object({
  type: z.literal("compare"),
  ...sceneBase,
  heading: text(60).optional(),
  left: compareSide,
  right: compareSide,
  verdict: text(80).optional(),
});

export const CODE_LANGUAGES = [
  "apex",
  "soql",
  "javascript",
  "typescript",
  "html",
  "css",
  "json",
  "xml",
  "bash",
  "yaml",
] as const;

export const codeScene = z.object({
  type: z.literal("code"),
  ...sceneBase,
  title: text(60).optional(),
  language: z.enum(CODE_LANGUAGES).default("apex"),
  fileName: text(40).optional(),
  code: z.string().min(1).max(1200),
  highlightLines: z
    .array(z.number().int().min(1))
    .default([])
    .describe("1-based line numbers to emphasise."),
  caption: text(120).optional(),
});

export const questionScene = z.object({
  type: z.literal("question"),
  ...sceneBase,
  label: text(30).default("Interview Question"),
  level: z.enum(["Beginner", "Intermediate", "Advanced"]).optional(),
  question: text(160),
  answer: z.array(text(110)).max(4).default([]),
});

export const imageScene = z.object({
  type: z.literal("image"),
  ...sceneBase,
  title: text(60).optional(),
  file: z
    .string()
    .min(1)
    .describe("File name inside videos/<slug>/assets/"),
  caption: text(120).optional(),
  fit: z.enum(["cover", "contain"]).default("contain"),
});

export const ICONS = [
  "agent",
  "target",
  "list",
  "bolt",
  "shield",
  "chat",
  "user",
  "flow",
  "code",
] as const;

export const breakdownScene = z.object({
  type: z.literal("breakdown"),
  ...sceneBase,
  heading: text(60).optional(),
  hub: text(30).describe("Label of the central node, e.g. 'Agent'."),
  hubIcon: z.enum(ICONS).default("agent"),
  parts: z
    .array(
      z.object({
        title: text(24),
        detail: text(60),
        icon: z.enum(ICONS).default("bolt"),
        cue,
      }),
    )
    .min(2)
    .max(4),
});

export const chatScene = z.object({
  type: z.literal("chat"),
  ...sceneBase,
  agentName: text(30).default("Agentforce"),
  user: text(90).describe("The user's message."),
  steps: z
    .array(z.object({ label: text(20), value: text(40), cue }))
    .max(4)
    .default([])
    .describe("Reasoning steps shown between the question and the reply."),
  reply: text(140),
  replyCue: cue,
});

export const ctaScene = z.object({
  type: z.literal("cta"),
  ...sceneBase,
  headline: text(60).default("Follow Trailhead Simplified"),
  subline: text(100).optional(),
  button: text(24).default("Follow"),
  channels: z
    .array(
      z.object({
        platform: z.enum(["youtube", "instagram"]),
        handle: text(32).describe("Channel name or @handle, exactly as on the platform."),
        button: text(16).describe("e.g. 'Subscribe' or 'Follow'."),
        doneLabel: text(16).describe("Label after the tap, e.g. 'Subscribed'."),
        cue: cue.describe("Voiceover word that triggers the tap (default: the button label)."),
      }),
    )
    .max(2)
    .default([])
    .describe("Channel pills with an animated tap; replaces the single button when set."),
});

export const bridgeScene = z.object({
  type: z.literal("bridge"),
  ...sceneBase,
  myth: z.object({
    label: text(24).default("Usual advice"),
    text: text(60),
    bustCue: cue.describe("Voiceover word that crosses the myth out (default: 40% into the scene)."),
  }),
  truth: z
    .object({
      label: text(24),
      text: text(80),
      cue,
    })
    .optional(),
  roadmap: z.object({
    heading: text(40).optional(),
    items: z.array(text(40)).min(2).max(4),
    cue,
  }),
});

export const counterScene = z.object({
  type: z.literal("counter"),
  ...sceneBase,
  title: text(60).optional(),
  code: z.string().min(1).max(400).optional().describe("Optional short code block above the counter."),
  language: z.enum(CODE_LANGUAGES).default("apex"),
  fileName: text(40).optional(),
  highlightLines: z.array(z.number().int().min(1)).default([]),
  label: text(40).describe("What is being counted, e.g. 'SOQL queries'."),
  limit: z.number().int().min(1).max(1_000_000),
  countCue: cue.describe("Voiceover word that starts the count (default: 25% into the scene)."),
  overflowCue: cue.describe("Voiceover word at which the count passes the limit (default: 60%)."),
  error: text(90).optional().describe("Shown once the limit is passed."),
  takeaway: text(60).optional(),
  takeawayCue: cue,
});

export const FLOW_NODE_KINDS = ["start", "decision", "action"] as const;

export const flowScene = z.object({
  type: z.literal("flow"),
  ...sceneBase,
  heading: text(60).optional(),
  question: z
    .object({ label: text(24).default("Interviewer"), text: text(70), cue })
    .optional()
    .describe("Question card above the canvas, e.g. an interviewer's task."),
  nodes: z
    .array(z.object({ kind: z.enum(FLOW_NODE_KINDS).default("action"), label: text(24) }))
    .min(2)
    .max(4)
    .describe("Code-drawn Flow canvas, top to bottom (generic, never a real org)."),
  versus: z
    .object({
      label: text(16),
      fileName: text(24).optional(),
      lines: z.number().int().min(4).max(16).default(12),
      cue: cue.describe("Voiceover word that starts the frantic typing (default: 20% into the scene)."),
    })
    .optional()
    .describe(
      "Code panel that types away, then shakes and greys out on focusCue while the Flow takes its place.",
    ),
  focusCue: cue.describe("Voiceover word where the focus moves to the Flow (the code panel loses)."),
  buildCue: cue.describe("With versus: voiceover word that starts building the Flow nodes."),
  verdict: text(60),
  verdictHighlight: text(40).optional().describe("Phrase in the verdict that gets the highlighter sweep."),
  verdictCue: cue,
});

export const revealScene = z.object({
  type: z.literal("reveal"),
  ...sceneBase,
  before: z.object({ label: text(24), text: text(110) }),
  after: z.object({
    label: text(24),
    rows: z
      .array(z.object({ tag: text(12), text: text(70), cue: cue.describe("Default: the tag word.") }))
      .min(1)
      .max(4),
  }),
  wipeCue: cue.describe("Voiceover word that triggers the wipe (default: 30% into the scene)."),
  brandCue: cue.describe("Voiceover word that pops in the channel pill (omit for no pill)."),
});

export const sceneSchema = z.discriminatedUnion("type", [
  hookScene,
  titleScene,
  bulletsScene,
  compareScene,
  codeScene,
  questionScene,
  imageScene,
  breakdownScene,
  chatScene,
  ctaScene,
  bridgeScene,
  counterScene,
  flowScene,
  revealScene,
]);

export const videoSchema = z
  .object({
    $schema: z.string().optional(),
    title: text(100),
    language: z
      .literal("en")
      .default("en")
      .describe("Videos are produced in English only."),
    fps: z.union([z.literal(30), z.literal(60)]).default(30),
    captions: z.boolean().default(true),
    voice: z
      .object({
        provider: z
          .enum(["windows", "elevenlabs"])
          .default("windows")
          .describe("'windows' = offline System.Speech voices; 'elevenlabs' = cloud voices (ELEVENLABS_API_KEY in .env)."),
        name: z.string().default("Microsoft Zira Desktop").describe("Windows voice name."),
        rate: z.number().int().min(-10).max(10).default(0).describe("Windows voice rate."),
        lexicon: z
          .record(z.string(), z.string())
          .default({})
          .describe("TTS-only pronunciation fixes, e.g. { \"SOQL\": \"sock-el\" }."),
        maxPauseSeconds: z
          .number()
          .min(0.05)
          .max(2)
          .optional()
          .describe("Shorten every pause in generated drafts to this length (STYLE.md: 0.15). Recordings are never touched."),
        elevenlabs: z
          .object({
            voiceId: z.string().min(1).describe("Voice ID; list them with `npm run voice -- --voices`."),
            voiceName: z.string().optional().describe("Human-readable name (documentation only)."),
            model: z
              .string()
              .default("eleven_v3")
              .describe("eleven_v3 (expressive, audio tags), eleven_v4 (text-to-dialogue endpoint), eleven_multilingual_v2 (steady)."),
            stability: z.number().min(0).max(1).default(0.5).describe("Lower = more expressive."),
            similarityBoost: z.number().min(0).max(1).default(0.75),
            style: z.number().min(0).max(1).default(0).describe("Style exaggeration (v2 models only)."),
            speed: z.number().min(0.7).max(1.2).default(1).describe("Speech speed (v2 models only)."),
            seed: z.number().int().min(0).max(4294967295).optional().describe("Best-effort repeatable takes."),
          })
          .optional(),
      })
      .prefault({})
      .refine((v) => v.provider !== "elevenlabs" || v.elevenlabs !== undefined, {
        message: "voice.provider 'elevenlabs' needs voice.elevenlabs.voiceId.",
        path: ["elevenlabs"],
      })
      .describe("Draft voiceover settings for `npm run voice`."),
    music: z
      .object({
        file: z.string().min(1).describe("File name inside videos/<slug>/audio/"),
        volume: z.number().min(0).max(1).default(0.08),
      })
      .optional(),
    coverAtSeconds: z
      .number()
      .min(0)
      .default(1.5)
      .describe("Timestamp used for the cover image (cover.png)."),
    publish: z
      .object({
        caption: z.string().default(""),
        hashtags: z.array(z.string()).default([]),
      })
      .optional(),
    scenes: z.array(sceneSchema).min(1).max(20),
  })
  .superRefine((video, ctx) => {
    const seen = new Set<string>();
    video.scenes.forEach((scene, i) => {
      if (seen.has(scene.id)) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i, "id"],
          message: `Duplicate scene id '${scene.id}'.`,
        });
      }
      seen.add(scene.id);
      if ((scene.type === "code" || scene.type === "counter") && scene.code) {
        const lineCount = scene.code.split("\n").length;
        scene.highlightLines.forEach((line) => {
          if (line > lineCount) {
            ctx.addIssue({
              code: "custom",
              path: ["scenes", i, "highlightLines"],
              message: `Line ${line} does not exist (code has ${lineCount} lines).`,
            });
          }
        });
      }
      if (scene.type === "flow" && scene.verdictHighlight && !scene.verdict.includes(scene.verdictHighlight)) {
        ctx.addIssue({
          code: "custom",
          path: ["scenes", i, "verdictHighlight"],
          message: `'${scene.verdictHighlight}' is not part of the verdict.`,
        });
      }
    });
  });

export type VideoInput = z.input<typeof videoSchema>;
export type VideoSpec = z.output<typeof videoSchema>;
export type Scene = VideoSpec["scenes"][number];
export type SceneType = Scene["type"];
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];
export type IconName = (typeof ICONS)[number];
