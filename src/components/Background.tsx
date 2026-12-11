import { AbsoluteFill, useCurrentFrame } from "remotion";
import { COLORS } from "../brand/brand";

export const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const sway = Math.sin(frame / 50) * 60;

  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.night }}>
      <AbsoluteFill
        style={{
          background: `radial-gradient(1000px 1000px at ${-80 + sway}px 240px, ${COLORS.navy}d9, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          background: `radial-gradient(900px 900px at ${1160 - sway}px 1760px, ${COLORS.blue}4d, transparent 70%)`,
        }}
      />
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${COLORS.white}12 2px, transparent 2px)`,
          backgroundSize: "48px 48px",
          backgroundPosition: `0px ${frame * 0.4}px`,
        }}
      />
    </AbsoluteFill>
  );
};
