import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";
import { FONTS } from "./brand";

// Fonts are bundled in public/fonts so rendering never needs the network.
// loadFont() blocks rendering until each font is ready.
const faces = [
  { family: FONTS.heading, file: "Poppins-SemiBold.woff2", weight: "600" },
  { family: FONTS.heading, file: "Poppins-Bold.woff2", weight: "700" },
  { family: FONTS.body, file: "Inter-Regular.woff2", weight: "400" },
  { family: FONTS.body, file: "Inter-SemiBold.woff2", weight: "600" },
  { family: FONTS.body, file: "Inter-Bold.woff2", weight: "700" },
  { family: FONTS.code, file: "JetBrainsMono-Medium.woff2", weight: "500" },
];

export const fontsReady = Promise.all(
  faces.map((f) =>
    loadFont({
      family: f.family,
      url: staticFile(`fonts/${f.file}`),
      weight: f.weight,
      format: "woff2",
    }),
  ),
);
