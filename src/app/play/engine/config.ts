/**
 * Every number that sets how the game plays. Change the feel here; the
 * engine reads it all. After changing difficulty, run `pnpm balance` to see
 * how far simulated players get.
 */

/** A time on the game's clock, "HH:MM". */
export type ClockTime = `${number}:${number}`;

/** The day shift, then the on-call shift. */
export type Shift = "day" | "onCall";

/** The run goes from `start` through the night to `handover`. */
export const TIMELINE = {
  start: "09:00",
  /** The day shift ends and on call begins. A banner says so. */
  onCall: "18:00",
  /** The one big obstacle. */
  incident: "04:00",
  /** Handover to the next on-call: the run is won. */
  handover: "08:00",
} as const satisfies Record<string, ClockTime>;

/** The night sky fades out between `nightFades` and `dayBreaks`; the sun rises from `sunrise` to handover. */
export const SKY = {
  nightFades: "05:00",
  dayBreaks: "06:00",
  sunrise: "05:30",
} as const satisfies Record<string, ClockTime>;

/** Game minutes per real second. 09:00 to 08:00 takes about 2⅓ minutes. */
export const MINUTES_PER_SECOND = 10;

/** Canvas units. The canvas is always `height` tall; its width follows the screen. */
export const VIEW = {
  height: 260,
  /** Where the ground line is, from the top. */
  ground: 220,
  /** The runner's left edge. */
  playerX: 70,
  minWidth: 480,
  maxWidth: 1100,
} as const;

export const PHYSICS = {
  /** Pulls the runner down, in px/s². */
  gravity: 2300,
  /** Upward speed at take-off, in px/s. */
  jump: 780,
  /** Hit boxes shrink by this much on each side, so near misses count as misses. */
  forgiveness: 4,
  /**
   * Seconds after take-off when ducking still cancels the jump. On a phone a
   * swipe down starts as a tap, which jumps; this turns it into a duck.
   */
  duckCancelsJump: 0.15,
} as const;

export interface ShiftTuning {
  /** Ground speed in px/s: `start` when the shift begins, plus `perMinute` each game minute, up to `max`. */
  speed: { start: number; perMinute: number; max: number };
  /** Seconds from one obstacle to the next, picked at random between the two. */
  gap: [min: number, max: number];
  /**
   * Seconds of clear road after landing a jump before the next obstacle, so
   * there is always time to react. Smaller is harder.
   */
  landingRoom: number;
  /** Seconds from one coffee to the next, picked at random between the two. */
  coffeeEvery: [min: number, max: number];
}

export const SHIFTS: Record<Shift, ShiftTuning> = {
  day: {
    speed: { start: 340, perMinute: 0.4, max: 560 },
    gap: [0.6, 1.3],
    landingRoom: 0.3,
    coffeeEvery: [18, 28],
  },
  onCall: {
    speed: { start: 640, perMinute: 0.3, max: 880 },
    gap: [0.45, 0.95],
    landingRoom: 0.13,
    coffeeEvery: [25, 35],
  },
};

/** A coffee is a spare life: the next crash is forgiven. */
export const COFFEE = {
  /** Seconds into the run before the first one. */
  first: 15,
  /** After a coffee saves you, seconds before you can crash again. */
  savedSeconds: 1.2,
} as const;

/** The set pieces, in game minutes unless the name says seconds. */
export const MOMENTS = {
  /** No new obstacles this long before and after 18:00, while the banner shows. */
  calmBefore: 5,
  calmAfter: 25,
  /** How long the 18:00 banner stays up. */
  bannerMinutes: 40,
  /** No new obstacles this long before and after the incident is due, so it arrives on time and alone. */
  incidentQuietBefore: 12,
  incidentQuietAfter: 8,
  /** No new obstacles this long before 08:00, so the road is clear at handover. */
  clearBeforeHandover: 25,
  /** Real seconds the runner runs on under the sunrise before the win screen. */
  finishSeconds: 2,
} as const;
