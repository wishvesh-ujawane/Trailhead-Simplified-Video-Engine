import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS, SAFE_ZONE } from "../brand/brand";
import type { Timeline } from "../lib/timing";
import { springAt } from "./anim";

// "1 / 3" chip in the header row; pops whenever the step changes.
export const StepChip: React.FC<{ readonly timeline: Timeline; readonly opacity: number }> = ({ timeline, opacity }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const index = timeline.scenes.findIndex((s) => frame >= s.from && frame < s.from + s.durationInFrames);
  const item = timeline.scenes[index];
  const step = item?.scene.step;
  if (!item || !step) return null;

  const previous = timeline.scenes[index - 1]?.scene.step;
  const pop = previous === step ? 1 : springAt(frame, fps, item.from, 12);
  const [current, total] = step.split(" / ");

  return (
    <div
      style={{
        position: "absolute",
        top: 116,
        right: SAFE_ZONE.x,
        padding: "10px 26px",
        borderRadius: 999,
        background: COLORS.panel,
        border: `2px solid ${COLORS.blue}`,
        fontFamily: FONTS.heading,
        fontWeight: 700,
        fontSize: 36,
        color: COLORS.muted,
        opacity: opacity * Math.min(1, pop * 1.5),
        transform: `scale(${0.6 + pop * 0.4})`,
      }}
    >
      <span style={{ color: COLORS.mint }}>{current}</span>
      {` / ${total}`}
    </div>
  );
};
