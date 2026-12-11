import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, CONTENT_WIDTH, FONTS } from "../brand/brand";
import type { CodeToken, HighlightedCode } from "../lib/meta";
import { springAt } from "./anim";

const PANEL_PADDING = 36;
const CHAR_WIDTH_EM = 0.6;

const fitFontSize = (lines: string[]) => {
  const longest = Math.max(...lines.map((l) => l.length), 10);
  const gutterChars = String(lines.length).length + 2;
  const available = CONTENT_WIDTH - PANEL_PADDING * 2;
  return Math.max(20, Math.min(34, Math.floor(available / ((longest + gutterChars) * CHAR_WIDTH_EM))));
};

export const CodeBlock: React.FC<{
  readonly code: string;
  readonly language: string;
  readonly fileName?: string;
  readonly highlighted?: HighlightedCode;
  readonly highlightLines: readonly number[];
  readonly startFrame: number;
  readonly framesPerLine: number;
}> = ({ code, language, fileName, highlighted, highlightLines, startFrame, framesPerLine }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const source = code.replace(/\t/g, "  ");
  const plainLines = source.split("\n");
  // Tokens are only valid if they were generated from the exact same code.
  const tokenLines: CodeToken[][] =
    highlighted && highlighted.code === code
      ? highlighted.lines
      : plainLines.map((l) => [{ content: l, color: COLORS.white }]);
  const fontSize = fitFontSize(plainLines);
  const emphasisStart = startFrame + plainLines.length * framesPerLine + 8;
  const emphasis = springAt(frame, fps, emphasisStart);

  return (
    <div
      style={{
        background: "#0E1626",
        border: `2px solid ${COLORS.panelBorder}`,
        borderRadius: 28,
        boxShadow: "0 30px 80px rgba(0,0,0,0.45)",
        overflow: "hidden",
      }}
    >
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          padding: "20px 28px",
          borderBottom: `2px solid ${COLORS.panelBorder}`,
          fontFamily: FONTS.body,
          fontWeight: 600,
          fontSize: 26,
          color: COLORS.muted,
        }}
      >
        {[COLORS.blue, COLORS.mint, COLORS.muted].map((c) => (
          <span key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />
        ))}
        <span style={{ marginLeft: 14 }}>{fileName ?? ""}</span>
        <span style={{ marginLeft: "auto", textTransform: "uppercase", letterSpacing: 2 }}>
          {language}
        </span>
      </div>
      <div style={{ padding: `${PANEL_PADDING - 8}px 0` }}>
        {tokenLines.map((tokens, i) => {
          const lineNo = i + 1;
          const p = springAt(frame, fps, startFrame + i * framesPerLine);
          const isFocus = highlightLines.includes(lineNo);
          return (
            <div
              key={lineNo}
              style={{
                position: "relative",
                display: "flex",
                padding: `2px ${PANEL_PADDING}px`,
                fontFamily: FONTS.code,
                fontWeight: 500,
                // Ligatures would turn != into a symbol; learners must see the real characters.
                fontVariantLigatures: "none",
                fontFeatureSettings: '"liga" 0, "calt" 0',
                fontSize,
                lineHeight: 1.5,
                whiteSpace: "pre",
                opacity: p,
                transform: `translateX(${(1 - p) * 24}px)`,
              }}
            >
              {isFocus ? (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    width: `${emphasis * 100}%`,
                    background: `${COLORS.blue}38`,
                    borderLeft: `6px solid ${COLORS.mint}`,
                  }}
                />
              ) : null}
              <span
                style={{
                  position: "relative",
                  color: COLORS.muted,
                  opacity: 0.6,
                  width: `${String(tokenLines.length).length + 1}ch`,
                  flexShrink: 0,
                }}
              >
                {lineNo}
              </span>
              <span style={{ position: "relative" }}>
                {tokens.map((t, j) => (
                  <span
                    // Tokens are positional; index is the stable identity here.
                    key={j}
                    style={{
                      color: t.color,
                      fontWeight: t.bold ? 700 : undefined,
                      fontStyle: t.italic ? "italic" : undefined,
                    }}
                  >
                    {t.content}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
