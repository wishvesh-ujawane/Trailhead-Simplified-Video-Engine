import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterFromSide, enterUp, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import type { SceneProps } from "./types";

type Side = SceneProps<"compare">["scene"]["left"];

const Column: React.FC<{
  readonly side: Side;
  readonly from: "left" | "right";
  readonly delay: number;
}> = ({ side, from, delay }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = from === "left" ? COLORS.blue : COLORS.green;

  return (
    <div
      style={{
        ...enterFromSide(springAt(frame, fps, delay), from),
        flex: 1,
        display: "flex",
        flexDirection: "column",
        gap: 20,
        padding: 32,
        borderRadius: 28,
        background: COLORS.panel,
        border: `2px solid ${accent}`,
      }}
    >
      <div
        style={{
          alignSelf: "flex-start",
          padding: "10px 26px",
          borderRadius: 999,
          background: accent,
          color: from === "left" ? COLORS.white : COLORS.mint,
          fontFamily: FONTS.heading,
          fontWeight: 700,
          fontSize: 44,
        }}
      >
        {side.label}
      </div>
      {side.items.map((item, i) => (
        <div
          key={`${i}-${item}`}
          style={{
            ...enterUp(springAt(frame, fps, delay + 10 + i * 8), 20),
            display: "flex",
            gap: 14,
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 34,
            lineHeight: 1.3,
            color: COLORS.white,
          }}
        >
          <span style={{ color: COLORS.mint }}>{"\u2022"}</span>
          <span>{item}</span>
        </div>
      ))}
    </div>
  );
};

export const CompareScene: React.FC<SceneProps<"compare">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rightDelay = Math.round(durationInFrames * 0.3);
  const vs = springAt(frame, fps, 12, 12);
  const verdict = springAt(frame, fps, Math.round(durationInFrames * 0.62));

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={36}>
      {scene.heading ? <AnimatedWords text={scene.heading} fontSize={68} /> : null}
      <div style={{ position: "relative", display: "flex", gap: 32 }}>
        <Column side={scene.left} from="left" delay={6} />
        <Column side={scene.right} from="right" delay={rightDelay} />
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: -30,
            width: 84,
            height: 84,
            marginLeft: -42,
            borderRadius: 42,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: COLORS.night,
            border: `3px solid ${COLORS.mint}`,
            color: COLORS.mint,
            fontFamily: FONTS.heading,
            fontWeight: 700,
            fontSize: 30,
            transform: `scale(${vs})`,
          }}
        >
          VS
        </div>
      </div>
      {scene.verdict ? (
        <div
          style={{
            ...enterUp(verdict),
            padding: "26px 32px",
            borderRadius: 24,
            background: COLORS.mint,
            color: COLORS.night,
            fontFamily: FONTS.heading,
            fontWeight: 700,
            fontSize: 46,
            textAlign: "center",
          }}
        >
          {scene.verdict}
        </div>
      ) : null}
    </SceneFrame>
  );
};
