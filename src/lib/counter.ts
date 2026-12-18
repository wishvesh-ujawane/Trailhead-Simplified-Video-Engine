// Pure maths for the "counter" scene. Shared with Node (tests) - no React/Remotion imports.

// Value shown at `frame`: 0 before the count starts, 1..limit with an ease-in (it speeds
// up), a short hold on the limit itself, and limit + 1 from `overflowAt` on.
export const counterValue = (frame: number, countAt: number, overflowAt: number, limit: number) => {
  if (frame < countAt) return 0;
  if (frame >= overflowAt) return limit + 1;
  const hold = Math.min(6, Math.floor((overflowAt - countAt) / 4));
  const t = Math.min(1, (frame - countAt) / Math.max(1, overflowAt - hold - countAt));
  return 1 + Math.floor((limit - 1) * t ** 2.2);
};
