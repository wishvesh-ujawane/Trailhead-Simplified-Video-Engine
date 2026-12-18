import { useCurrentFrame } from "remotion";
import { COLORS } from "../brand/brand";
import type { IconName } from "../schema/video";
import { Icon } from "./Icon";

// Glowing "agent" node: brand-blue sphere, slow pulse and a rotating dashed ring.
export const Orb: React.FC<{ readonly icon: IconName; readonly size: number }> = ({ icon, size }) => {
  const frame = useCurrentFrame();
  const ring = size * 0.24;
  return (
    <div style={{ position: "relative", width: size, height: size, flexShrink: 0 }}>
      <svg
        width={size + ring}
        height={size + ring}
        viewBox="0 0 100 100"
        style={{ position: "absolute", left: -ring / 2, top: -ring / 2, transform: `rotate(${frame * 1.2}deg)` }}
      >
        <circle cx="50" cy="50" r="48" fill="none" stroke={COLORS.mint} strokeWidth="1.2" strokeDasharray="4 7" opacity={0.7} />
      </svg>
      <div
        style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: `radial-gradient(circle at 35% 30%, ${COLORS.blueLight}, ${COLORS.blue} 45%, ${COLORS.navy})`,
          border: `${Math.max(2, size / 50)}px solid ${COLORS.blueLight}`,
          boxShadow: `0 0 ${size / 3 + Math.sin(frame / 8) * (size / 10)}px ${COLORS.blue}99`,
        }}
      >
        <Icon name={icon} size={size * 0.5} color={COLORS.white} />
      </div>
    </div>
  );
};
