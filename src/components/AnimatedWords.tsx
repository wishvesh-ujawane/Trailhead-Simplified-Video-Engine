import type { CSSProperties } from "react";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { springAt } from "./anim";

const normalize = (word: string) => word.toLowerCase().replace(/[^a-z0-9.#_]/g, "");

// Headline typography: words rise in one after another; highlighted words use the accent colour.
export const AnimatedWords: React.FC<{
  readonly text: string;
  readonly highlight?: readonly string[];
  readonly fontSize: number;
  readonly delay?: number;
  readonly stagger?: number;
  readonly style?: CSSProperties;
}> = ({ text, highlight = [], fontSize, delay = 0, stagger = 3, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accents = new Set(highlight.flatMap((h) => h.split(/\s+/)).map(normalize));

  return (
    <div
      style={{
        fontFamily: FONTS.heading,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.15,
        color: COLORS.white,
        display: "flex",
        flexWrap: "wrap",
        columnGap: fontSize * 0.28,
        ...style,
      }}
    >
      {text.split(/\s+/).map((word, i) => {
        const p = springAt(frame, fps, delay + i * stagger);
        return (
          <span
            key={`${word}-${i}`}
            style={{
              display: "inline-block",
              opacity: p,
              transform: `translateY(${(1 - p) * fontSize * 0.5}px)`,
              color: accents.has(normalize(word)) ? COLORS.mint : undefined,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};
