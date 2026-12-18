// Single source of truth for the Trailhead Simplified look & feel.
// Scenes must use these tokens - never hard-code brand colours or fonts.

export const BRAND = {
  name: "Trailhead Simplified",
  tagline: "Salesforce Simplified. Career Amplified.",
  // Path inside public/. Also used by `npm run brand` for the YouTube profile picture, banner and watermark.
  logoFile: "brand/logo.svg",
} as const;

export const COLORS = {
  night: "#0B111D",
  white: "#FFFFFF",
  blue: "#0070D2",
  navy: "#00386B",
  green: "#1E6B4B",
  mint: "#A8E6C4",
  // Derived tints (for readable text/accents on the dark background).
  blueLight: "#4DA3FF",
  muted: "#9AA8BD",
  panel: "#111A2B",
  panelBorder: "#1F2C44",
  // Errors and limits only ("wrong way" moments); at most one urgency beat per video.
  danger: "#FF5A66",
} as const;

export const FONTS = {
  heading: "Poppins",
  body: "Inter",
  code: "JetBrains Mono",
} as const;

export const VIDEO_FORMAT = {
  width: 1080,
  height: 1920,
} as const;

// Areas covered by Reels / Shorts UI (profile row, caption text, action buttons).
// Keep important content inside these margins.
export const SAFE_ZONE = {
  top: 240,
  bottom: 400,
  x: 80,
} as const;

export const CONTENT_WIDTH = VIDEO_FORMAT.width - SAFE_ZONE.x * 2;
