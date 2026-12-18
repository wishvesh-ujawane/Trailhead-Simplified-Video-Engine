import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, CONTENT_WIDTH, FONTS, SAFE_ZONE } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { CONTENT_BOX, enterUp, springAt } from "../components/anim";
import { BadgeWall } from "../components/BadgeWall";
import { Pill } from "../components/Pill";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

const normalize = (word: string) => word.toLowerCase().replace(/[^a-z0-9.#_]/g, "");

// Big words that punch in one after another with a small overshoot.
const SlamWords: React.FC<{
  readonly text: string;
  readonly highlight: readonly string[];
  readonly at: number;
}> = ({ text, highlight, at }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accents = new Set(highlight.flatMap((h) => h.split(/\s+/)).map(normalize));
  const fontSize = text.length > 28 ? 104 : 128;

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        columnGap: fontSize * 0.28,
        fontFamily: FONTS.heading,
        fontWeight: 700,
        fontSize,
        lineHeight: 1.08,
        color: COLORS.white,
      }}
    >
      {text.split(/\s+/).map((word, i) => {
        const p = springAt(frame, fps, at + i * 4, 12);
        return (
          <span
            key={`${word}-${i}`}
            style={{
              display: "inline-block",
              opacity: Math.min(1, Math.max(0, p * 2)),
              transform: `scale(${1 + (1 - p) * 0.6})`,
              transformOrigin: "50% 60%",
              color: accents.has(normalize(word)) ? COLORS.mint : undefined,
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

export const HookScene: React.FC<SceneProps<"hook">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = scene.headline.split(/\s+/).length;
  const strikeAt = scene.myth
    ? cueFrame(scene.voiceover, voice, scene.myth.strikeCue, Math.round(durationInFrames * 0.3))
    : 0;
  const headlineAt = Math.max(
    scene.myth ? strikeAt + 8 : 0,
    cueFrame(scene.voiceover, voice, scene.headlineCue, scene.myth ? Math.round(durationInFrames * 0.55) : 0),
  );
  const slam = scene.style === "slam";
  const underline = springAt(frame, fps, headlineAt + (slam ? 4 : 8) + words * (slam ? 4 : 3));
  const boxHeight = CONTENT_BOX.bottom - CONTENT_BOX.top;

  return (
    <>
      {scene.myth ? (
        <div
          style={{
            position: "absolute",
            left: SAFE_ZONE.x,
            top: CONTENT_BOX.top,
            width: CONTENT_WIDTH,
            height: boxHeight,
          }}
        >
          <BadgeWall label={scene.myth.label} strikeAt={strikeAt} clearAt={headlineAt} height={boxHeight} />
        </div>
      ) : null}
      <SceneFrame durationInFrames={durationInFrames} gap={44}>
        {scene.kicker ? (
          <div style={enterUp(springAt(frame, fps, headlineAt))}>
            <Pill>{scene.kicker}</Pill>
          </div>
        ) : null}
        {slam ? (
          <SlamWords text={scene.headline} highlight={scene.highlight} at={headlineAt + 4} />
        ) : (
          <AnimatedWords
            text={scene.headline}
            highlight={scene.highlight}
            fontSize={scene.headline.length > 50 ? 88 : 108}
            delay={headlineAt + 6}
          />
        )}
        <div
          style={{
            height: 14,
            width: (slam ? 420 : 280) * underline,
            borderRadius: 7,
            background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.mint})`,
          }}
        />
      </SceneFrame>
    </>
  );
};
