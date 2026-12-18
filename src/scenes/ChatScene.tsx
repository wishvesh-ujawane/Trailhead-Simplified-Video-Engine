import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { springAt } from "../components/anim";
import { CheckIcon, Icon } from "../components/Icon";
import { Orb } from "../components/Orb";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

const STEP_WORK_FRAMES = 14;

const pop = (p: number, from: "left" | "right") => ({
  opacity: Math.min(1, p * 1.4),
  transform: `translateY(${(1 - p) * 30}px) scale(${0.85 + p * 0.15})`,
  transformOrigin: from === "right" ? "100% 100%" : "0% 100%",
});

const Spinner: React.FC<{ readonly size: number }> = ({ size }) => {
  const frame = useCurrentFrame();
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ transform: `rotate(${frame * 18}deg)` }}>
      <circle cx="12" cy="12" r="9" fill="none" stroke={COLORS.panelBorder} strokeWidth="3" />
      <circle cx="12" cy="12" r="9" fill="none" stroke={COLORS.blueLight} strokeWidth="3" strokeLinecap="round" strokeDasharray="16 40" />
    </svg>
  );
};

const TypingDots: React.FC = () => {
  const frame = useCurrentFrame();
  return (
    <div style={{ display: "flex", gap: 12, padding: "26px 32px", borderRadius: "32px 32px 32px 8px", background: COLORS.white }}>
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          style={{
            width: 16,
            height: 16,
            borderRadius: 8,
            background: COLORS.navy,
            opacity: 0.4 + 0.6 * Math.max(0, Math.sin((frame - i * 4) / 3)),
            transform: `translateY(${-6 * Math.max(0, Math.sin((frame - i * 4) / 3))}px)`,
          }}
        />
      ))}
    </div>
  );
};

export const ChatScene: React.FC<SceneProps<"chat">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = scene.steps.length;

  const userAt = voice ? voice.startFrame : 8;
  const stepAts = scene.steps.reduce<number[]>((acc, step, i) => {
    const fallback = Math.round(durationInFrames * (0.3 + (0.25 * i) / Math.max(1, n - 1)));
    const at = cueFrame(scene.voiceover, voice, step.cue ?? step.label, fallback);
    acc.push(Math.max(at, (acc[i - 1] ?? userAt) + 10));
    return acc;
  }, []);
  const lastStepDone = n > 0 ? stepAts[n - 1] + STEP_WORK_FRAMES : userAt + 12;
  const replyAt = Math.max(
    lastStepDone + 8,
    cueFrame(scene.voiceover, voice, scene.replyCue, Math.round(durationInFrames * 0.68)),
  );

  const windowIn = springAt(frame, fps, 0, 14);
  const user = springAt(frame, fps, userAt, 14);
  const reasoning = n > 0 ? springAt(frame, fps, stepAts[0] - 6) : 0;
  const reply = springAt(frame, fps, replyAt, 14);
  const typing = frame >= lastStepDone && frame < replyAt;

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={0}>
      <div
        style={{
          borderRadius: 44,
          overflow: "hidden",
          background: COLORS.panel,
          border: `2px solid ${COLORS.panelBorder}`,
          boxShadow: `0 40px 120px ${COLORS.night}, 0 0 80px ${COLORS.blue}33`,
          opacity: windowIn,
          transform: `translateY(${(1 - windowIn) * 80}px) scale(${0.94 + windowIn * 0.06})`,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            padding: "28px 36px",
            borderBottom: `2px solid ${COLORS.panelBorder}`,
            background: `linear-gradient(90deg, ${COLORS.navy}99, transparent)`,
          }}
        >
          <Orb icon="agent" size={80} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
            <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 42, color: COLORS.white }}>
              {scene.agentName}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, fontFamily: FONTS.body, fontWeight: 600, fontSize: 28, color: COLORS.mint }}>
              <div style={{ width: 14, height: 14, borderRadius: 7, background: COLORS.mint }} />
              AI agent
            </div>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 30, padding: 36 }}>
          <div
            style={{
              ...pop(user, "right"),
              alignSelf: "flex-end",
              maxWidth: "80%",
              display: "flex",
              alignItems: "flex-end",
              gap: 14,
            }}
          >
            <div
              style={{
                padding: "24px 32px",
                borderRadius: "32px 32px 8px 32px",
                background: COLORS.blue,
                color: COLORS.white,
                fontFamily: FONTS.body,
                fontWeight: 600,
                fontSize: 40,
                lineHeight: 1.3,
              }}
            >
              {scene.user}
            </div>
            <div
              style={{
                flexShrink: 0,
                width: 64,
                height: 64,
                borderRadius: 32,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: COLORS.panelBorder,
              }}
            >
              <Icon name="user" size={36} color={COLORS.blueLight} />
            </div>
          </div>

          {n > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 16, opacity: reasoning }}>
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 12,
                  fontFamily: FONTS.body,
                  fontWeight: 700,
                  fontSize: 26,
                  letterSpacing: 3,
                  textTransform: "uppercase",
                  color: COLORS.muted,
                }}
              >
                <Icon name="agent" size={30} color={COLORS.mint} />
                Reasoning
              </div>
              {scene.steps.map((step, i) => {
                const p = springAt(frame, fps, stepAts[i], 14);
                const done = interpolate(frame, [stepAts[i] + STEP_WORK_FRAMES, stepAts[i] + STEP_WORK_FRAMES + 8], [0, 1], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                const working = frame >= stepAts[i] && done === 0;
                return (
                  <div
                    key={`${step.label}-${i}`}
                    style={{
                      ...pop(p, "left"),
                      display: "flex",
                      alignItems: "center",
                      gap: 24,
                      padding: "18px 26px",
                      borderRadius: 22,
                      background: COLORS.night,
                      border: `2px solid ${working ? COLORS.blue : COLORS.panelBorder}`,
                    }}
                  >
                    <div style={{ width: 48, height: 48, flexShrink: 0, position: "relative" }}>
                      {done > 0 ? (
                        <div
                          style={{
                            width: 48,
                            height: 48,
                            borderRadius: 24,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            background: COLORS.mint,
                            transform: `scale(${0.6 + done * 0.4})`,
                          }}
                        >
                          <CheckIcon size={32} color={COLORS.night} progress={done} />
                        </div>
                      ) : (
                        <Spinner size={48} />
                      )}
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                      <div
                        style={{
                          fontFamily: FONTS.body,
                          fontWeight: 700,
                          fontSize: 24,
                          letterSpacing: 2,
                          textTransform: "uppercase",
                          color: COLORS.blueLight,
                        }}
                      >
                        {step.label}
                      </div>
                      <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 36, color: COLORS.white }}>
                        {step.value}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : null}

          <div style={{ position: "relative", display: "flex", alignItems: "flex-end", gap: 14 }}>
            <div style={{ opacity: Math.max(reply, typing ? 1 : 0) }}>
              <Orb icon="agent" size={64} />
            </div>
            <div
              style={{
                ...pop(reply, "left"),
                maxWidth: "82%",
                padding: "26px 32px",
                borderRadius: "32px 32px 32px 8px",
                background: COLORS.white,
                color: COLORS.night,
                fontFamily: FONTS.body,
                fontWeight: 600,
                fontSize: 40,
                lineHeight: 1.3,
              }}
            >
              {scene.reply}
            </div>
            {typing ? (
              <div style={{ position: "absolute", left: 78, bottom: 0 }}>
                <TypingDots />
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </SceneFrame>
  );
};
