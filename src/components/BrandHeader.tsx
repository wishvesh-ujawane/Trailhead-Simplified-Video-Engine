import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { BRAND, COLORS, FONTS, SAFE_ZONE } from "../brand/brand";

export const BrandHeader: React.FC<{ readonly opacity: number }> = ({ opacity }) => {
  const frame = useCurrentFrame();
  const intro = interpolate(frame, [0, 12], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <div
      style={{
        position: "absolute",
        top: 110,
        left: SAFE_ZONE.x,
        display: "flex",
        alignItems: "center",
        gap: 20,
        opacity: opacity * intro,
      }}
    >
      <Img src={staticFile(BRAND.logoFile)} style={{ width: 72, height: 72, borderRadius: 18 }} />
      <span
        style={{
          fontFamily: FONTS.heading,
          fontWeight: 600,
          fontSize: 34,
          color: COLORS.white,
          letterSpacing: 0.5,
        }}
      >
        {BRAND.name}
      </span>
    </div>
  );
};
