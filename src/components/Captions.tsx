import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SAFE_ZONE } from "../brand/brand";
import type { CaptionPage } from "../lib/captions";
import { CAPTION_BOTTOM } from "./anim";

const LINGER_MS = 400;
const POP_FRAMES = 4;

// Karaoke captions (STYLE.md §2): 2-4 words per page, the spoken word sits in a mint box.
export const Captions: React.FC<{ readonly pages: CaptionPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowMs = (frame / fps) * 1000;

  const index = pages.findIndex((page, i) => {
    const next = pages[i + 1];
    const end = Math.min(page.endMs + LINGER_MS, next ? next.startMs : Number.POSITIVE_INFINITY);
    return nowMs >= page.startMs && nowMs < end;
  });
  if (index === -1) return null;

  const page = pages[index];
  const startFrame = Math.round((page.startMs / 1000) * fps);
  const pop = interpolate(frame, [startFrame, startFrame + POP_FRAMES], [0.9, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        left: SAFE_ZONE.x,
        right: SAFE_ZONE.x,
        bottom: CAPTION_BOTTOM,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          maxWidth: "100%",
          display: "flex",
          flexWrap: "wrap",
          justifyContent: "center",
          columnGap: 6,
          rowGap: 8,
          padding: "16px 22px",
          borderRadius: 24,
          background: `${COLORS.night}C7`,
          border: `2px solid ${COLORS.panelBorder}`,
          fontFamily: FONTS.heading,
          fontWeight: 700,
          fontSize: 56,
          lineHeight: 1.2,
          color: COLORS.white,
          transform: `scale(${pop})`,
        }}
      >
        {page.tokens.map((token) => {
          const active = nowMs >= token.fromMs && nowMs < token.toMs;
          return (
            <span
              key={token.fromMs}
              style={{
                padding: "4px 12px",
                borderRadius: 10,
                whiteSpace: "nowrap",
                background: active ? COLORS.mint : "transparent",
                color: active ? COLORS.night : COLORS.white,
              }}
            >
              {token.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
