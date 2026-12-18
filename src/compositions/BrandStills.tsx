import { AbsoluteFill, Img, staticFile } from "remotion";
import { BRAND, COLORS, FONTS } from "../brand/brand";
import { BANNER_SAFE_AREA } from "../lib/brand-stills";

// Profile picture and watermark: the logo fills the square (its own rounded corners stay transparent).
export const LogoStill: React.FC = () => (
  <AbsoluteFill>
    <Img
      src={staticFile(BRAND.logoFile)}
      style={{ width: "100%", height: "100%" }}
    />
  </AbsoluteFill>
);

const HEX = "M0 -100 L86.6 -50 L86.6 50 L0 100 L-86.6 50 L-86.6 -50 Z";

const HexOutline: React.FC<{
  x: number;
  y: number;
  size: number;
  opacity: number;
  rotate?: number;
}> = ({ x, y, size, opacity, rotate = 30 }) => (
  <path
    d={HEX}
    transform={`translate(${x} ${y}) rotate(${rotate}) scale(${size / 200})`}
    fill="none"
    stroke={COLORS.white}
    strokeOpacity={opacity}
    strokeWidth={(3 * 200) / size}
    strokeLinejoin="round"
  />
);

export const ChannelBanner: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: COLORS.night }}>
    <AbsoluteFill
      style={{
        background: `radial-gradient(1300px 900px at 18% 30%, ${COLORS.navy}, transparent 70%)`,
      }}
    />
    <AbsoluteFill
      style={{
        background: `radial-gradient(1200px 900px at 85% 75%, ${COLORS.blue}66, transparent 70%)`,
      }}
    />
    <AbsoluteFill
      style={{
        backgroundImage: `radial-gradient(${COLORS.white}14 2px, transparent 2px)`,
        backgroundSize: "48px 48px",
      }}
    />
    <AbsoluteFill>
      <svg width="100%" height="100%" viewBox="0 0 2560 1440">
        <HexOutline x={210} y={300} size={420} opacity={0.12} />
        <HexOutline x={420} y={1180} size={300} opacity={0.08} />
        <HexOutline x={2340} y={260} size={340} opacity={0.1} />
        <HexOutline x={2200} y={1150} size={480} opacity={0.12} />
      </svg>
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <div
        style={{
          ...BANNER_SAFE_AREA,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 56,
        }}
      >
        <Img
          src={staticFile(BRAND.logoFile)}
          style={{ width: 300, height: 300 }}
        />
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontFamily: FONTS.heading,
              fontWeight: 700,
              fontSize: 104,
              lineHeight: 1.05,
              color: COLORS.white,
              whiteSpace: "nowrap",
            }}
          >
            {BRAND.name}
          </div>
          <div
            style={{
              fontFamily: FONTS.body,
              fontWeight: 600,
              fontSize: 46,
              color: COLORS.blueLight,
              whiteSpace: "nowrap",
            }}
          >
            {BRAND.tagline}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  </AbsoluteFill>
);
