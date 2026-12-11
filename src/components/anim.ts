import type { CSSProperties } from "react";
import { spring } from "remotion";
import { SAFE_ZONE, VIDEO_FORMAT } from "../brand/brand";

// Smooth, non-bouncy entrance used by most elements.
export const springAt = (frame: number, fps: number, delay = 0, damping = 200) =>
  spring({ frame: frame - delay, fps, config: { damping } });

export const enterUp = (progress: number, distance = 40): CSSProperties => ({
  opacity: progress,
  transform: `translateY(${(1 - progress) * distance}px)`,
});

export const enterFromSide = (
  progress: number,
  side: "left" | "right",
  distance = 80,
): CSSProperties => ({
  opacity: progress,
  transform: `translateX(${(1 - progress) * distance * (side === "left" ? -1 : 1)}px)`,
});

// Vertical band where scene content lives (between header and captions).
export const CONTENT_BOX = {
  top: SAFE_ZONE.top + 20,
  bottom: VIDEO_FORMAT.height - 560,
} as const;

// Distance from the bottom edge to the caption box.
export const CAPTION_BOTTOM = SAFE_ZONE.bottom;
