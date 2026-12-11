import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterFromSide, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import { revealSchedule, type SceneProps } from "./types";

export const BulletsScene: React.FC<SceneProps<"bullets">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const reveals = revealSchedule(scene.items.length, durationInFrames, 14);

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={36}>
      <AnimatedWords text={scene.heading} fontSize={72} />
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        {scene.items.map((item, i) => (
          <div
            key={`${i}-${item}`}
            style={{
              ...enterFromSide(springAt(frame, fps, reveals[i]), "right"),
              display: "flex",
              alignItems: "center",
              gap: 28,
              padding: "28px 32px",
              borderRadius: 24,
              background: COLORS.panel,
              borderLeft: `8px solid ${COLORS.blue}`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 64,
                height: 64,
                borderRadius: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: scene.numbered ? COLORS.blue : COLORS.green,
                color: scene.numbered ? COLORS.white : COLORS.mint,
                fontFamily: FONTS.heading,
                fontWeight: 700,
                fontSize: 34,
              }}
            >
              {scene.numbered ? i + 1 : "\u2713"}
            </div>
            <div
              style={{
                fontFamily: FONTS.body,
                fontWeight: 600,
                fontSize: 42,
                lineHeight: 1.3,
                color: COLORS.white,
              }}
            >
              {item}
            </div>
          </div>
        ))}
      </div>
    </SceneFrame>
  );
};
