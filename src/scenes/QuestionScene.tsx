import { useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { enterUp, springAt } from "../components/anim";
import { Pill } from "../components/Pill";
import { SceneFrame } from "../components/SceneFrame";
import { revealSchedule, type SceneProps } from "./types";

const Glyph: React.FC<{ readonly letter: string; readonly color: string }> = ({ letter, color }) => (
  <div
    style={{
      flexShrink: 0,
      fontFamily: FONTS.heading,
      fontWeight: 700,
      fontSize: 84,
      lineHeight: 1,
      color,
    }}
  >
    {letter}
  </div>
);

export const QuestionScene: React.FC<SceneProps<"question">> = ({ scene, durationInFrames }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const answerStart = Math.round(durationInFrames * 0.32);
  const reveals = revealSchedule(scene.answer.length, durationInFrames, answerStart + 10, 0.8);

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={32}>
      <div style={{ ...enterUp(springAt(frame, fps, 0)), display: "flex", gap: 16 }}>
        <Pill>{scene.label}</Pill>
        {scene.level ? <Pill variant="navy">{scene.level}</Pill> : null}
      </div>
      <div
        style={{
          ...enterUp(springAt(frame, fps, 6), 60),
          display: "flex",
          gap: 28,
          padding: 44,
          borderRadius: 32,
          background: COLORS.panel,
          border: `3px solid ${COLORS.blue}`,
        }}
      >
        <Glyph letter="Q" color={COLORS.blueLight} />
        <div
          style={{
            fontFamily: FONTS.heading,
            fontWeight: 600,
            fontSize: scene.question.length > 90 ? 46 : 54,
            lineHeight: 1.3,
            color: COLORS.white,
          }}
        >
          {scene.question}
        </div>
      </div>
      {scene.answer.length > 0 ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, answerStart), 30),
            display: "flex",
            gap: 28,
            padding: "36px 44px",
            borderRadius: 32,
            background: `${COLORS.green}40`,
            border: `2px solid ${COLORS.green}`,
          }}
        >
          <Glyph letter="A" color={COLORS.mint} />
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {scene.answer.map((point, i) => (
              <div
                key={`${i}-${point}`}
                style={{
                  ...enterUp(springAt(frame, fps, reveals[i]), 20),
                  display: "flex",
                  gap: 16,
                  fontFamily: FONTS.body,
                  fontWeight: 600,
                  fontSize: 38,
                  lineHeight: 1.3,
                  color: COLORS.white,
                }}
              >
                <span style={{ color: COLORS.mint }}>{"\u2713"}</span>
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>
      ) : null}
    </SceneFrame>
  );
};
