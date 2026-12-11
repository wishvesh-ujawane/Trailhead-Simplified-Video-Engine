import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { Pill } from "../components/Pill";
import { SceneFrame } from "../components/SceneFrame";
import type { SceneProps } from "./types";

export const HookScene: React.FC<SceneProps<"hook">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = scene.headline.split(/\s+/).length;
  const underline = springAt(frame, fps, 8 + words * 3);

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={44}>
      {scene.kicker ? (
        <div style={enterUp(springAt(frame, fps, 0))}>
          <Pill>{scene.kicker}</Pill>
        </div>
      ) : null}
      <AnimatedWords
        text={scene.headline}
        highlight={scene.highlight}
        fontSize={scene.headline.length > 50 ? 88 : 108}
        delay={6}
      />
      <div
        style={{
          height: 14,
          width: 280 * underline,
          borderRadius: 7,
          background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.mint})`,
        }}
      />
    </SceneFrame>
  );
};
