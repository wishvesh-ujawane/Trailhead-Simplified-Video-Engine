import type { CSSProperties, ReactNode } from "react";
import { COLORS, FONTS } from "../brand/brand";

const VARIANTS = {
  green: { background: COLORS.green, color: COLORS.mint },
  blue: { background: COLORS.blue, color: COLORS.white },
  navy: { background: COLORS.navy, color: COLORS.blueLight },
} as const;

export const Pill: React.FC<{
  readonly children: ReactNode;
  readonly variant?: keyof typeof VARIANTS;
  readonly style?: CSSProperties;
}> = ({ children, variant = "green", style }) => (
  <div
    style={{
      display: "inline-flex",
      alignSelf: "flex-start",
      padding: "12px 28px",
      borderRadius: 999,
      fontFamily: FONTS.body,
      fontWeight: 700,
      fontSize: 28,
      letterSpacing: 2,
      textTransform: "uppercase",
      ...VARIANTS[variant],
      ...style,
    }}
  >
    {children}
  </div>
);
