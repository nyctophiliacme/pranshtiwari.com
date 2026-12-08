import { type ClockTime, TIMELINE } from "./config";

const DAY = 24 * 60;
const toClockMinutes = (time: ClockTime) => {
  const [hours, minutes] = time.split(":").map(Number);
  return hours * 60 + minutes;
};
const START = toClockMinutes(TIMELINE.start);

/**
 * Game minutes from the start of the run to `time`. The run crosses
 * midnight, so "04:00" is later than "18:00".
 */
export const toMinutes = (time: ClockTime) =>
  (toClockMinutes(time) - START + DAY) % DAY;

/** The clock reading `minutes` into the run, as "HH:MM". */
export const formatClock = (minutes: number) => {
  const total = Math.floor(START + minutes) % DAY;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(Math.floor(total / 60))}:${pad(total % 60)}`;
};
