/**
 * Draws a run onto the canvas, in the site's ink-on-paper colours. Nothing
 * here changes the run; the rules live in `engine/`.
 */
import { formatClock, toMinutes } from "./engine/clock";
import { MOMENTS, TIMELINE, VIEW } from "./engine/config";
import {
  type Box,
  hitbox,
  isDucking,
  madeDayShift,
  playerBox,
  type RunState,
  type Thing,
} from "./engine/engine";
import type { ThingKind } from "./engine/kinds";
import { CELL, DUCK, JUMP, RUN_A, RUN_B, type Sprite } from "./sprites";

/** The site's colours, read from its CSS variables. */
export interface Palette {
  ink: string;
  bg: string;
  faint: string;
  rule: string;
}

export interface Frame {
  run: RunState;
  /** Canvas width in canvas px. */
  width: number;
  /** Furthest the visitor has got, in game minutes, or 0. */
  best: number;
  palette: Palette;
}

const FONT = "ui-monospace, SFMono-Regular, Menlo, monospace";
/** The font obstacle labels use; the engine sizes chat bubbles with it. */
export const LABEL_FONT = `11px ${FONT}`;

const BANNER = {
  title: `${TIMELINE.onCall}. You survived the day shift.`,
  subtitle: "Welcome to the on-call shift.",
};
const ON_CALL = toMinutes(TIMELINE.onCall);
/** Stars fade out over this hour; the sun rises from `sunrise` to handover. */
const DAWN = { from: toMinutes("05:00"), to: toMinutes("06:00") };
const SUNRISE = toMinutes("05:30");
const HANDOVER = toMinutes(TIMELINE.handover);

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

type Painter = (
  ctx: CanvasRenderingContext2D,
  thing: Thing,
  box: Box,
  look: { palette: Palette; time: number }
) => void;

const caption = (
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  fill: string,
  font = LABEL_FONT
) => {
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y);
  ctx.textAlign = "left";
};

/** A dark block with light lines across it, like a stack of paper. */
const stack = (
  ctx: CanvasRenderingContext2D,
  { x, y, w, h }: Box,
  { ink, bg }: Palette
) => {
  ctx.fillStyle = ink;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = bg;
  for (let line = y + 6; line < y + h - 4; line += 6) {
    ctx.fillRect(x + 4, line, w - 8, 2);
  }
};

const cup = (
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  { ink, faint }: Palette,
  time: number
) => {
  ctx.strokeStyle = ink;
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 2, y + 6, 11, 13);
  ctx.beginPath();
  ctx.arc(x + 14, y + 12, 3.5, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.strokeStyle = faint;
  ctx.lineWidth = 1;
  const rise = Math.sin(time * 6) * 1.5;
  for (const steam of [5, 9]) {
    ctx.beginPath();
    ctx.moveTo(x + steam, y + 4);
    ctx.lineTo(x + steam + rise, y - 1);
    ctx.stroke();
  }
};

/** How each kind of thing looks. Sizes and positions come from the engine. */
const PAINTERS: Record<ThingKind, Painter> = {
  block: (ctx, thing, box, { palette }) => {
    stack(ctx, box, palette);
    caption(ctx, thing.label, box.x + box.w / 2, box.y - 12, palette.faint);
  },
  message: (ctx, thing, { x, y, w, h }, { palette }) => {
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 6);
    ctx.moveTo(x + 8, y + h);
    ctx.lineTo(x + 4, y + h + 6);
    ctx.lineTo(x + 14, y + h);
    ctx.fillStyle = palette.bg;
    ctx.fill();
    ctx.stroke();
    ctx.font = LABEL_FONT;
    ctx.fillStyle = palette.ink;
    ctx.textBaseline = "middle";
    ctx.fillText(thing.label, x + 8, y + h / 2 + 1);
  },
  bug: (ctx, thing, { x, y, w }, { palette, time }) => {
    ctx.fillStyle = palette.ink;
    ctx.beginPath();
    ctx.ellipse(x + 11, y + 6, 9, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    const scuttle = Math.floor(time * 18) % 2 ? 2 : 0;
    for (const leg of [4, 10, 16]) {
      ctx.fillRect(x + leg + scuttle, y + 10, 2, 3);
    }
    ctx.fillRect(x - 2, y + 1, 4, 1.5);
    caption(ctx, thing.label, x + w / 2, y - 12, palette.faint);
  },
  combo: (ctx, thing, { x, y, w, h }, { palette }) => {
    const split = thing.split ?? w / 2;
    const gap = 14;
    stack(ctx, { x, y, w: split, h }, palette);
    stack(
      ctx,
      { x: x + split + gap, y: y + 8, w: w - split - gap, h: h - 8 },
      palette
    );
    caption(ctx, thing.label, x + w / 2, y - 12, palette.faint);
  },
  coffee: (ctx, thing, { x, y, w, h }, { palette, time }) => {
    // The hit box reaches up for low jumps; the cup sits on the ground.
    cup(ctx, x, y + h - 20, palette, time);
    caption(ctx, thing.label, x + w / 2, y + h - 32, palette.faint);
  },
  incident: (ctx, thing, { x, y, w, h }, { palette, time }) => {
    ctx.fillStyle = palette.ink;
    ctx.fillRect(x, y, w, h);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x + 4, y + 4, w - 8, h - 8);
    ctx.clip();
    ctx.fillStyle = palette.bg;
    const shift = (time * 30) % 16;
    for (let s = -h; s < w + h; s += 16) {
      ctx.beginPath();
      ctx.moveTo(x + s + shift, y);
      ctx.lineTo(x + s + shift + 8, y);
      ctx.lineTo(x + s + shift + 8 - h, y + h);
      ctx.lineTo(x + s + shift - h, y + h);
      ctx.fill();
    }
    ctx.restore();
    caption(
      ctx,
      thing.label,
      x + w / 2,
      y - 14,
      palette.ink,
      `bold 12px ${FONT}`
    );
  },
};

const sprite = (
  ctx: CanvasRenderingContext2D,
  rows: Sprite,
  { x, y }: Box,
  { ink, bg }: Palette
) => {
  rows.forEach((row, r) => {
    for (let c = 0; c < row.length; c++) {
      if (row[c] === ".") continue;
      ctx.fillStyle = row[c] === "X" ? ink : bg;
      ctx.fillRect(x + c * CELL, y + r * CELL, CELL, CELL);
    }
  });
};

const drawRunner = (ctx: CanvasRenderingContext2D, { run, palette }: Frame) => {
  // Blinks while a coffee's grace lasts.
  if (run.saved > 0 && Math.floor(run.time * 14) % 2) return;
  const stride = Math.floor(run.distance / 36) % 2;
  const moving = run.status === "running" || run.status === "finishing";
  const pose = isDucking(run)
    ? DUCK
    : run.player.y > 0
      ? JUMP
      : moving && stride
        ? RUN_B
        : RUN_A;
  sprite(ctx, pose, playerBox(run), palette);
};

/** Fixed star positions, spread by the golden ratio so they never clump. */
const STARS = Array.from({ length: 36 }, (_, i) => ({
  x: (i * 0.618034) % 1,
  y: 22 + ((i * 0.381966 * 7) % 1) * 110,
  size: i % 5 === 0 ? 2 : 1,
}));

const drawSky = (
  ctx: CanvasRenderingContext2D,
  { run, width, palette }: Frame
) => {
  const { minutes, time, distance } = run;
  const night =
    clamp01((minutes - ON_CALL) / 30) *
    clamp01((DAWN.to - minutes) / (DAWN.to - DAWN.from));
  if (night > 0) {
    ctx.globalAlpha = night;
    ctx.fillStyle = palette.faint;
    STARS.forEach((star, i) => {
      if (Math.sin(time * 2 + i) > 0.92) return; // a twinkle
      const x = (((star.x * width - distance * 0.02) % width) + width) % width;
      ctx.fillRect(x, star.y, star.size, star.size);
    });
    // A crescent: the moon's disc less an offset disc.
    ctx.save();
    ctx.beginPath();
    ctx.arc(40, 74, 11, 0, Math.PI * 2);
    ctx.clip();
    ctx.arc(46, 70, 10, 0, Math.PI * 2, true);
    ctx.fillStyle = palette.ink;
    ctx.fill("evenodd");
    ctx.restore();
    ctx.globalAlpha = 1;
  }
  const risen = clamp01((minutes - SUNRISE) / (HANDOVER - SUNRISE));
  if (risen > 0) {
    const x = width - 70;
    const y = VIEW.ground - 6 - risen * 130;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, width, VIEW.ground);
    ctx.clip();
    ctx.strokeStyle = palette.ink;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12, 0, Math.PI * 2);
    ctx.stroke();
    for (let ray = 0; ray < 8; ray++) {
      const angle = (ray * Math.PI) / 4 + time * 0.3;
      ctx.beginPath();
      ctx.moveTo(x + Math.cos(angle) * 17, y + Math.sin(angle) * 17);
      ctx.lineTo(x + Math.cos(angle) * 22, y + Math.sin(angle) * 22);
      ctx.stroke();
    }
    ctx.restore();
  }
};

const drawRoad = (
  ctx: CanvasRenderingContext2D,
  { run, width, palette }: Frame
) => {
  ctx.fillStyle = palette.rule;
  ctx.fillRect(0, VIEW.ground, width, 1);
  ctx.fillStyle = palette.faint;
  for (let x = -(run.distance % 60); x < width; x += 60) {
    ctx.fillRect(x, VIEW.ground + 8, 6, 1);
  }
};

const drawHud = (
  ctx: CanvasRenderingContext2D,
  { run, width, best, palette }: Frame
) => {
  ctx.textBaseline = "top";
  ctx.textAlign = "right";
  ctx.font = `bold 16px ${FONT}`;
  ctx.fillStyle = palette.ink;
  ctx.fillText(formatClock(run.minutes), width - 16, 16);
  if (best > 0) {
    ctx.font = LABEL_FONT;
    ctx.fillStyle = palette.faint;
    ctx.fillText(`best ${formatClock(best)}`, width - 16, 38);
  }
  ctx.textAlign = "left";
  if (run.spare) {
    cup(ctx, 16, 12, palette, run.time);
    ctx.font = LABEL_FONT;
    ctx.fillStyle = palette.ink;
    ctx.textBaseline = "top";
    ctx.fillText("coffee: one free crash", 40, 18);
  }
  if (run.saved > 0) {
    ctx.globalAlpha = clamp01(run.saved / 0.4);
    caption(
      ctx,
      "saved by coffee",
      VIEW.playerX + 12,
      VIEW.ground - 70,
      palette.ink,
      `bold 12px ${FONT}`
    );
    ctx.globalAlpha = 1;
  }
};

/** The 18:00 banner. It fades in and out while the run carries on. */
const drawBanner = (
  ctx: CanvasRenderingContext2D,
  { run, width, palette }: Frame
) => {
  const since = run.minutes - ON_CALL;
  if (!madeDayShift(run.minutes) || since > MOMENTS.bannerMinutes) return;
  ctx.globalAlpha =
    clamp01(since / 4) * clamp01((MOMENTS.bannerMinutes - since) / 6);
  ctx.font = `bold 15px ${FONT}`;
  const w = Math.max(ctx.measureText(BANNER.title).width, 220) + 32;
  ctx.fillStyle = palette.bg;
  ctx.strokeStyle = palette.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(width / 2 - w / 2, 56, w, 54, 8);
  ctx.fill();
  ctx.stroke();
  caption(ctx, BANNER.title, width / 2, 75, palette.ink, `bold 15px ${FONT}`);
  caption(ctx, BANNER.subtitle, width / 2, 95, palette.faint, `12px ${FONT}`);
  ctx.globalAlpha = 1;
};

/** Draws one frame. The context's transform maps canvas px to the screen. */
export const drawFrame = (ctx: CanvasRenderingContext2D, frame: Frame) => {
  const look = { palette: frame.palette, time: frame.run.time };
  ctx.clearRect(0, 0, frame.width, VIEW.height);
  drawSky(ctx, frame);
  drawRoad(ctx, frame);
  for (const thing of frame.run.things) {
    PAINTERS[thing.kind](ctx, thing, hitbox(thing), look);
  }
  drawRunner(ctx, frame);
  drawHud(ctx, frame);
  drawBanner(ctx, frame);
};
