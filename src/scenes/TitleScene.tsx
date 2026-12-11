import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { Pill } from "../components/Pill";
import { SceneFrame } from "../components/SceneFrame";
import type { SceneProps } from "./types";

export const TitleScene: React.FC<SceneProps<"title">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = scene.title.split(/\s+/).length;

  return (
    <SceneFrame durationInFrames={durationInFrames}>
      {scene.pill ? (
        <div style={enterUp(springAt(frame, fps, 0))}>
          <Pill variant="blue">{scene.pill}</Pill>
        </div>
      ) : null}
      <AnimatedWords text={scene.title} fontSize={scene.title.length > 40 ? 80 : 96} delay={4} />
      {scene.subtitle ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, 8 + words * 3)),
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 44,
            lineHeight: 1.35,
            color: COLORS.mint,
          }}
        >
          {scene.subtitle}
        </div>
      ) : null}
    </SceneFrame>
  );
};
