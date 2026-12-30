/** Surface ids painted by the player shader. 0-6 and 12 match scripts/build-player.mjs. */
export const REGION = { skin: 0, jersey: 1, trim: 2, pants: 3, sock: 4, shoe: 5, glove: 6,
  helmet: 7, stripe: 8, mask: 9, belt: 10, number: 11, eye: 12,
  yoke: 13, pantsTick: 14, sole: 15 } as const;
export const REGION_COUNT = 16;
