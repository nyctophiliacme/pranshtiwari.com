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

const JUMP_KEYS = [" ", "arrowup", "w"];
const DUCK_KEYS = ["arrowdown", "s"];
/** A touch that moves down this far, in screen px, is a swipe: it ducks. */
const SWIPE = 16;
/**
 * Seconds after a crash when jump keys and taps don't restart, so a press
 * meant as a jump doesn't skip past the "Burned out" screen.
 */
const RESTART_PAUSE = 0.6;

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
    // It is redrawn at the screen's pixel density, which changes with zoom
    // and when the window moves to another monitor.
    let scale = 1;
    let density = 1;
    const resize = () => {
      const css = wrap.clientWidth;
      density = devicePixelRatio;
      world.width = Math.min(VIEW.maxWidth, Math.max(VIEW.minWidth, css));
      scale = css / world.width;
      canvas.style.height = `${VIEW.height * scale}px`;
      canvas.width = Math.round(css * density);
      canvas.height = Math.round(VIEW.height * scale * density);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    // The site's colours, re-read when the theme or the device's mode changes.
    let palette = readPalette();
    const repaint = () => {
      palette = readPalette();
    };
    const themeWatch = new MutationObserver(repaint);
    themeWatch.observe(document.documentElement, { attributes: true });
    const deviceMode = matchMedia("(prefers-color-scheme: dark)");
    deviceMode.addEventListener("change", repaint);

    const run: RunState = createRun();
    let best = readBest();
    let shown: Status = run.status;
    let endedAt = 0;

    const restart = () => startRun(run, world);
    restartRef.current = restart;
    /** Tap, click or jump key: starts a run if none is on, else jumps. */
    const act = () => {
      if (run.status === "ready") restart();
      else if (run.status === "over") {
        if (run.time - endedAt > RESTART_PAUSE) restart();
      } else jump(run);
    };

    const playing = () =>
      run.status === "running" || run.status === "finishing";
    // While a run is on, the whole page is the controller for touch. So it
    // can't scroll, zoom, pull to refresh or select text, which a swipe or a
    // long press outside the game would otherwise do.
    const LOCKED = {
      "touch-action": "none",
      "overscroll-behavior": "none",
      "user-select": "none",
      "-webkit-user-select": "none",
      "-webkit-touch-callout": "none",
    };
    const lockPage = (locked: boolean) => {
      const { style } = document.documentElement;
      for (const [property, value] of Object.entries(LOCKED)) {
        if (locked) style.setProperty(property, value);
        else style.removeProperty(property);
      }
    };
    // iOS Safari can still start a pull to refresh; stopping the move stops it.
    const holdPage = (event: TouchEvent) => {
      if (playing()) event.preventDefault();
    };

    const show = () => {
      if (run.status === shown) return;
      shown = run.status;
      lockPage(playing());
      if (run.status === "over" || run.status === "won") {
        endedAt = run.time;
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
      if (devicePixelRatio !== density) resize();
      step(run, dt, world);
      show();
      const ratio = scale * density;
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      drawFrame(ctx, { run, width: world.width, best, palette });
      frame = requestAnimationFrame(loop);
    };
    frame = requestAnimationFrame(loop);

    const keyOf = (event: KeyboardEvent) => event.key.toLowerCase();
    const keyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const key = keyOf(event);
      if (JUMP_KEYS.includes(key)) {
        // Space on the game's own buttons presses them. Anywhere else, such
        // as the theme toggle after a click, it jumps.
        const control =
          event.target instanceof HTMLElement &&
          event.target.closest("button, a");
        if (key === " " && control && wrap.contains(control)) return;
        if (control instanceof HTMLElement) control.blur();
        event.preventDefault();
        if (!event.repeat && run.status !== "won") act();
      } else if (DUCK_KEYS.includes(key)) {
        event.preventDefault();
        setDucking(run, true);
      }
    };
    const keyUp = (event: KeyboardEvent) => {
      if (DUCK_KEYS.includes(keyOf(event))) setDucking(run, false);
    };
    // A key let go in another window never reports, so stop ducking on leave.
    const stopDucking = () => setDucking(run, false);

    // Everything acts on press, so a tap jumps as fast as a key. A touch that
    // then swipes down ducks until the finger lifts; a swipe that comes
    // quickly cancels the jump its touch started (see `setDucking`).
    // Mouse and pen play on the game only. Touch does too, except during a
    // run, when a touch anywhere on the page plays, bar links and buttons.
    let touchFrom: number | null = null;
    const pointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      const touch = event.pointerType === "touch";
      const onControl =
        event.target instanceof Element &&
        event.target.closest("a, button") !== null;
      const anywhere = touch && playing() && !onControl;
      if (event.target !== canvas && !anywhere) return;
      if (touch) touchFrom = event.clientY;
      act();
    };
    const pointerMove = (event: PointerEvent) => {
      if (touchFrom !== null && event.clientY - touchFrom > SWIPE) {
        setDucking(run, true);
      }
    };
    const pointerUp = () => {
      touchFrom = null;
      stopDucking();
    };

    window.addEventListener("keydown", keyDown);
    window.addEventListener("keyup", keyUp);
    window.addEventListener("blur", stopDucking);
    document.addEventListener("visibilitychange", stopDucking);
    document.addEventListener("pointerdown", pointerDown);
    document.addEventListener("pointermove", pointerMove);
    document.addEventListener("pointerup", pointerUp);
    document.addEventListener("pointercancel", pointerUp);
    document.addEventListener("touchmove", holdPage, { passive: false });
    return () => {
      lockPage(false);
      cancelAnimationFrame(frame);
      observer.disconnect();
      themeWatch.disconnect();
      deviceMode.removeEventListener("change", repaint);
      window.removeEventListener("keydown", keyDown);
      window.removeEventListener("keyup", keyUp);
      window.removeEventListener("blur", stopDucking);
      document.removeEventListener("visibilitychange", stopDucking);
      document.removeEventListener("pointerdown", pointerDown);
      document.removeEventListener("pointermove", pointerMove);
      document.removeEventListener("pointerup", pointerUp);
      document.removeEventListener("pointercancel", pointerUp);
      document.removeEventListener("touchmove", holdPage);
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
        style={{ height: VIEW.height }}
        role="img"
        aria-label={`A running game from ${TIMELINE.start} to the ${TIMELINE.handover} on-call handover. Space or tap to jump, down arrow or swipe down to duck.`}
      />
      <div
        className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-4 pb-12 text-center"
        aria-live="polite"
      >
        {screen.status !== "running" && screen.status !== "finishing" && (
          // A backdrop, so the words read clearly over the stopped road.
          <div className="flex flex-col items-center gap-3 rounded-lg bg-background/85 px-5 py-4">
            {screen.status === "ready" && (
              <>
                <p className={headline}>
                  {TIMELINE.start}. Coffee&apos;s hot. Let&apos;s ship
                  something.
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
        )}
      </div>
    </div>
  );
}
