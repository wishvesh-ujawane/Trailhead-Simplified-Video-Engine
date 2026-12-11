import { AbsoluteFill } from "remotion";
import { COLORS, FONTS } from "../brand/brand";

export type InvalidVideoProps = {
  slug: string;
  errors: string[];
};

// Shown in Studio when videos/<slug>/video.json fails validation.
export const InvalidVideo: React.FC<InvalidVideoProps> = ({ slug, errors }) => (
  <AbsoluteFill
    style={{
      backgroundColor: COLORS.night,
      padding: 80,
      gap: 32,
      fontFamily: FONTS.body,
      color: COLORS.white,
    }}
  >
    <div style={{ fontFamily: FONTS.heading, fontWeight: 700, fontSize: 64, color: "#FF8A80" }}>
      Invalid video.json
    </div>
    <div style={{ fontSize: 40, color: COLORS.mint }}>videos/{slug}/video.json</div>
    {errors.map((e) => (
      <div key={e} style={{ fontSize: 34, lineHeight: 1.4 }}>
        {"\u2022"} {e}
      </div>
    ))}
    <div style={{ fontSize: 32, color: COLORS.muted }}>Run `npm run validate` for details.</div>
  </AbsoluteFill>
);
