// `pnpm balance`: how far do people get? Plays the game's real engine with
// simulated players whose timing is off by a random amount each jump, and
// prints how far each kind of player gets. Run it after changing anything in
// src/app/play/engine/config.ts.
//
//   pnpm balance          100 runs per player
//   pnpm balance 400      more runs, steadier numbers
import "./load-typescript.mjs";

const engine = await import("../src/app/play/engine/engine.ts");
const { formatClock, toMinutes } = await import(
  "../src/app/play/engine/clock.ts"
);
const { TIMELINE, VIEW } = await import("../src/app/play/engine/config.ts");

const RUNS = Number(process.argv[2]) || 100;
const DT = 1 / 60;
/** After landing, people need a moment before they can jump again. */
const REACT = 0.12;
const LOOKAHEAD = 0.9;
/** How far off each player's timing is, as a standard deviation. */
const PLAYERS = [
  ["sharp", 0.06],
  ["practised", 0.08],
  ["typical", 0.1],
  ["first try", 0.12],
];
const MILESTONES = ["12:00", "15:00", TIMELINE.onCall];

const world = {
  width: 800,
  random: Math.random,
  measure: (text) => text.length * 6.6,
};
const gauss = () =>
  Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) *
  Math.cos(2 * Math.PI * Math.random());

/** A copy of the run that can be played forward without new obstacles. */
const preview = (run) => {
  const copy = structuredClone(run);
  copy.untilNext = Number.POSITIVE_INFINITY;
  copy.untilCoffee = Number.POSITIVE_INFINITY;
  copy.incidentSent = true;
  return copy;
};
const forward = (run, seconds) => {
  for (let t = 0; t < seconds && run.status === "running"; t += DT) {
    engine.step(run, DT, world);
  }
};
const passed = (run, label) =>
  !run.things.some((t) => t.label === label && t.x + t.w > VIEW.playerX);

/** What would hit a player who stays standing, if anything. */
const threat = (run) => {
  const copy = preview(run);
  for (let t = 0; t < LOOKAHEAD; t += DT) {
    engine.step(copy, DT, world);
    if (copy.status === "over") {
      const me = engine.playerBox(copy);
      return copy.things.find((thing) => {
        const box = engine.hitbox(thing);
        return box.x < me.x + me.w && box.x + box.w > me.x;
      });
    }
  }
  return null;
};

/** Take-off delays, in seconds from now, that clear `label` and land safely. */
const takeoffs = (run, label) => {
  const good = [];
  const base = preview(run);
  for (let wait = 0; wait < LOOKAHEAD; wait += 2 * DT) {
    const copy = structuredClone(base);
    engine.jump(copy);
    let airborne = false;
    for (let t = 0; t < 1; t += DT) {
      engine.step(copy, DT, world);
      if (copy.player.y > 0) airborne = true;
      else if (airborne) break;
    }
    if (copy.status === "running" && passed(copy, label)) good.push(wait);
    else if (good.length > 0) break;
    forward(base, 2 * DT);
    if (base.status !== "running") break;
  }
  return good;
};

/** One run by a player whose timing is off by `sigma` seconds. */
const play = (sigma) => {
  const run = engine.createRun();
  engine.startRun(run, world);
  let plan = null;
  let ducking = null;
  let landed = 0;
  while (run.status === "running") {
    const wasUp = run.player.y > 0;
    engine.step(run, DT, world);
    if (wasUp && run.player.y === 0) landed = run.time;
    if (ducking && passed(run, ducking)) {
      engine.setDucking(run, false);
      ducking = null;
    }
    if (run.player.y > 0 || ducking || run.time - landed < REACT) continue;
    if (plan === null) {
      const danger = threat(run);
      if (danger?.kind === "message") {
        engine.setDucking(run, true);
        ducking = danger.label;
        continue;
      }
      if (danger) {
        const good = takeoffs(run, danger.label);
        const middle = good.length ? (good[0] + good.at(-1)) / 2 : 0.1; // nothing works: jump and hope
        plan = run.time + middle + gauss() * sigma;
      }
    }
    if (plan !== null && run.time >= plan) {
      engine.jump(run);
      plan = null;
    }
  }
  // A run that reached "finishing" has made it: its clock stops at handover.
  return run.minutes;
};

const percent = (n) => `${Math.round(n * 100)}%`.padStart(5);
console.log(
  `${RUNS} runs per player. Columns: share of runs reaching each time, then the median finish.\n`
);
console.log(
  `${"player".padEnd(18)}${MILESTONES.map((m) => m.padStart(7)).join("")}${"won".padStart(7)}${"median".padStart(9)}`
);
for (const [name, sigma] of PLAYERS) {
  const results = Array.from({ length: RUNS }, () => play(sigma)).sort(
    (a, b) => a - b
  );
  const reached = (minutes) =>
    results.filter((r) => r >= minutes).length / RUNS;
  console.log(
    `${`${name} (±${sigma * 1000}ms)`.padEnd(18)}${MILESTONES.map((m) => percent(reached(toMinutes(m))).padStart(7)).join("")}${percent(reached(toMinutes(TIMELINE.handover))).padStart(7)}${formatClock(results[Math.floor(RUNS / 2)]).padStart(9)}`
  );
}
