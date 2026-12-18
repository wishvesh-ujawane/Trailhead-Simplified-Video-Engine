import { createHighlighter, type BundledLanguage, type ThemeRegistration } from "shiki";
import type { CodeToken, HighlightedCode } from "../src/lib/meta.ts";
import type { CodeLanguage, VideoSpec } from "../src/schema/video.ts";

const SHIKI_LANG: Record<CodeLanguage, BundledLanguage> = {
  apex: "apex",
  soql: "sql",
  javascript: "javascript",
  typescript: "typescript",
  html: "html",
  css: "css",
  json: "json",
  xml: "xml",
  bash: "bash",
  yaml: "yaml",
};

// Code colours derived from the brand palette, tuned for contrast on the dark panel.
const THEME: ThemeRegistration = {
  name: "trailhead-simplified",
  type: "dark",
  colors: { "editor.background": "#0E1626", "editor.foreground": "#E6EDF7" },
  tokenColors: [
    { scope: ["comment", "punctuation.definition.comment"], settings: { foreground: "#6B7A90", fontStyle: "italic" } },
    { scope: ["string", "string.quoted", "punctuation.definition.string"], settings: { foreground: "#A8E6C4" } },
    { scope: ["constant.numeric", "constant.language", "constant.character"], settings: { foreground: "#F4B860" } },
    {
      scope: ["keyword", "storage", "storage.type", "storage.modifier", "keyword.control", "keyword.other", "variable.language"],
      settings: { foreground: "#4DA3FF" },
    },
    { scope: ["keyword.operator", "punctuation"], settings: { foreground: "#9AA8BD" } },
    {
      scope: ["entity.name.type", "entity.name.class", "support.class", "support.type", "storage.type.apex"],
      settings: { foreground: "#7FD1FF" },
    },
    { scope: ["entity.name.function", "support.function", "meta.method-call"], settings: { foreground: "#FFFFFF", fontStyle: "bold" } },
    { scope: ["entity.name.tag"], settings: { foreground: "#4DA3FF" } },
    { scope: ["entity.other.attribute-name"], settings: { foreground: "#F4B860" } },
    { scope: ["variable", "variable.other"], settings: { foreground: "#E6EDF7" } },
  ],
};

const ITALIC = 1;
const BOLD = 2;

export const highlightCodeScenes = async (
  spec: VideoSpec,
): Promise<Record<string, HighlightedCode>> => {
  const scenes = spec.scenes.flatMap((s) =>
    (s.type === "code" || s.type === "counter") && s.code
      ? [{ id: s.id, code: s.code, language: s.language }]
      : [],
  );
  if (scenes.length === 0) return {};

  const highlighter = await createHighlighter({
    themes: [THEME],
    langs: [...new Set(scenes.map((s) => SHIKI_LANG[s.language]))],
  });
  try {
    const result: Record<string, HighlightedCode> = {};
    for (const scene of scenes) {
      const { tokens } = highlighter.codeToTokens(scene.code.replace(/\t/g, "  "), {
        lang: SHIKI_LANG[scene.language],
        theme: THEME.name!,
      });
      result[scene.id] = {
        code: scene.code,
        lines: tokens.map((line) =>
          line.map((t): CodeToken => {
            const style = t.fontStyle ?? 0;
            return {
              content: t.content,
              color: t.color ?? "#E6EDF7",
              ...(style & BOLD ? { bold: true } : {}),
              ...(style & ITALIC ? { italic: true } : {}),
            };
          }),
        ),
      };
    }
    return result;
  } finally {
    highlighter.dispose();
  }
};
