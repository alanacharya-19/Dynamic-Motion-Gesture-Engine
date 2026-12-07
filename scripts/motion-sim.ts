import { DEFAULT_MOTION_CONFIG } from '../src/constants/motionConfig';
import { MotionEngine } from '../src/features/gestures/motion/motion-engine';
import type { LandmarkPoint } from '../src/types/hand-tracking';
import type { MotionConfig, MotionUpdate } from '../src/types/motion';

/**
 * Headless sanity check for the motion gesture engine.
 * Simulates smoothed palm-center motion (no camera) and asserts on the
 * stabilized gesture stream. Run with: npx tsx scripts/motion-sim.ts
 */

type Frame = { x: number; y: number; z?: number; t: number };

const F = 33;

function makeLandmarks(cx: number, cy: number, cz = 0): LandmarkPoint[] {
  const pts: LandmarkPoint[] = [];
  for (let i = 0; i < 21; i += 1) pts.push({ x: cx, y: cy, z: cz });
  return pts;
}

function run(label: string, frames: Frame[], config: MotionConfig): string[] {
  const engine = new MotionEngine();
  let last: MotionUpdate | null = null;
  const emitted: string[] = [];
  for (const frame of frames) {
    last = engine.update(makeLandmarks(frame.x, frame.y, frame.z ?? 0), frame.t, config);
    if (last.emittedGesture) {
      emitted.push(`${last.emittedGesture.name}@${last.emittedGesture.confidence.toFixed(2)}`);
    }
  }
  console.log(
    label,
    '=> emitted:',
    emitted.length ? emitted.join(', ') : 'none',
    '| last:',
    last?.lastDynamicGesture,
  );
  return emitted;
}

const config: MotionConfig = { ...DEFAULT_MOTION_CONFIG, mirrorX: false };

let t = 1000;

function still(x: number, y: number, count: number): Frame[] {
  const frames: Frame[] = [];
  for (let i = 0; i < count; i += 1) frames.push({ x, y, t: (t += F) });
  return frames;
}

function move(x0: number, y0: number, x1: number, y1: number, count: number): Frame[] {
  const frames: Frame[] = [];
  for (let i = 1; i <= count; i += 1) {
    frames.push({ x: x0 + ((x1 - x0) * i) / count, y: y0 + ((y1 - y0) * i) / count, t: (t += F) });
  }
  return frames;
}

// Swipe right: settle, sweep right, then rest.
t = 1000;
const right = run('swipe right', [...still(0.3, 0.5, 6), ...move(0.3, 0.5, 0.65, 0.5, 8), ...still(0.65, 0.5, 12)], config);

// Swipe up: settle, sweep up, then rest.
t = 1000;
const up = run('swipe up', [...still(0.5, 0.6, 6), ...move(0.5, 0.6, 0.5, 0.3, 8), ...still(0.5, 0.3, 12)], config);

// Hold still long enough to trigger.
t = 1000;
const held = run('hold still', still(0.4, 0.4, 45), config);

// Small accidental jitter must never fire.
t = 1000;
const jitterFrames: Frame[] = [];
for (let i = 0; i < 30; i += 1) jitterFrames.push({ x: 0.4 + (i % 2 ? 0.02 : -0.02), y: 0.4, t: (t += F) });
const jitter = run('small jitter', jitterFrames, config);

// Slow drift below the velocity threshold must be ignored.
t = 1000;
const slow = run('slow drift', [...still(0.2, 0.5, 5), ...move(0.2, 0.5, 0.65, 0.5, 30)], config);

// Two swipes separated by rest should both fire.
t = 1000;
const twice = run(
  'two swipes w/ rest',
  [
    ...still(0.3, 0.5, 5),
    ...move(0.3, 0.5, 0.65, 0.5, 8),
    ...still(0.65, 0.5, 22),
    ...move(0.65, 0.5, 0.3, 0.5, 8),
    ...still(0.3, 0.5, 22),
  ],
  config,
);

const count = (list: string[], prefix: string) => list.filter((g) => g.startsWith(prefix)).length;

const checks: [string, boolean][] = [
  ['right fires once', count(right, 'swipe_right') === 1],
  ['up fires once', count(up, 'swipe_up') === 1],
  ['hold fires once', count(held, 'hold_still') === 1],
  ['jitter ignored', jitter.length === 0],
  ['slow drift ignored', slow.length === 0],
  ['re-arms after rest', twice.length === 2],
];

let ok = true;
for (const [name, passed] of checks) {
  console.log(`${passed ? 'PASS' : 'FAIL'} · ${name}`);
  if (!passed) ok = false;
}

console.log(ok ? 'ALL PASS' : 'FAILURES');
if (!ok) process.exitCode = 1;
