/**
 * The developer, as pixel maps: X is ink, o is background (the headphone cup
 * and the eye), and . is see-through. Rows must be the same length. The
 * engine sizes the runner's hit box from these, so a bigger sprite is also a
 * bigger target.
 */

/** Canvas px per pixel-map cell. */
export const CELL = 2;

export type Sprite = readonly string[];

export const sizeOf = (sprite: Sprite) => ({
  w: sprite[0].length * CELL,
  h: sprite.length * CELL,
});

const HEAD = [
  "...XXXXXX...",
  "..X......X..",
  ".X.XXXXXX.X.",
  ".XXXXXXXXXX.",
  ".XXoooXXXXX.",
  ".XXoXoXXoXXX",
  ".XXoooXXXXX.",
  "..XXXXXXXX..",
  "...XXXXXX...",
  "....XXXX....",
];

const BODY_A = [
  "..XXXXXXX...",
  ".XXXXXXXXX..",
  ".XXXXXXXXXXX",
  ".XXXXXXXX.XX",
  ".XXXXXXXX...",
  ".XXXXXXXX...",
  "..XXXXXX....",
];

const BODY_B = [
  "..XXXXXXX...",
  ".XXXXXXXXX..",
  "XXXXXXXXXX..",
  "XX.XXXXXX...",
  "XX.XXXXXX...",
  "..XXXXXXX...",
  "..XXXXXX....",
];

const STRIDE = ["..XX..XX....", ".XX....XX...", ".XX.....XX..", "XXX.....XXX."];

const PASS = ["...XXXX.....", "...XX.XX....", "..XX..XX....", "..XXX.XXX..."];

const TUCK = ["..XXXXXX....", ".XX...XXX...", ".XXX........", "............"];

/** Running, two frames. */
export const RUN_A: Sprite = [...HEAD, ...BODY_A, ...STRIDE];
export const RUN_B: Sprite = [...HEAD, ...BODY_B, ...PASS];
export const JUMP: Sprite = [...HEAD, ...BODY_A, ...TUCK];

export const DUCK: Sprite = [
  ".........XXXXXX...",
  "........X......X..",
  "........XXXXXXXXX.",
  "...XXXXXXoooXXXXX.",
  "..XXXXXXXoXoXXoXXX",
  ".XXXXXXXXoooXXXXX.",
  ".XXXXXXXXXXXXXX...",
  "..XXXXXXXXXX......",
  "...XXXX.XXXX......",
  "..XXX....XXXX.....",
  ".XXX......XXX.....",
  "XXXX.......XXX....",
];
