import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { Icon } from "../components/Icon";
import { Orb } from "../components/Orb";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

const ORB = 150;
const ROW_HEIGHT = 170;
const ROW_GAP = 28;
const RAIL = 140;
const SPINE_X = ORB / 2;

export const BreakdownScene: React.FC<SceneProps<"breakdown">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const n = scene.parts.length;
  const headingWords = scene.heading ? scene.heading.split(/\s+/).length : 0;
  const hubAt = 4 + headingWords * 2;

  // Each part appears when its title (or cue) is spoken; otherwise spread across the scene.
  const reveals = scene.parts.reduce<number[]>((acc, part, i) => {
    const fallback = Math.round(durationInFrames * (0.22 + (0.5 * i) / Math.max(1, n - 1)));
    const at = cueFrame(scene.voiceover, voice, part.cue ?? part.title, fallback);
    acc.push(Math.max(at, (acc[i - 1] ?? hubAt + 6) + 6));
    return acc;
  }, []);

  const hub = springAt(frame, fps, hubAt, 12);
  const centers = scene.parts.map((_, i) => i * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT / 2);
  const spine = interpolate(
    frame,
    [hubAt + 4, ...reveals],
    [0, ...centers.map((c) => c + ROW_GAP + 10)],
    { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
  );
  const active = reveals.reduce((acc, r, i) => (frame >= r ? i : acc), -1);

  return (
    <SceneFrame durationInFrames={durationInFrames} gap={0}>
      {scene.heading ? (
        <AnimatedWords text={scene.heading} fontSize={68} style={{ marginBottom: 48 }} />
      ) : null}
      <div style={{ display: "flex", alignItems: "center", gap: 36, opacity: hub, transform: `scale(${0.6 + hub * 0.4})`, transformOrigin: `${SPINE_X}px 50%` }}>
        <Orb icon={scene.hubIcon} size={ORB} />
        <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 72, color: COLORS.white }}>
          {scene.hub}
        </div>
      </div>
      <div style={{ position: "relative", marginTop: ROW_GAP, display: "flex", flexDirection: "column", gap: ROW_GAP }}>
        <div
          style={{
            position: "absolute",
            left: SPINE_X - 3,
            top: -ROW_GAP - 10,
            width: 6,
            height: spine,
            borderRadius: 3,
            background: `linear-gradient(${COLORS.blueLight}, ${COLORS.mint})`,
          }}
        />
        {scene.parts.map((part, i) => {
          const p = springAt(frame, fps, reveals[i], 14);
          const isActive = i === active;
          return (
            <div key={part.title} style={{ display: "flex", alignItems: "center", height: ROW_HEIGHT }}>
              <div style={{ position: "relative", width: RAIL, height: ROW_HEIGHT, flexShrink: 0 }}>
                <div
                  style={{
                    position: "absolute",
                    left: SPINE_X,
                    top: ROW_HEIGHT / 2 - 2,
                    width: (RAIL - SPINE_X) * Math.min(1, p),
                    height: 4,
                    background: COLORS.mint,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: SPINE_X - 13,
                    top: ROW_HEIGHT / 2 - 13,
                    width: 26,
                    height: 26,
                    borderRadius: 13,
                    background: COLORS.mint,
                    border: `4px solid ${COLORS.night}`,
                    transform: `scale(${p})`,
                  }}
                />
              </div>
              <div
                style={{
                  flex: 1,
                  height: ROW_HEIGHT,
                  display: "flex",
                  alignItems: "center",
                  gap: 28,
                  padding: "0 32px",
                  borderRadius: 28,
                  background: COLORS.panel,
                  border: `2px solid ${isActive ? COLORS.blue : COLORS.panelBorder}`,
                  boxShadow: isActive ? `0 0 40px ${COLORS.blue}55` : "none",
                  opacity: Math.min(1, p * 1.4),
                  transform: `translateX(${(1 - p) * 60}px) scale(${0.9 + p * 0.1})`,
                }}
              >
                <div
                  style={{
                    flexShrink: 0,
                    width: 100,
                    height: 100,
                    borderRadius: 26,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: `linear-gradient(145deg, ${COLORS.blue}, ${COLORS.navy})`,
                  }}
                >
                  <Icon name={part.icon} size={54} color={COLORS.white} />
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 46, color: COLORS.white }}>
                    {part.title}
                  </div>
                  <div
                    style={{
                      ...enterUp(springAt(frame, fps, reveals[i] + 6), 12),
                      fontFamily: FONTS.body,
                      fontWeight: 600,
                      fontSize: 32,
                      lineHeight: 1.3,
                      color: isActive ? COLORS.mint : COLORS.muted,
                    }}
                  >
                    {part.detail}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </SceneFrame>
  );
};
