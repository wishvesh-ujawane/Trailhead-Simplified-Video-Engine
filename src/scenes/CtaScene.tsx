import { Easing, Img, interpolate, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BRAND, COLORS, CONTENT_WIDTH, FONTS } from "../brand/brand";
import { AnimatedWords } from "../components/AnimatedWords";
import { enterUp, springAt } from "../components/anim";
import { CheckIcon } from "../components/Icon";
import { SceneFrame } from "../components/SceneFrame";
import { cueFrame, type SceneProps } from "./types";

type Channel = SceneProps<"cta">["scene"]["channels"][number];

const ROW_HEIGHT = 150;
const ROW_GAP = 24;
const BUTTON_WIDTH = 270;
const ROW_PADDING = 24;

const PlatformGlyph: React.FC<{ readonly platform: Channel["platform"] }> = ({ platform }) => (
  <svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke={COLORS.white} strokeWidth={2} strokeLinejoin="round">
    {platform === "youtube" ? (
      <>
        <rect x="2" y="5" width="20" height="14" rx="4" />
        <path d="M10 9l5 3-5 3z" fill={COLORS.white} />
      </>
    ) : (
      <>
        <rect x="3" y="3" width="18" height="18" rx="5" />
        <circle cx="12" cy="12" r="4" />
        <circle cx="17.3" cy="6.7" r="0.8" fill={COLORS.white} />
      </>
    )}
  </svg>
);

const Cursor: React.FC = () => (
  <svg width={64} height={64} viewBox="0 0 24 24">
    <path
      d="M5 3l14 8-6 1.6L10 19z"
      fill={COLORS.white}
      stroke={COLORS.night}
      strokeWidth={1.5}
      strokeLinejoin="round"
    />
  </svg>
);

// Channel pills; a cursor glides to each button and taps it on its cue word.
const Channels: React.FC<{
  readonly channels: readonly Channel[];
  readonly tapAts: readonly number[];
  readonly enterAt: number;
}> = ({ channels, tapAts, enterAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const target = (i: number) => ({
    x: CONTENT_WIDTH - ROW_PADDING - BUTTON_WIDTH / 2,
    y: i * (ROW_HEIGHT + ROW_GAP) + ROW_HEIGHT / 2,
  });
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) } as const;
  const height = channels.length * ROW_HEIGHT + (channels.length - 1) * ROW_GAP;

  // Cursor path: start below the pills, then move to each button just before its tap.
  let pos = { x: CONTENT_WIDTH * 0.35, y: height + 120 };
  tapAts.forEach((at, i) => {
    const t = interpolate(frame, [at - 12, at - 2], [0, 1], clamp);
    const to = target(i);
    pos = { x: pos.x + (to.x - pos.x) * t, y: pos.y + (to.y - pos.y) * t };
  });
  const cursorIn = interpolate(frame, [tapAts[0] - 18, tapAts[0] - 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  // Move off and fade out after the last tap so the cursor never hides a label.
  const lastTap = tapAts[tapAts.length - 1];
  const leave = interpolate(frame, [lastTap + 10, lastTap + 22], [0, 1], clamp);
  pos = { x: pos.x + leave * 60, y: pos.y + leave * 90 };

  return (
    <div style={{ position: "relative", width: CONTENT_WIDTH, display: "flex", flexDirection: "column", gap: ROW_GAP }}>
      {channels.map((channel, i) => {
        const p = springAt(frame, fps, enterAt + i * 6, 14);
        const at = tapAts[i];
        const press = frame >= at && frame < at + 4 ? 0.94 : 1;
        const done = interpolate(frame, [at + 3, at + 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        return (
          <div
            key={channel.platform}
            style={{
              ...enterUp(p, 40),
              height: ROW_HEIGHT,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: `0 ${ROW_PADDING}px`,
              borderRadius: ROW_HEIGHT / 2,
              background: COLORS.panel,
              border: `2px solid ${COLORS.panelBorder}`,
              textAlign: "left",
            }}
          >
            <div
              style={{
                flexShrink: 0,
                width: 96,
                height: 96,
                borderRadius: 48,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                background: `linear-gradient(145deg, ${COLORS.blue}, ${COLORS.navy})`,
              }}
            >
              <PlatformGlyph platform={channel.platform} />
            </div>
            <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: 2 }}>
              <div style={{ fontFamily: FONTS.body, fontWeight: 700, fontSize: 24, letterSpacing: 3, textTransform: "uppercase", color: COLORS.muted }}>
                {channel.platform === "youtube" ? "YouTube" : "Instagram"}
              </div>
              <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 32, color: COLORS.white, whiteSpace: "nowrap" }}>
                {channel.handle}
              </div>
            </div>
            <div
              style={{
                flexShrink: 0,
                width: BUTTON_WIDTH,
                height: 96,
                borderRadius: 48,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 10,
                background: done > 0.5 ? COLORS.panelBorder : COLORS.blue,
                color: done > 0.5 ? COLORS.mint : COLORS.white,
                fontFamily: FONTS.heading,
                fontWeight: 700,
                fontSize: 34,
                transform: `scale(${press})`,
                boxShadow: done > 0.5 ? "none" : `0 12px 36px ${COLORS.blue}66`,
              }}
            >
              {done > 0.5 ? (
                <>
                  <CheckIcon size={36} color={COLORS.mint} progress={done} />
                  {channel.doneLabel}
                </>
              ) : (
                channel.button
              )}
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: pos.x - 10,
          top: pos.y - 6,
          opacity: cursorIn * (1 - leave),
          transform: `scale(${tapAts.some((at) => frame >= at && frame < at + 4) ? 0.85 : 1})`,
          transformOrigin: "10px 6px",
        }}
      >
        <Cursor />
      </div>
    </div>
  );
};

export const CtaScene: React.FC<SceneProps<"cta">> = ({ scene, durationInFrames, voice }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const logo = springAt(frame, fps, 0, 12);
  const words = scene.headline.split(/\s+/).length;
  const buttonIn = springAt(frame, fps, 14 + words * 3);
  const pulse = 1 + Math.max(0, Math.sin((frame - 30) / 6)) * 0.04 * buttonIn;
  const hasChannels = scene.channels.length > 0;
  const channelsAt = 14 + words * 3;
  const tapAts = scene.channels.reduce<number[]>((acc, channel, i) => {
    const fallback = Math.round(durationInFrames * (0.35 + 0.2 * i));
    const at = cueFrame(scene.voiceover, voice, channel.cue ?? channel.button, fallback);
    acc.push(Math.max(at, (acc[i - 1] ?? channelsAt + 10) + 14));
    return acc;
  }, []);

  return (
    <SceneFrame durationInFrames={durationInFrames} align="center" gap={hasChannels ? 34 : 40}>
      <Img
        src={staticFile(BRAND.logoFile)}
        style={{
          width: hasChannels ? 200 : 240,
          height: hasChannels ? 200 : 240,
          borderRadius: hasChannels ? 46 : 56,
          transform: `scale(${logo})`,
        }}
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
      {hasChannels ? (
        <Channels channels={scene.channels} tapAts={tapAts} enterAt={channelsAt} />
      ) : (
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
      )}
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
