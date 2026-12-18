import { interpolate, random, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { CodeBlock } from "../components/CodeBlock";
import { CheckIcon } from "../components/Icon";
import { SceneFrame } from "../components/SceneFrame";
import { counterValue } from "../lib/counter";
import { cueFrame, type SceneProps } from "./types";

const SHAKE_FRAMES = 6;

export const CounterScene: React.FC<SceneProps<"counter">> = ({ scene, durationInFrames, voice, meta }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const codeLines = scene.code ? scene.code.split("\n").length : 0;
  const codeStart = scene.title ? 12 : 4;

  const countAt = Math.max(
    codeStart + codeLines * 4 + 6,
    cueFrame(scene.voiceover, voice, scene.countCue, Math.round(durationInFrames * 0.25)),
  );
  const overflowAt = Math.max(
    countAt + 15,
    cueFrame(scene.voiceover, voice, scene.overflowCue, Math.round(durationInFrames * 0.6)),
  );
  const takeawayAt = Math.max(
    overflowAt + 15,
    cueFrame(scene.voiceover, voice, scene.takeawayCue, Math.round(durationInFrames * 0.82)),
  );

  const value = counterValue(frame, countAt, overflowAt, scene.limit);
  const over = value > scene.limit;
  const panelIn = springAt(frame, fps, countAt - 8, 14);
  const shake =
    frame >= overflowAt && frame < overflowAt + SHAKE_FRAMES
      ? (random(`shake-${frame}`) - 0.5) * 28
      : 0;
  const fill = Math.min(1, value / scene.limit);
  const errorIn = springAt(frame, fps, overflowAt + 6, 14);
  const takeaway = springAt(frame, fps, takeawayAt, 14);
  const accent = over ? COLORS.danger : COLORS.blueLight;

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={30}>
      {scene.title ? <AnimatedWords text={scene.title} fontSize={60} /> : null}
      {scene.code ? (
        <CodeBlock
          code={scene.code}
          language={scene.language}
          fileName={scene.fileName}
          highlighted={meta.code[scene.id]}
          highlightLines={scene.highlightLines}
          startFrame={codeStart}
          framesPerLine={4}
        />
      ) : null}

      <div
        style={{
          opacity: panelIn,
          transform: `translate(${shake}px, ${(1 - panelIn) * 40}px)`,
          padding: "26px 36px",
          borderRadius: 28,
          background: over ? `${COLORS.danger}1F` : COLORS.panel,
          border: `3px solid ${over ? COLORS.danger : COLORS.panelBorder}`,
        }}
      >
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between" }}>
          <div
            style={{
              fontFamily: FONTS.body,
              fontWeight: 700,
              fontSize: 30,
              letterSpacing: 3,
              textTransform: "uppercase",
              color: COLORS.muted,
            }}
          >
            {scene.label}
          </div>
          <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 30, color: COLORS.muted }}>
            {`limit ${scene.limit.toLocaleString("en-US")}`}
          </div>
        </div>
        <div
          style={{
            fontFamily: FONTS.code,
            fontWeight: 500,
            fontSize: 150,
            lineHeight: 1.1,
            fontVariantNumeric: "tabular-nums",
            color: over ? COLORS.danger : COLORS.white,
          }}
        >
          {value.toLocaleString("en-US")}
        </div>
        <div style={{ height: 16, borderRadius: 8, background: COLORS.panelBorder, overflow: "hidden" }}>
          <div style={{ height: "100%", width: `${fill * 100}%`, borderRadius: 8, background: accent }} />
        </div>
      </div>

      {scene.error ? (
        <div
          style={{
            ...enterUp(errorIn, 50),
            padding: "22px 30px",
            borderRadius: 20,
            background: COLORS.night,
            borderLeft: `8px solid ${COLORS.danger}`,
            fontFamily: FONTS.code,
            fontWeight: 500,
            fontVariantLigatures: "none",
            fontSize: 32,
            lineHeight: 1.35,
            color: COLORS.white,
          }}
        >
          {scene.error}
        </div>
      ) : null}

      {scene.takeaway ? (
        <div
          style={{
            ...enterUp(takeaway, 30),
            display: "flex",
            alignItems: "center",
            gap: 20,
            padding: "20px 30px",
            borderRadius: 999,
            alignSelf: "flex-start",
            background: COLORS.mint,
            color: COLORS.night,
            fontFamily: FONTS.heading,
            fontWeight: 700,
            fontSize: 44,
          }}
        >
          <CheckIcon
            size={44}
            color={COLORS.night}
            progress={interpolate(frame, [takeawayAt + 4, takeawayAt + 12], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            })}
          />
          {scene.takeaway}
        </div>
      ) : null}
    </SceneFrame>
  );
};
