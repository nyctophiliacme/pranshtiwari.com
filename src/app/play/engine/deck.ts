import { PHASES } from "./hazards";
import type { ObstacleKind } from "./kinds";

export interface Hazard {
  label: string;
  kind: ObstacleKind;
}

/** The hazards not yet dealt, one shuffled pile per phase. */
export type Deck = Hazard[][];

const shuffle = <T>(items: T[], random: () => number): T[] => {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export const newDeck = (random: () => number): Deck =>
  PHASES.map(({ hazards }) =>
    shuffle(
      Object.entries(hazards).flatMap(([kind, labels]) =>
        labels.map((label) => ({ label, kind: kind as ObstacleKind }))
      ),
      random
    )
  );

/**
 * Deals the next hazard for `phase`: from its own pile, else from what earlier
 * phases left over. Each hazard comes up at most once, unless every pile runs
 * out, which a check rules out.
 */
export const deal = (
  deck: Deck,
  phase: number,
  random: () => number
): Hazard => {
  for (let p = phase; p >= 0; p--) {
    const next = deck[p].pop();
    if (next) return next;
  }
  deck.splice(0, deck.length, ...newDeck(random));
  return deal(deck, phase, random);
};
