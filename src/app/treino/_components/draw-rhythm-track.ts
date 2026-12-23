import type { Subdivision } from "@/types/practice";
import { getCount } from "@/utils/formatting";
import type { TargetHit } from "@/utils/rhythm-game";

const LINE_COUNT = 2;
const SIDE_PADDING = 8;
const MAXIMUM_TARGET_RADIUS = 13;
const BALL_RADIUS = 9;
const MAXIMUM_BOUNCE = 30;
/** Even a small mistake has to be seen. */
const MINIMUM_SHIFT = 7;

const SPARK_COUNT = 10;
const SPARK_MS = 550;
const SPARK_DISTANCE = 38;
const SPARK_FALL = 26;
const POP_MS = 160;

export interface TrackTheme {
  fontFamily: string;
  canvas: string;
  ink: string;
  muted: string;
  line: string;
  outline: string;
  onTime: string;
  offTime: string;
  isStill: boolean;
}

export interface TrackFrame {
  width: number;
  height: number;
  theme: TrackTheme;
  subdivision: Subdivision;
  beatsPerBar: number;
  /** In notes since the first one; negative in the count-in, null if stopped. */
  position: number | null;
  /** Seconds between two notes. */
  noteInterval: number;
  getHit: (slot: number) => TargetHit | undefined;
  /** performance.now */
  now: number;
}

/** The colors come from the same tokens as the rest of the app. */
export function readTrackTheme(element: Element): TrackTheme {
  const styles = getComputedStyle(element);
  const read = (name: string) => styles.getPropertyValue(`--color-${name}`);
  return {
    fontFamily: styles.fontFamily,
    canvas: read("canvas"),
    ink: read("ink"),
    muted: read("muted"),
    line: read("line"),
    outline: read("outline"),
    onTime: read("on-time"),
    offTime: read("off-time"),
    isStill: matchMedia("(prefers-reduced-motion: reduce)").matches,
  };
}

/**
 * Which note a target is showing: from half a bar before the ball to half a bar
 * after it, so that results stay for a while and targets are clean in time.
 */
export function getSlotOfTarget(
  target: number,
  position: number,
  targetCount: number,
): number {
  return (
    target + targetCount * Math.round((position - target) / targetCount)
  );
}

/** How far to the side a note goes, true to its deviation. */
export function getTargetShift(
  { timing, deviationMs }: Pick<TargetHit, "timing" | "deviationMs">,
  noteInterval: number,
  cellWidth: number,
): number {
  if (timing === "on-time") return 0;
  const shift = (Math.abs(deviationMs) / 1000 / noteInterval) * cellWidth;
  return Math.sign(deviationMs) * Math.max(MINIMUM_SHIFT, shift);
}

export function drawRhythmTrack(
  context: CanvasRenderingContext2D,
  frame: TrackFrame,
) {
  const { width, height, theme, subdivision, beatsPerBar, position } = frame;
  const targetCount = subdivision * beatsPerBar;
  const targetsPerLine = targetCount / LINE_COUNT;
  const cellWidth = (width - 2 * SIDE_PADDING) / targetsPerLine;
  const lineHeight = height / LINE_COUNT;
  const radius = Math.min(MAXIMUM_TARGET_RADIUS, cellWidth * 0.32);

  const getX = (place: number) => SIDE_PADDING + (place + 0.5) * cellWidth;
  const getY = (line: number) => (line + 0.62) * lineHeight;

  context.clearRect(0, 0, width, height);
  context.textAlign = "center";
  context.textBaseline = "middle";

  for (let line = 0; line < LINE_COUNT; line++) {
    context.fillStyle = theme.line;
    context.fillRect(SIDE_PADDING, getY(line) - 1, width - 2 * SIDE_PADDING, 2);
  }

  const currentTarget =
    position === null ? null : modulo(Math.floor(position), targetCount);

  for (let target = 0; target < targetCount; target++) {
    const line = Math.floor(target / targetsPerLine);
    const x = getX(target % targetsPerLine);
    const y = getY(line);
    const isBeat = target % subdivision === 0;
    const slot = getSlotOfTarget(target, position ?? 0, targetCount);
    const hit = position === null ? undefined : frame.getHit(slot);

    drawTarget(context, theme, x, y, isBeat ? radius : radius * 0.78);
    if (hit) drawHit(context, frame, hit, { x, y, radius, cellWidth });

    // Said out loud: the number on the beat and the syllables between them.
    const isCurrentBeat =
      isBeat &&
      currentTarget !== null &&
      currentTarget >= target &&
      currentTarget < target + subdivision;
    const isHighlighted = isCurrentBeat || currentTarget === target;
    context.fillStyle = isHighlighted ? theme.ink : theme.muted;
    context.font = `${isHighlighted ? 800 : 600} ${isBeat ? 16 : 14}px ${theme.fontFamily}`;
    context.fillText(getCount(target, subdivision), x, y + radius + 15);
  }

  // Where each note is the center of its cell, the line starts half a note
  // before the first one.
  const place = modulo((position ?? 0) + 0.5, targetCount) - 0.5;
  const line = Math.floor((place + 0.5) / targetsPerLine);
  const bounceShare = theme.isStill
    ? 0
    : Math.abs(Math.sin(Math.PI * (position ?? 0)));
  // Fast notes bounce lower: the ball has less time in the air.
  const bounce =
    bounceShare * Math.min(MAXIMUM_BOUNCE, 14 + frame.noteInterval * 40);
  context.fillStyle = theme.ink;
  context.beginPath();
  context.arc(
    getX(place - line * targetsPerLine),
    getY(line) - radius - BALL_RADIUS - bounce,
    BALL_RADIUS,
    0,
    2 * Math.PI,
  );
  context.fill();

  if (position !== null && position < -0.5) drawCountIn(context, frame);
}

function drawTarget(
  context: CanvasRenderingContext2D,
  theme: TrackTheme,
  x: number,
  y: number,
  radius: number,
) {
  context.fillStyle = theme.canvas;
  context.strokeStyle = theme.outline;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(x, y, radius, 0, 2 * Math.PI);
  context.fill();
  context.stroke();
}

function drawHit(
  context: CanvasRenderingContext2D,
  { theme, noteInterval, now }: TrackFrame,
  hit: TargetHit,
  target: { x: number; y: number; radius: number; cellWidth: number },
) {
  const { y, radius, cellWidth } = target;
  const age = now - hit.litAt;
  const isOnTime = hit.timing === "on-time";
  const x = target.x + getTargetShift(hit, noteInterval, cellWidth);
  const pop = theme.isStill ? 0 : Math.max(0, 1 - age / POP_MS);

  context.fillStyle = isOnTime ? theme.onTime : theme.offTime;
  context.beginPath();
  context.arc(x, y, radius * (1 + pop * 0.45), 0, 2 * Math.PI);
  context.fill();

  if (!isOnTime || theme.isStill || age > SPARK_MS) return;
  // Worked out from the age alone: there is no list of sparks to keep.
  const progress = age / SPARK_MS;
  const distance = radius + SPARK_DISTANCE * (1 - (1 - progress) ** 3);
  context.globalAlpha = 1 - progress;
  for (let spark = 0; spark < SPARK_COUNT; spark++) {
    const angle = (2 * Math.PI * (spark + 0.5)) / SPARK_COUNT;
    const reach = distance * (spark % 2 ? 1 : 0.7);
    context.beginPath();
    context.arc(
      x + Math.cos(angle) * reach,
      y + Math.sin(angle) * reach + SPARK_FALL * progress ** 2,
      2.6 * (1 - progress * 0.6),
      0,
      2 * Math.PI,
    );
    context.fill();
  }
  context.globalAlpha = 1;
}

function drawCountIn(
  context: CanvasRenderingContext2D,
  { width, height, theme, subdivision, beatsPerBar, position }: TrackFrame,
) {
  // The clock starts a moment before the first click.
  const beatsLeft = Math.min(
    beatsPerBar,
    Math.ceil(-(position ?? 0) / subdivision),
  );
  context.fillStyle = theme.ink;
  context.font = `800 64px ${theme.fontFamily}`;
  context.fillText(String(beatsLeft), width / 2, height / 2);
}

const modulo = (value: number, divisor: number) =>
  ((value % divisor) + divisor) % divisor;
