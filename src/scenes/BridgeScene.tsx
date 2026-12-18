import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { enterFromSide, enterUp, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

const LABEL = {
  fontFamily: FONTS.body,
  fontWeight: 700,
  fontSize: 26,
  letterSpacing: 3,
  textTransform: "uppercase",
} as const;

// "Why the usual advice fails + quick roadmap": myth card is crossed out, the real
// question appears, then the numbered roadmap of the video.
export const BridgeScene: React.FC<SceneProps<"bridge">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { myth, truth, roadmap } = scene;

  const bustAt = cueFrame(scene.voiceover, voice, myth.bustCue, Math.round(durationInFrames * 0.3));
  const truthAt = truth
    ? Math.max(bustAt + 8, cueFrame(scene.voiceover, voice, truth.cue, Math.round(durationInFrames * 0.45)))
    : bustAt;
  const roadmapAt = Math.max(
    truthAt + 10,
    cueFrame(scene.voiceover, voice, roadmap.cue, Math.round(durationInFrames * 0.65)),
  );

  const mythIn = springAt(frame, fps, 0, 14);
  const bust = springAt(frame, fps, bustAt, 10);
  const strike = interpolate(frame, [bustAt, bustAt + 6], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={36}>
      <div
        style={{
          position: "relative",
          padding: "28px 36px",
          borderRadius: 28,
          background: COLORS.panel,
          border: `2px solid ${COLORS.panelBorder}`,
          opacity: mythIn * interpolate(strike, [0, 1], [1, 0.6]),
          transform: `translateY(${(1 - mythIn) * 40}px) scale(${0.94 + mythIn * 0.06})`,
        }}
      >
        <div style={{ ...LABEL, color: COLORS.muted }}>{myth.label}</div>
        <div style={{ position: "relative", display: "inline-block", marginTop: 8 }}>
          <span style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 52, color: COLORS.white }}>
            {`\u201C${myth.text}\u201D`}
          </span>
          <div
            style={{
              position: "absolute",
              left: -6,
              top: "52%",
              height: 8,
              width: `calc(${strike * 100}% + 12px)`,
              borderRadius: 4,
              background: COLORS.danger,
              opacity: strike > 0 ? 1 : 0,
            }}
          />
        </div>
        <div
          style={{
            position: "absolute",
            right: -18,
            top: -26,
            width: 88,
            height: 88,
            borderRadius: 44,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: COLORS.danger,
            boxShadow: `0 10px 30px ${COLORS.night}`,
            transform: `scale(${bust}) rotate(${(1 - bust) * -40}deg)`,
          }}
        >
          <svg width={44} height={44} viewBox="0 0 24 24">
            <path d="M6 6l12 12M18 6L6 18" stroke={COLORS.white} strokeWidth={3.5} strokeLinecap="round" />
          </svg>
        </div>
      </div>

      {truth ? (
        <div
          style={{
            ...enterUp(springAt(frame, fps, truthAt, 14), 60),
            padding: "30px 36px",
            borderRadius: 28,
            background: `linear-gradient(135deg, ${COLORS.navy}, ${COLORS.panel})`,
            border: `3px solid ${COLORS.blue}`,
            boxShadow: `0 0 50px ${COLORS.blue}44`,
          }}
        >
          <div style={{ ...LABEL, color: COLORS.blueLight }}>{truth.label}</div>
          <div
            style={{
              marginTop: 8,
              fontFamily: FONTS.heading,
              fontWeight: 700,
              fontSize: 56,
              lineHeight: 1.2,
              color: COLORS.white,
            }}
          >
            {truth.text}
          </div>
        </div>
      ) : null}

      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        {roadmap.heading ? (
          <div style={{ ...enterUp(springAt(frame, fps, roadmapAt), 20), ...LABEL, fontSize: 30, color: COLORS.mint }}>
            {roadmap.heading}
          </div>
        ) : null}
        {roadmap.items.map((item, i) => (
          <div
            key={`${i}-${item}`}
            style={{
              ...enterFromSide(springAt(frame, fps, roadmapAt + 4 + i * 6, 14), "right"),
              display: "flex",
              alignItems: "center",
              gap: 26,
              padding: "20px 28px",
              borderRadius: 24,
              background: COLORS.panel,
              borderLeft: `8px solid ${COLORS.blue}`,
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 60,
                height: 60,
                borderRadius: 30,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: COLORS.blue,
                color: COLORS.white,
                fontFamily: FONTS.heading,
                fontWeight: 700,
                fontSize: 32,
              }}
            >
              {i + 1}
            </div>
            <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 44, color: COLORS.white }}>{item}</div>
          </div>
        ))}
      </div>
    </SceneFrame>
  );
};
