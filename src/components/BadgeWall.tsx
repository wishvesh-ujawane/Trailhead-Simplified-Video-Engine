import { interpolate, random, useCurrentFrame } from "remotion";
import { COLORS, CONTENT_WIDTH, FONTS } from "../brand/brand";

const COLS = 5;
const ROWS = 6;
const CELL = CONTENT_WIDTH / COLS;
const BADGE = 132;
const TINTS = [COLORS.navy, COLORS.blue, COLORS.green];

// Generic, code-drawn badge (no real Trailhead artwork): ring + star.
const Badge: React.FC<{ readonly tint: string }> = ({ tint }) => (
  <svg width={BADGE} height={BADGE} viewBox="0 0 48 48">
    <circle cx="24" cy="24" r="22" fill={tint} stroke={COLORS.blueLight} strokeWidth="2" />
    <circle cx="24" cy="24" r="16" fill="none" stroke={COLORS.white} strokeOpacity="0.35" strokeWidth="1.5" />
    <path
      d="M24 13l3.2 6.6 7.2 1-5.2 5 1.3 7.2L24 29.4l-6.5 3.4 1.3-7.2-5.2-5 7.2-1z"
      fill={COLORS.white}
      fillOpacity="0.9"
    />
  </svg>
);

// A wall of badges with a label, struck through at `strikeAt` and scattered at `clearAt`.
export const BadgeWall: React.FC<{
  readonly label: string;
  readonly strikeAt: number;
  readonly clearAt: number;
  readonly height: number;
}> = ({ label, strikeAt, clearAt, height }) => {
  const frame = useCurrentFrame();
  const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
  const strike = interpolate(frame, [strikeAt, strikeAt + 6], [0, 1], clamp);
  const scatter = interpolate(frame, [clearAt, clearAt + 14], [0, 1], clamp);
  const dim = interpolate(strike, [0, 1], [1, 0.35]);
  const labelOpacity = Math.max(0, 1 - scatter * 2);
  const drift = -frame * 0.6;
  const rows = Math.max(ROWS, Math.ceil(height / CELL) + 1);

  if (scatter >= 1) return null;

  const edgeFade = "linear-gradient(transparent 0, #000 120px, #000 calc(100% - 160px), transparent 100%)";

  return (
    <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, maskImage: edgeFade, WebkitMaskImage: edgeFade }}>
        {Array.from({ length: rows * COLS }, (_, i) => {
          const col = i % COLS;
          const row = Math.floor(i / COLS);
          const x = col * CELL + (CELL - BADGE) / 2;
          const y = row * CELL + (CELL - BADGE) / 2 + drift + (col % 2) * (CELL / 2);
          const dx = x + BADGE / 2 - CONTENT_WIDTH / 2;
          const dy = y + BADGE / 2 - height / 2;
          const spread = 1.2 + random(`badge-${i}`) * 1.6;
          return (
            <div
              key={i}
              style={{
                position: "absolute",
                left: x,
                top: y,
                opacity: dim * (1 - scatter),
                transform: `translate(${dx * scatter * spread}px, ${dy * scatter * spread}px) rotate(${scatter * (random(`spin-${i}`) - 0.5) * 120}deg)`,
              }}
            >
              <Badge tint={TINTS[i % TINTS.length]} />
            </div>
          );
        })}
      </div>
      <div
        style={{
          position: "absolute",
          left: 0,
          right: 0,
          top: height / 2 - 70,
          display: "flex",
          justifyContent: "center",
          opacity: labelOpacity,
        }}
      >
        <div
          style={{
            padding: "26px 56px",
            borderRadius: 999,
            background: COLORS.panel,
            border: `3px solid ${COLORS.panelBorder}`,
            boxShadow: `0 20px 60px ${COLORS.night}`,
            fontFamily: FONTS.heading,
            fontWeight: 700,
            fontSize: 72,
            color: COLORS.white,
          }}
        >
          {label}
        </div>
      </div>
      <svg
        width={CONTENT_WIDTH}
        height={height}
        style={{ position: "absolute", inset: 0, opacity: labelOpacity }}
      >
        <line
          x1={40}
          y1={height * 0.68}
          x2={CONTENT_WIDTH - 40}
          y2={height * 0.32}
          stroke={COLORS.mint}
          strokeWidth={28}
          strokeLinecap="round"
          pathLength={1}
          strokeDasharray={1}
          strokeDashoffset={1 - strike}
          opacity={strike > 0 ? 1 : 0}
        />
      </svg>
    </div>
  );
};
