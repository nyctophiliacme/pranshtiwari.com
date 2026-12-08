"use client";

import { MailIcon, RotateCcwIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { LinkedInIcon } from "@/components/icons/linkedin-icon";
import { drawFrame, LABEL_FONT, type Palette } from "./draw";
import { formatClock } from "./engine/clock";
import { TIMELINE, VIEW } from "./engine/config";
import {
  createRun,
  jump,
  madeDayShift,
  type RunState,
  type Status,
  setDucking,
  startRun,
  step,
  type World,
} from "./engine/engine";

/** localStorage key for the furthest the visitor has got, in game minutes. */
const BEST_KEY = "play.best";

const readBest = () => {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0; // Storage can be off, as in some private windows.
  }
};
const saveBest = (minutes: number) => {
  try {
    localStorage.setItem(BEST_KEY, String(minutes));
  } catch {
    // Without storage the best time just isn't kept.
  }
};

const readPalette = (): Palette => {
  const style = getComputedStyle(document.documentElement);
  const color = (name: string) =>
    `oklch(${style.getPropertyValue(`--${name}`)})`;
  return {
    ink: color("ink"),
    bg: color("bg"),
    faint: color("faint"),
    rule: color("rule"),
  };
};

const JUMP_KEYS = [" ", "ArrowUp", "w"];
const DUCK_KEYS = ["ArrowDown", "s"];
/** A touch that moves down this far, in screen px, is a duck, not a tap. */
const SWIPE = 24;

interface Screen {
  status: Status;
  /** Game minutes when the screen was shown. */
  minutes: number;
}

export interface GameProps {
  /** Who the winner should write to, by first name. */
  owner: string;
  email: string;
  linkedIn?: string;
}

export function Game({ owner, email, linkedIn }: GameProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const restartRef = useRef<() => void>(null);
  const [screen, setScreen] = useState<Screen>({ status: "ready", minutes: 0 });

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !wrap || !ctx) return;

    const world: World = {
      width: 800,
      random: Math.random,
      measure: (text) => {
        ctx.font = LABEL_FONT;
        return ctx.measureText(text).width;
      },
    };
    // The canvas is VIEW.height canvas px tall and as wide as its box allows,
    // within limits, so wide screens see more road and phones aren't tiny.
    let scale = 1;
    const resize = () => {
      const css = wrap.clientWidth;
      world.width = Math.min(VIEW.maxWidth, Math.max(VIEW.minWidth, css));
      scale = css / world.width;
      canvas.style.height = `${VIEW.height * scale}px`;
      canvas.width = Math.round(css * devicePixelRatio);
      canvas.height = Math.round(VIEW.height * scale * devicePixelRatio);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const run: RunState = createRun();
    let best = readBest();
    let shown: Status = run.status;

    const restart = () => startRun(run, world);
    restartRef.current = restart;
    /** Tap, click or jump key: starts a run if none is on, else jumps. */
    const act = () => {
      if (run.status === "ready" || run.status === "over") restart();
      else jump(run);
    };

    const show = () => {
      if (run.status === shown) return;
      shown = run.status;
      if (run.status === "over" || run.status === "won") {
        best = Math.max(best, run.minutes);
        saveBest(best);
      }
      setScreen({ status: run.status, minutes: run.minutes });
    };

    let frame = 0;
    let last = performance.now();
    const loop = (now: number) => {
      // A long pause (a background tab) counts as one short step.
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      step(run, dt, world);
      show();
      const ratio = scale * devicePixelRatio;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawFrame(ctx, { run, width: world.width, best, palette: readPalette() });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const onControl = (target: EventTarget | null) =>
      target instanceof Element && target.closest("button, a") !== null;
    const keyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (JUMP_KEYS.includes(event.key)) {
        // Space on a focused button presses that button instead.
        if (event.key === " " && onControl(event.target)) return;
        event.preventDefault();
        if (!event.repeat && run.status !== "won") act();
      } else if (DUCK_KEYS.includes(event.key)) {
        event.preventDefault();
        setDucking(run, true);
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      if (DUCK_KEYS.includes(event.key)) setDucking(run, false);
    };

    // Mouse and pen act on press. A touch acts when it lifts, unless it
    // swiped down, which ducks for as long as the finger stays down.
    let touchFrom: number | null = null;
    const pointerDown = (event: PointerEvent) => {
      if (event.pointerType !== "touch") return act();
      touchFrom = event.clientY;
    };
    const pointerMove = (event: PointerEvent) => {
      if (touchFrom !== null && event.clientY - touchFrom > SWIPE) {
        setDucking(run, true);
      }
    };
    const pointerUp = (event: PointerEvent) => {
      if (event.pointerType !== "touch" || touchFrom === null) return;
      if (!run.player.ducking) act();
      setDucking(run, false);
      touchFrom = null;
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    canvas.addEventListener("pointerdown", pointerDown);
    canvas.addEventListener("pointermove", pointerMove);
    canvas.addEventListener("pointerup", pointerUp);
    canvas.addEventListener("pointercancel", pointerUp);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      canvas.removeEventListener("pointerdown", pointerDown);
      canvas.removeEventListener("pointermove", pointerMove);
      canvas.removeEventListener("pointerup", pointerUp);
      canvas.removeEventListener("pointercancel", pointerUp);
    };
  }, []);

  const restart = () => restartRef.current?.();
  const at = formatClock(screen.minutes);
  const mail = `mailto:${email}?subject=${encodeURIComponent(
    "I survived a day in the life of a developer"
  )}&body=${encodeURIComponent(
    `I made it to the ${TIMELINE.handover} handover. Screenshot attached. About that coffee...`
  )}`;
  const button =
    "pointer-events-auto inline-flex items-center gap-2 rounded-md border bg-background px-3 py-1.5 text-[13px] text-foreground transition-colors hover:bg-muted";
  const headline = "text-[15px] font-bold text-foreground";
  const note = "text-[13px] text-body";
  const playAgain = (
    <button type="button" className={button} onClick={restart}>
      <RotateCcwIcon className="size-3.5" aria-hidden="true" />
      Play again
    </button>
  );

  return (
    <div ref={wrapRef} className="relative">
      <canvas
        ref={canvasRef}
        className="block w-full touch-none select-none rounded-lg border bg-background"
        role="img"
        aria-label={`A running game from ${TIMELINE.start} to the ${TIMELINE.handover} on-call handover. Space or tap to jump, down arrow or swipe down to duck.`}
      />
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-3 px-4 pb-12 text-center"
        aria-live="polite"
      >
        {screen.status === "ready" && (
          <>
            <p className={headline}>
              {TIMELINE.start}. Coffee&apos;s hot. Let&apos;s ship something.
            </p>
            <button type="button" className={button} onClick={restart}>
              Start the day
            </button>
          </>
        )}
        {screen.status === "over" &&
          (madeDayShift(screen.minutes) ? (
            <>
              <p className={note}>✓ You survived the day shift.</p>
              <p className={headline}>Burned out on call at {at}</p>
              {playAgain}
            </>
          ) : (
            <>
              <p className={headline}>Burned out at {at}</p>
              <p className={note}>
                Make it to {TIMELINE.onCall} to survive the day shift.
              </p>
              {playAgain}
            </>
          ))}
        {screen.status === "won" && (
          <>
            <p className={headline}>
              {TIMELINE.handover}. Handover to the next on-call.
            </p>
            <p className={note}>
              Congrats! You&apos;ve completed the day shift and the on-call
              night.
            </p>
            <p className={note}>
              Screenshot this and send it to {owner}. Coffee&apos;s on him!
            </p>
            <div className="flex flex-wrap justify-center gap-2">
              <a className={button} href={mail}>
                <MailIcon className="size-3.5" aria-hidden="true" />
                Email {owner}
              </a>
              {linkedIn && (
                <a
                  className={button}
                  href={linkedIn}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <LinkedInIcon className="size-3.5" aria-hidden="true" />
                  LinkedIn
                </a>
              )}
              {playAgain}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
