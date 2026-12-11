import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../brand/brand";

export const ProgressBar: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames, width } = useVideoConfig();
  const progress = Math.min(1, (frame + 1) / durationInFrames);

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        height: 10,
        width: width * progress,
        background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.mint})`,
      }}
    />
  );
};
