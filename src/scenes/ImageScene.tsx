import { Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import { mediaPath } from "../lib/meta";
import type { SceneProps } from "./types";

export const ImageScene: React.FC<SceneProps<"image">> = ({ scene, durationInFrames, slug }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Slow "Ken Burns" push-in keeps static screenshots alive.
  const zoom = interpolate(frame, [0, durationInFrames], [1, 1.08]);

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={32}>
      {scene.title ? <AnimatedWords text={scene.title} fontSize={64} /> : null}
      <div
        style={{
          ...enterUp(springAt(frame, fps, scene.title ? 10 : 2), 60),
          height: 760,
          borderRadius: 32,
          overflow: "hidden",
          background: COLORS.panel,
          border: `2px solid ${COLORS.panelBorder}`,
        }}
      >
        <Img
          src={staticFile(mediaPath(slug, "assets", scene.file))}
          style={{
            width: "100%",
            height: "100%",
            objectFit: scene.fit,
            transform: `scale(${zoom})`,
          }}
        />
      </div>
      {scene.caption ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, 24), 20),
            fontFamily: FONTS.body,
            fontWeight: 600,
            fontSize: 36,
            lineHeight: 1.35,
            color: COLORS.mint,
          }}
        >
          {scene.caption}
        </div>
      ) : null}
    </SceneFrame>
  );
};
