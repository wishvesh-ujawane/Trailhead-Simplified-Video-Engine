import { Img, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import type { SceneProps } from "./types";

export const CtaScene: React.FC<SceneProps<"cta">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = springAt(frame, fps, 0, 12);
  const words = scene.headline.split(/\s+/).length;
  const buttonIn = springAt(frame, fps, 14 + words * 3);
  const pulse = 1 + Math.max(0, Math.sin((frame - 30) / 6)) * 0.04 * buttonIn;

  return (
    <SceneFrame durationInFrames={durationInFrames} align="center" gap={40}>
      <Img
        src={staticFile(BRAND.logoFile)}
        style={{ width: 240, height: 240, borderRadius: 56, transform: `scale(${logo})` }}
      />
      <AnimatedWords
        text={scene.headline}
        highlight={[BRAND.name]}
        fontSize={78}
        delay={10}
        style={{ justifyContent: "center" }}
      />
      <div
        style={{
          ...enterUp(springAt(frame, fps, 10 + words * 3)),
          fontFamily: FONTS.body,
          fontWeight: 600,
          fontSize: 40,
          color: COLORS.mint,
        }}
      >
        {BRAND.tagline}
      </div>
      <div
        style={{
          opacity: buttonIn,
          transform: `translateY(${(1 - buttonIn) * 40}px) scale(${pulse})`,
          padding: "24px 72px",
          borderRadius: 999,
          background: COLORS.blue,
          color: COLORS.white,
          fontFamily: FONTS.heading,
          fontWeight: 700,
          fontSize: 50,
          boxShadow: `0 16px 48px ${COLORS.blue}66`,
        }}
      >
        {scene.button}
      </div>
      {scene.subline ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, 24 + words * 3)),
            fontFamily: FONTS.body,
            fontWeight: 400,
            fontSize: 34,
            color: COLORS.muted,
          }}
        >
          {scene.subline}
        </div>
      ) : null}
    </SceneFrame>
  );
};
