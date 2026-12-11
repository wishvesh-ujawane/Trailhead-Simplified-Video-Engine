import type { TikTokPage } from "@remotion/captions";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SAFE_ZONE } from "../brand/brand";
import { CAPTION_BOTTOM, springAt } from "./anim";

const LINGER_MS = 400;

export const Captions: React.FC<{ readonly pages: TikTokPage[] }> = ({ pages }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const nowMs = (frame / fps) * 1000;

  const index = pages.findIndex((page, i) => {
    const next = pages[i + 1];
    const end = Math.min(
      page.startMs + page.durationMs + LINGER_MS,
      next ? next.startMs : Number.POSITIVE_INFINITY,
    );
    return nowMs >= page.startMs && nowMs < end;
  });
  if (index === -1) return null;

  const page = pages[index];
  const pop = springAt(frame, fps, Math.round((page.startMs / 1000) * fps), 18);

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
          padding: "18px 30px",
          borderRadius: 24,
          background: "rgba(11,17,29,0.78)",
          border: `2px solid ${COLORS.panelBorder}`,
          fontFamily: FONTS.heading,
          fontWeight: 700,
          fontSize: 50,
          lineHeight: 1.25,
          textAlign: "center",
          color: COLORS.white,
          whiteSpace: "pre-wrap",
          transform: `scale(${0.9 + pop * 0.1})`,
          opacity: Math.min(1, pop * 1.5),
        }}
      >
        {page.tokens.map((token) => {
          const active = nowMs >= token.fromMs && nowMs < token.toMs;
          return (
            <span key={token.fromMs} style={{ color: active ? COLORS.mint : undefined }}>
              {token.text}
            </span>
          );
        })}
      </div>
    </div>
  );
};
