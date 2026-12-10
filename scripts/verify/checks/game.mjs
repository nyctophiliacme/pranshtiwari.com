// The game on /play: the page and its links, and the rules of a run, which
// these checks play out on the game's engine directly (no browser).
import { decode, html, read, sources } from "../site.mjs";

const { PHASES } = await import("../../../src/app/play/engine/hazards.ts");
const { COFFEE, MINUTES_PER_SECOND, MOMENTS, PHYSICS, SHIFTS, TIMELINE } =
  await import("../../../src/app/play/engine/config.ts");
const { toMinutes } = await import("../../../src/app/play/engine/clock.ts");
const engine = await import("../../../src/app/play/engine/engine.ts");
const { KINDS } = await import("../../../src/app/play/engine/kinds.ts");

const TITLE = "A Day in the Life of a Developer";
const END = toMinutes(TIMELINE.handover);
const ON_CALL = toMinutes(TIMELINE.onCall);
const INCIDENT = toMinutes(TIMELINE.incident);

/** A seeded random source, so every run of the checks plays the same games. */
const seeded = (seed) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
};
const world = (seed, ghost) => ({
  width: 800,
  random: seeded(seed),
  measure: (text) => text.length * 6.6,
  ghost,
});

/**
 * Plays a whole run with a player who can't crash, and records every
 * obstacle as it appears: what it was, when, and how much road was clear in
 * front of it.
 */
const playThrough = (seed) => {
  const w = world(seed, true);
  const run = engine.createRun();
  engine.startRun(run, w);
  const spawns = [];
  const statuses = [];
  let seen = new Set();
  for (let i = 0; i < 60 * 60 * 5 && run.status !== "won"; i++) {
    engine.step(run, 1 / 60, w);
    for (const thing of run.things) {
      if (seen.has(thing)) continue;
      const before = run.things.filter(
        (other) =>
          other !== thing && other.kind !== "coffee" && other.x < thing.x
      );
      const edge = Math.max(...before.map((t) => t.x + t.w));
      spawns.push({
        kind: thing.kind,
        label: thing.label,
        minutes: run.minutes,
        clear: before.length ? thing.x - edge : Number.POSITIVE_INFINITY,
        room: engine.landingRoom(run.minutes),
      });
    }
    seen = new Set(run.things);
    statuses.push([run.minutes, run.status, run.things.length]);
  }
  return { run, spawns, statuses };
};
const runs = Array.from({ length: 12 }, (_, seed) => playThrough(seed + 1));
const obstacles = (spawns) => spawns.filter(({ kind }) => kind !== "coffee");

const labels = PHASES.flatMap(({ hazards }) => Object.values(hazards).flat());

export default [
  [
    "/play serves the game, titled, out of search, with a way back",
    () => {
      const page = read("/play");
      const problems = [];
      const h1 = page.match(/<h1\b[^>]*>(.*?)<\/h1>/s)?.[1];
      if (decode(h1 ?? "") !== TITLE) problems.push(`h1 is "${h1}"`);
      if (!page.includes(`<title>${TITLE}`)) problems.push("title");
      if (!/<meta name="robots" content="[^"]*noindex/.test(page)) {
        problems.push("not noindex");
      }
      if (!/<canvas\b/.test(page)) problems.push("no canvas");
      if (!/<a\b[^>]*href="\/"[^>]*>← Back<\/a>/.test(page)) {
        problems.push("no ← Back link");
      }
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "the sitemap leaves out /play",
    () => {
      if (read("/sitemap.xml").includes("/play")) return "it lists /play";
    },
  ],
  [
    "the resume ends with a card inviting you to play the game",
    () => {
      const card = html.match(
        /<aside\b[^>]*aria-label="A small game"[^>]*>(.*?)<\/aside>\s*<\/section>/s
      )?.[1];
      if (!card) return 'no "A small game" card at the end of the resume';
      if (!card.includes(TITLE)) return `the card doesn't name "${TITLE}"`;
      const play = card.match(/<a\b[^>]*href="\/play"[^>]*>(.*?)<\/a>/s);
      if (!play) return "the card has no link to /play";
      if (
        !/aria-label="[^"]*A Day in the Life of a Developer[^"]*"/.test(play[0])
      ) {
        return "the Play link doesn't name the game for screen readers";
      }
      if (!/<svg\b[^>]*aria-hidden="true"/.test(card))
        return "no runner beside the text";
    },
  ],
  [
    "the command menu has an action that opens the game",
    () => {
      const menu = sources.find(([file]) =>
        file.endsWith("command-menu-dialog.tsx")
      )?.[1];
      if (!menu) return "no command-menu-dialog.tsx";
      if (!/play a game/i.test(menu)) return 'no "play a game" action';
      if (!/["']\/play["']/.test(menu)) return "the action doesn't go to /play";
    },
  ],
  [
    "the obstacle phases run in order, the first from the start of the day",
    () => {
      const starts = PHASES.map(({ from }) => toMinutes(from));
      if (starts[0] !== 0) return `the first phase starts at ${PHASES[0].from}`;
      const back = starts.findIndex(
        (start, i) => i > 0 && start <= starts[i - 1]
      );
      if (back > 0)
        return `${PHASES[back].from} comes after ${PHASES[back - 1].from}`;
    },
  ],
  [
    "every obstacle label is unique, ignoring case",
    () => {
      const seen = new Set();
      const repeated = labels.filter((label) => {
        const key = label.toLowerCase();
        if (seen.has(key)) return true;
        seen.add(key);
        return false;
      });
      if (repeated.length > 0) return `repeated: ${repeated.join(", ")}`;
    },
  ],
  [
    "each part of the day has more obstacles than it can deal, so none repeats",
    () => {
      // Obstacles are at least a jump plus the landing room apart, so a phase
      // can deal at most its length divided by that, plus one.
      const problems = [];
      PHASES.forEach(({ from, hazards }, i) => {
        const start = toMinutes(from);
        const end = i + 1 < PHASES.length ? toMinutes(PHASES[i + 1].from) : END;
        const shift = start >= ON_CALL ? SHIFTS.onCall : SHIFTS.day;
        const apart = Math.max(
          shift.gap[0],
          engine.AIRTIME + shift.landingRoom
        );
        const most = Math.ceil((end - start) / MINUTES_PER_SECOND / apart) + 1;
        const have = Object.values(hazards).flat().length;
        if (have < most) problems.push(`${from}: ${have} for up to ${most}`);
      });
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "a run never deals the same obstacle twice",
    () => {
      for (const { spawns } of runs) {
        const dealt = obstacles(spawns).map(({ label }) => label);
        // A run that dealt almost nothing would pass every check here.
        if (dealt.length < 100) return `a run dealt only ${dealt.length}`;
        const twice = dealt.filter((label, i) => dealt.indexOf(label) !== i);
        if (twice.length > 0) return `dealt twice: ${twice.join(", ")}`;
      }
    },
  ],
  [
    "every obstacle leaves room to land a jump and jump again",
    () => {
      for (const { spawns } of runs) {
        const tight = obstacles(spawns).find(
          ({ clear, room }) => clear < room - 1
        );
        if (tight) {
          return `"${tight.label}" ${Math.round(tight.clear)}px behind the last, needs ${Math.round(tight.room)}px`;
        }
      }
    },
  ],
  [
    "the road is calm around 18:00, while the banner shows",
    () => {
      const from = ON_CALL - MOMENTS.calmBefore;
      const to = ON_CALL + MOMENTS.calmAfter;
      for (const { spawns } of runs) {
        const early = obstacles(spawns).find(
          ({ minutes }) => minutes > from && minutes < to
        );
        if (early) return `"${early.label}" at minute ${early.minutes}`;
      }
    },
  ],
  [
    "the INCIDENT comes once, at 04:00, with nothing else close to it",
    () => {
      for (const { spawns } of runs) {
        const incidents = spawns.filter(({ kind }) => kind === "incident");
        if (incidents.length !== 1) return `${incidents.length} incidents`;
        const [{ minutes }] = incidents;
        if (minutes < INCIDENT || minutes > INCIDENT + 1) {
          return `the incident came at minute ${Math.round(minutes)}`;
        }
        const crowding = obstacles(spawns).find(
          (s) =>
            s.kind !== "incident" &&
            s.minutes > INCIDENT - MOMENTS.incidentQuietBefore &&
            s.minutes < INCIDENT + MOMENTS.incidentQuietAfter
        );
        if (crowding) return `"${crowding.label}" close to the incident`;
      }
    },
  ],
  [
    "at 08:00 the road is clear, the runner runs on, then the run is won",
    () => {
      for (const { run, statuses } of runs) {
        if (run.status !== "won") return `the run ended ${run.status}`;
        const finishing = statuses.filter(
          ([, status]) => status === "finishing"
        );
        if (finishing.length === 0) return "no finishing stretch";
        if (finishing.some(([, , things]) => things > 0)) {
          return "obstacles on the road after 08:00";
        }
        const seconds = finishing.length / 60;
        if (Math.abs(seconds - MOMENTS.finishSeconds) > 0.1) {
          return `ran on for ${seconds.toFixed(2)}s`;
        }
        if (finishing.some(([minutes]) => minutes !== END)) {
          return "the clock moved past 08:00";
        }
      }
    },
  ],
  [
    "a coffee sits on the ground, halfway into the room behind an obstacle",
    () => {
      if (KINDS.coffee.lift !== 0) return "coffee floats off the ground";
      for (const { spawns } of runs) {
        const coffees = spawns.filter(({ kind }) => kind === "coffee");
        if (coffees.length < 3) return `only ${coffees.length} coffees a run`;
        const off = coffees.find(
          ({ clear, room }) => clear < room * 0.4 || clear > room * 0.6
        );
        if (off) {
          return `a coffee ${Math.round(off.clear)}px into a ${Math.round(off.room)}px gap`;
        }
      }
    },
  ],
  [
    "a message hits a runner standing up, and passes over one ducking",
    () => {
      const meet = (ducking) => {
        const w = world(3, false);
        const run = engine.createRun();
        engine.startRun(run, w);
        engine.setDucking(run, ducking);
        const { x } = engine.playerBox(run);
        const label = "quick q?";
        const size = KINDS.message.size(label, w.measure, w.random);
        run.things = [{ kind: "message", label, x, ...size }];
        engine.step(run, 1 / 60, w);
        return run.status;
      };
      const problems = [];
      if (meet(false) !== "over") problems.push("standing passed under it");
      if (meet(true) !== "running") problems.push("ducking still hit it");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "a duck right after take-off cancels the jump, so a swipe-down ducks",
    () => {
      const duckAfter = (seconds) => {
        const w = world(5, false);
        const run = engine.createRun();
        engine.startRun(run, w);
        engine.jump(run);
        for (let t = 0; t < seconds; t += 1 / 60) engine.step(run, 1 / 60, w);
        engine.setDucking(run, true);
        return run;
      };
      const quick = duckAfter(PHYSICS.duckCancelsJump / 2);
      const problems = [];
      if (!engine.isDucking(quick))
        problems.push("a quick duck left the runner in the air");
      const late = duckAfter(PHYSICS.duckCancelsJump + 0.1);
      if (late.player.y === 0) problems.push("a late duck cut the jump short");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
  [
    "a coffee forgives one crash, and the next crash ends the run",
    () => {
      const w = world(7, false);
      const run = engine.createRun();
      engine.startRun(run, w);
      const at = (kind, label) => {
        const { x, w: width } = engine.playerBox(run);
        const size = KINDS[kind].size(label, w.measure, w.random);
        run.things = [{ kind, label, x: x + width / 2 - size.w / 2, ...size }];
      };
      const problems = [];
      at("coffee", "coffee");
      engine.step(run, 1 / 60, w);
      if (!run.spare) problems.push("running into a coffee didn't pick it up");
      at("block", "standup");
      engine.step(run, 1 / 60, w);
      if (run.status !== "running")
        problems.push("the coffee didn't save the run");
      if (run.spare) problems.push("the coffee wasn't used up");
      for (let i = 0; i < 60 * (COFFEE.savedSeconds + 0.1); i++) {
        run.things = [];
        engine.step(run, 1 / 60, w);
      }
      at("block", "standup");
      engine.step(run, 1 / 60, w);
      if (run.status !== "over") problems.push("a second crash didn't end it");
      if (problems.length > 0) return problems.join("; ");
    },
  ],
];
