/**
 * The rules of a run, with no DOM and no drawing: a run is plain data, and
 * `step` moves it forward. The page draws it (`src/app/play/draw.ts`), and
 * the checks and `pnpm balance` play it directly.
 */
import { DUCK, RUN_A, sizeOf } from "../sprites";
import { toMinutes } from "./clock";
import {
  COFFEE,
  MINUTES_PER_SECOND,
  MOMENTS,
  PHYSICS,
  SHIFTS,
  type Shift,
  TIMELINE,
  VIEW,
} from "./config";
import { type Deck, deal, newDeck } from "./deck";
import { PHASES } from "./hazards";
import { KINDS, type Size, type ThingKind } from "./kinds";

export type Status = "ready" | "running" | "finishing" | "over" | "won";

export interface Thing extends Size {
  kind: ThingKind;
  label: string;
  /** Left edge, in canvas px. */
  x: number;
}

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** What a run needs from outside: the screen, chance and text sizes. */
export interface World {
  /** Canvas width; new things appear just past it. */
  width: number;
  /** Returns a number in [0, 1), like `Math.random`. */
  random: () => number;
  /** A label's width in canvas px. */
  measure: (text: string) => number;
  /** The runner passes through everything, coffee included. For simulations. */
  ghost?: boolean;
}

export interface RunState {
  status: Status;
  /** Game minutes since 09:00. */
  minutes: number;
  /** Real seconds since the page opened. Drives animation. */
  time: number;
  /** Ground covered, in px. Drives the stride and the road markings. */
  distance: number;
  player: {
    /** Height above the ground. */
    y: number;
    /** Upward speed. */
    vy: number;
    /** `time` of the last take-off. */
    takeoff: number;
    ducking: boolean;
  };
  things: Thing[];
  deck: Deck;
  /** Seconds until the next obstacle is due. */
  untilNext: number;
  /** Seconds until the next coffee is due. */
  untilCoffee: number;
  incidentSent: boolean;
  /** Holding a coffee: the next crash is forgiven. */
  spare: boolean;
  /** Seconds left of the grace after a coffee saves you. */
  saved: number;
  /** Seconds left of running on after 08:00. */
  finishing: number;
}

const ON_CALL = toMinutes(TIMELINE.onCall);
const INCIDENT = toMinutes(TIMELINE.incident);
const HANDOVER = toMinutes(TIMELINE.handover);
const PHASE_STARTS = PHASES.map(({ from }) => toMinutes(from));
/** New things appear this far past the right edge. */
const OFFSCREEN = 10;
/** Seconds a jump keeps the runner off the ground. */
export const AIRTIME = (2 * PHYSICS.jump) / PHYSICS.gravity;

export const shiftAt = (minutes: number): Shift =>
  minutes < ON_CALL ? "day" : "onCall";

export const madeDayShift = (minutes: number) => minutes >= ON_CALL;

/** Ground speed in px/s. */
export const speedAt = (minutes: number) => {
  const shift = shiftAt(minutes);
  const { start, perMinute, max } = SHIFTS[shift].speed;
  const since = shift === "day" ? minutes : minutes - ON_CALL;
  return Math.min(start + since * perMinute, max);
};

/** Clear road, in px, an obstacle leaves behind it: a jump plus time to react. */
export const landingRoom = (minutes: number) =>
  speedAt(minutes) * (AIRTIME + SHIFTS[shiftAt(minutes)].landingRoom);

const phaseAt = (minutes: number) =>
  PHASE_STARTS.findLastIndex((start) => start <= minutes);

const between = (random: () => number, [min, max]: [number, number]) =>
  min + random() * (max - min);

export const createRun = (): RunState => ({
  status: "ready",
  minutes: 0,
  time: 0,
  distance: 0,
  player: { y: 0, vy: 0, takeoff: 0, ducking: false },
  things: [],
  deck: [],
  untilNext: 0.8,
  untilCoffee: COFFEE.first,
  incidentSent: false,
  spare: false,
  saved: 0,
  finishing: 0,
});

/** Starts, or restarts, a run at 09:00. */
export const startRun = (run: RunState, world: World) => {
  Object.assign(run, {
    ...createRun(),
    status: "running",
    time: run.time,
    deck: newDeck(world.random),
  });
};

export const jump = (run: RunState) => {
  const { player } = run;
  const moving = run.status === "running" || run.status === "finishing";
  if (moving && player.y === 0 && !player.ducking) {
    player.vy = PHYSICS.jump;
    player.takeoff = run.time;
  }
};

/** Ducking right after take-off cancels the jump; later, it waits for landing. */
export const setDucking = (run: RunState, ducking: boolean) => {
  const { player } = run;
  const justJumped = run.time - player.takeoff < PHYSICS.duckCancelsJump;
  if (ducking && player.y > 0 && justJumped) {
    player.y = 0;
    player.vy = 0;
  }
  player.ducking = ducking;
};

/** Ducking only counts on the ground. */
export const isDucking = (run: RunState) =>
  run.player.ducking && run.player.y === 0;

export const playerBox = (run: RunState): Box => {
  const { w, h } = sizeOf(isDucking(run) ? DUCK : RUN_A);
  return { x: VIEW.playerX, y: VIEW.ground - h - run.player.y, w, h };
};

export const hitbox = (thing: Thing): Box => ({
  x: thing.x,
  y: VIEW.ground - KINDS[thing.kind].lift - thing.h,
  w: thing.w,
  h: thing.h,
});

const overlaps = (a: Box, b: Box, inset: number) =>
  a.x + inset < b.x + b.w - inset &&
  a.x + a.w - inset > b.x + inset &&
  a.y + inset < b.y + b.h - inset &&
  a.y + a.h - inset > b.y + inset;

/** Right edge of the last obstacle, or -Infinity on an empty road. */
const lastEdge = (run: RunState) =>
  Math.max(
    Number.NEGATIVE_INFINITY,
    ...run.things.filter((t) => t.kind !== "coffee").map((t) => t.x + t.w)
  );

/** True when a new obstacle at the right edge leaves room to land. */
const roomAtEdge = (run: RunState, world: World) =>
  lastEdge(run) <= world.width + OFFSCREEN - landingRoom(run.minutes);

const place = (
  run: RunState,
  world: World,
  kind: ThingKind,
  label: string,
  x = world.width + OFFSCREEN
) => {
  const size = KINDS[kind].size(label, world.measure, world.random);
  run.things.push({ kind, label, x, ...size });
};

const isCalm = (minutes: number) =>
  (minutes > ON_CALL - MOMENTS.calmBefore &&
    minutes < ON_CALL + MOMENTS.calmAfter) ||
  minutes > HANDOVER - MOMENTS.clearBeforeHandover;

const spawnObstacles = (run: RunState, world: World, dt: number) => {
  if (!run.incidentSent && run.minutes >= INCIDENT) {
    if (roomAtEdge(run, world)) {
      run.incidentSent = true;
      place(run, world, "incident", "INCIDENT");
    }
    return;
  }
  run.untilNext -= dt;
  const nearIncident =
    run.minutes > INCIDENT - MOMENTS.incidentQuietBefore &&
    run.minutes < INCIDENT + MOMENTS.incidentQuietAfter;
  const quiet = isCalm(run.minutes) || nearIncident;
  if (run.untilNext > 0 || quiet || !roomAtEdge(run, world)) return;
  const { label, kind } = deal(run.deck, phaseAt(run.minutes), world.random);
  place(run, world, kind, label);
  run.untilNext = between(world.random, SHIFTS[shiftAt(run.minutes)].gap);
};

/**
 * One coffee at a time, on the ground halfway into the gap behind an
 * obstacle that has just appeared, so picking it up never needs a jump.
 */
const spawnCoffee = (run: RunState, world: World, dt: number) => {
  if (run.spare || run.things.some((t) => t.kind === "coffee")) return;
  run.untilCoffee -= dt;
  const edge = lastEdge(run);
  if (run.untilCoffee > 0 || edge < world.width) return;
  const { w } = KINDS.coffee.size("coffee", world.measure, world.random);
  place(
    run,
    world,
    "coffee",
    "coffee",
    edge + landingRoom(run.minutes) / 2 - w / 2
  );
  run.untilCoffee = between(
    world.random,
    SHIFTS[shiftAt(run.minutes)].coffeeEvery
  );
};

const collide = (run: RunState, world: World) => {
  if (world.ghost) return;
  const me = playerBox(run);
  const used = new Set<Thing>();
  for (const thing of run.things) {
    const coffee = thing.kind === "coffee";
    const inset = coffee ? 0 : PHYSICS.forgiveness;
    if (!overlaps(me, hitbox(thing), inset)) continue;
    if (coffee) {
      run.spare = true;
      used.add(thing);
    } else if (run.saved > 0) {
      // Still blinking after a coffee saved you.
    } else if (run.spare) {
      run.spare = false;
      run.saved = COFFEE.savedSeconds;
      used.add(thing);
    } else {
      run.status = "over";
      return;
    }
  }
  run.things = run.things.filter((t) => !used.has(t));
};

/** Moves the run on by `dt` seconds. */
export const step = (run: RunState, dt: number, world: World) => {
  run.time += dt;
  if (run.status !== "running" && run.status !== "finishing") return;

  const { player } = run;
  player.vy -= PHYSICS.gravity * dt;
  player.y = Math.max(0, player.y + player.vy * dt);
  if (player.y === 0) player.vy = Math.max(0, player.vy);

  const speed = speedAt(run.minutes);
  run.distance += speed * dt;
  for (const thing of run.things) thing.x -= speed * dt;
  run.things = run.things.filter((t) => t.x + t.w > -20);

  if (run.status === "finishing") {
    run.finishing -= dt;
    if (run.finishing <= 0) run.status = "won";
    return;
  }

  run.minutes = Math.min(run.minutes + dt * MINUTES_PER_SECOND, HANDOVER);
  run.saved = Math.max(0, run.saved - dt);
  spawnObstacles(run, world, dt);
  spawnCoffee(run, world, dt);
  collide(run, world);
  if (run.status === "running" && run.minutes >= HANDOVER) {
    run.status = "finishing";
    run.finishing = MOMENTS.finishSeconds;
  }
};
