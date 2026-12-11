import type { ReactNode } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { CONTENT_WIDTH, SAFE_ZONE } from "../brand/brand";
import { CONTENT_BOX } from "./anim";

// Positions scene content inside the safe content box and fades the scene in/out.
export const SceneFrame: React.FC<{
  readonly durationInFrames: number;
  readonly children: ReactNode;
  readonly align?: "start" | "center";
  readonly gap?: number;
}> = ({ durationInFrames, children, align = "start", gap = 40 }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(
    frame,
    [0, 6, durationInFrames - 8, durationInFrames],
    [0, 1, 1, 0],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );

  return (
    <AbsoluteFill style={{ opacity }}>
      <div
        style={{
          position: "absolute",
          left: SAFE_ZONE.x,
          width: CONTENT_WIDTH,
          top: CONTENT_BOX.top,
          height: CONTENT_BOX.bottom - CONTENT_BOX.top,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: align === "center" ? "center" : "stretch",
          textAlign: align === "center" ? "center" : "left",
          gap,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};
