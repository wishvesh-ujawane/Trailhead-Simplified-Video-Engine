// Content contract for videos/<slug>/video.json.
// Shared by the Remotion bundle AND the Node engine: keep imports to packages or
// relative paths WITH the .ts extension, and never import React/Remotion here.
import { z } from "zod";

const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const text = (max: number) => z.string().trim().min(1).max(max);

const sceneBase = {
  id: z
    .string()
    .regex(kebab, "Scene id must be kebab-case, e.g. 'hook' or 'code-1'.")
    .describe("Unique per video. Voiceover file: audio/<id>.wav|mp3|m4a"),
  voiceover: text(600)
    .optional()
    .describe("English narration. Also used for burned-in captions."),
  durationInSeconds: z
    .number()
    .min(1)
    .max(30)
    .optional()
    .describe("Force the scene length. Default: voiceover length + padding."),
};

export const hookScene = z.object({
  type: z.literal("hook"),
  ...sceneBase,
  kicker: text(40).optional(),
  headline: text(90),
  highlight: z
    .array(z.string())
    .default([])
    .describe("Words in the headline to colour as accents."),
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

export const ctaScene = z.object({
  type: z.literal("cta"),
  ...sceneBase,
  headline: text(60).default("Follow Trailhead Simplified"),
  subline: text(100).optional(),
  button: text(24).default("Follow"),
});

export const sceneSchema = z.discriminatedUnion("type", [
  hookScene,
  titleScene,
  bulletsScene,
  compareScene,
  codeScene,
  questionScene,
  imageScene,
  ctaScene,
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
        name: z.string().default("Microsoft Zira Desktop"),
        rate: z.number().int().min(-10).max(10).default(0),
        lexicon: z
          .record(z.string(), z.string())
          .default({})
          .describe("TTS-only pronunciation fixes, e.g. { \"SOQL\": \"sock-el\" }."),
      })
      .prefault({})
      .describe("Offline Windows text-to-speech settings for `npm run voice`."),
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
      if (scene.type === "code") {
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
    });
  });

export type VideoInput = z.input<typeof videoSchema>;
export type VideoSpec = z.output<typeof videoSchema>;
export type Scene = VideoSpec["scenes"][number];
export type SceneType = Scene["type"];
export type CodeLanguage = (typeof CODE_LANGUAGES)[number];
