// YouTube channel artwork rendered by `npm run brand` (sizes follow YouTube's upload guidelines).
export const BRAND_STILLS = [
  {
    id: "brand-avatar",
    file: "youtube-profile-picture.png",
    width: 800,
    height: 800,
  },
  { id: "brand-banner", file: "youtube-banner.png", width: 2560, height: 1440 },
  {
    id: "brand-watermark",
    file: "youtube-watermark.png",
    width: 150,
    height: 150,
  },
] as const;

export type BrandStillId = (typeof BRAND_STILLS)[number]["id"];

// The centre strip of the banner that every device shows (TVs show the full 2560 x 1440).
export const BANNER_SAFE_AREA = { width: 1546, height: 423 } as const;
