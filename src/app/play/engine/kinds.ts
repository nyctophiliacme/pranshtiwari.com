/**
 * The kinds of thing on the road. Each kind says how big a new one is and
 * how high it floats; `src/app/play/draw.ts` says how it looks. A new kind
 * needs an entry in both (TypeScript points out the missing one), plus
 * labels in `hazards.ts` if it's an obstacle the dealer hands out.
 */

/** Obstacles the dealer hands out, with labels from `hazards.ts`. */
export type ObstacleKind = "block" | "message" | "bug" | "combo";

/** Everything that can be on the road. */
export type ThingKind = ObstacleKind | "coffee" | "incident";

export interface Size {
  w: number;
  h: number;
  /** For a combo, the width of the first of its two blocks. */
  split?: number;
}

export interface KindSpec {
  /** The size of a new one. `measure` gives a label's width in canvas px. */
  size: (
    label: string,
    measure: (text: string) => number,
    random: () => number
  ) => Size;
  /** Gap between the ground and its bottom edge. Above zero, you duck under it. */
  lift: number;
}

/** Space between a combo's two blocks. */
export const COMBO_GAP = 14;

const between = (random: () => number, min: number, max: number) =>
  min + random() * (max - min);

export const KINDS: Record<ThingKind, KindSpec> = {
  // A plain stack of work: jump it.
  block: {
    size: (_, __, random) => ({
      w: between(random, 18, 34),
      h: between(random, 24, 46),
    }),
    lift: 0,
  },
  // A chat bubble at head height: duck under it (or jump it). Low enough to
  // hit a runner standing up, high enough to clear one ducking.
  message: {
    size: (label, measure) => ({ w: measure(label) + 16, h: 20 }),
    lift: 30,
  },
  // A low, scuttling bug: jump it.
  bug: { size: () => ({ w: 22, h: 12 }), lift: 0 },
  // Two blocks close together: one long jump.
  combo: {
    size: (_, __, random) => {
      const split = between(random, 20, 28);
      return { w: split + COMBO_GAP + 22, h: 34, split };
    },
    lift: 0,
  },
  // A spare life. Its box reaches above the cup, so a low jump still grabs it.
  coffee: { size: () => ({ w: 18, h: 50 }), lift: 0 },
  // The big one at 04:00.
  incident: { size: () => ({ w: 76, h: 62 }), lift: 0 },
};
