import { AbsoluteFill, Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, COLORS, FONTS, VIDEO_FORMAT } from "../brand/brand";
import { enterFromSide, springAt } from "../components/anim";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

const WIPE_FRAMES = 24;
const BAND = 1100;
const SKEW_DEG = 18;
const TAG_COLORS = [COLORS.blue, COLORS.green, COLORS.green, COLORS.navy];

const LABEL = {
  alignSelf: "flex-start",
  padding: "10px 24px",
  borderRadius: 999,
  fontFamily: FONTS.body,
  fontWeight: 700,
  fontSize: 26,
  letterSpacing: 3,
  textTransform: "uppercase",
} as const;

// Three adjacent skewed bands cross the frame; together they cover it completely around
// the midpoint, which is where the cards swap.
const Wipe: React.FC<{ readonly at: number }> = ({ at }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [at, at + WIPE_FRAMES], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: Easing.inOut(Easing.cubic),
  });
  if (t <= 0 || t >= 1) return null;
  const total = BAND * 3;
  const x = interpolate(t, [0, 1], [-total - 500, VIDEO_FORMAT.width + 500]);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <div
        style={{
          position: "absolute",
          left: x,
          top: -400,
          height: VIDEO_FORMAT.height + 800,
          display: "flex",
          transform: `skewX(-${SKEW_DEG}deg)`,
        }}
      >
        {[COLORS.navy, COLORS.blue, COLORS.mint].map((c) => (
          <div key={c} style={{ width: BAND, height: "100%", background: c }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

export const RevealScene: React.FC<SceneProps<"reveal">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const wipeAt = cueFrame(scene.voiceover, voice, scene.wipeCue, Math.round(durationInFrames * 0.3));
  const swapAt = wipeAt + WIPE_FRAMES / 2;
  const after = frame >= swapAt;
  const rowAts = scene.after.rows.reduce<number[]>((acc, row, i) => {
    const fallback = swapAt + 8 + i * 10;
    acc.push(Math.max((acc[i - 1] ?? swapAt) + 6, cueFrame(scene.voiceover, voice, row.cue ?? row.tag, fallback)));
    return acc;
  }, []);
  const brandAt = scene.brandCue ? cueFrame(scene.voiceover, voice, scene.brandCue, -1) : -1;
  const brand = brandAt >= 0 ? springAt(frame, fps, Math.max(brandAt, swapAt + 6), 12) : 0;
  const card = springAt(frame, fps, after ? swapAt : 0, 14);

  return (
    <>
      <SceneFrame durationInFrames={durationInFrames} gap={40}>
        {after ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 26,
              padding: 36,
              borderRadius: 32,
              background: COLORS.panel,
              border: `3px solid ${COLORS.mint}`,
              boxShadow: `0 0 60px ${COLORS.mint}33`,
              opacity: card,
              transform: `scale(${0.92 + card * 0.08})`,
            }}
          >
            <div style={{ ...LABEL, background: COLORS.mint, color: COLORS.night }}>{scene.after.label}</div>
            {scene.after.rows.map((row, i) => (
              <div
                key={`${i}-${row.tag}`}
                style={{
                  ...enterFromSide(springAt(frame, fps, rowAts[i], 14), "right", 60),
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 22,
                }}
              >
                <div
                  style={{
                    flexShrink: 0,
                    width: 170,
                    padding: "8px 0",
                    borderRadius: 14,
                    textAlign: "center",
                    background: TAG_COLORS[i % TAG_COLORS.length],
                    color: i === 0 ? COLORS.white : COLORS.mint,
                    fontFamily: FONTS.heading,
                    fontWeight: 700,
                    fontSize: 32,
                  }}
                >
                  {row.tag}
                </div>
                <div style={{ fontFamily: FONTS.body, fontWeight: 600, fontSize: 40, lineHeight: 1.3, color: COLORS.white }}>
                  {row.text}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 24,
              padding: 40,
              borderRadius: 32,
              background: COLORS.panel,
              border: `2px solid ${COLORS.panelBorder}`,
              opacity: card,
              transform: `translateY(${(1 - card) * 40}px)`,
            }}
          >
            <div style={{ ...LABEL, background: COLORS.panelBorder, color: COLORS.muted }}>{scene.before.label}</div>
            <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 60, lineHeight: 1.2, color: COLORS.muted }}>
              {`\u201C${scene.before.text}\u201D`}
            </div>
          </div>
        )}
        {brandAt >= 0 ? (
          <div
            style={{
              alignSelf: "center",
              display: "flex",
              alignItems: "center",
              gap: 20,
              padding: "16px 36px 16px 16px",
              borderRadius: 999,
              background: COLORS.panel,
              border: `2px solid ${COLORS.blue}`,
              opacity: Math.min(1, brand * 1.5),
              transform: `scale(${0.5 + brand * 0.5})`,
            }}
          >
            <Img src={staticFile(BRAND.logoFile)} style={{ width: 72, height: 72, borderRadius: 18 }} />
            <span style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 44, color: COLORS.white }}>{BRAND.name}</span>
          </div>
        ) : null}
      </SceneFrame>
      <Wipe at={wipeAt} />
    </>
  );
};
