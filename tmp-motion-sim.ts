import { MotionEngine } from './src/features/gestures/motion/motion-engine';
import { DEFAULT_MOTION_CONFIG } from './src/constants/motionConfig';
import type { LandmarkPoint } from './src/types/hand-tracking';
import type { MotionConfig, MotionUpdate } from './src/types/motion';

function makeLandmarks(cx: number, cy: number, cz = 0): LandmarkPoint[] {
  const pts: LandmarkPoint[] = [];
  for (let i = 0; i < 21; i += 1) pts.push({ x: cx, y: cy, z: cz });
  return pts;
}

function run(label: string, frames: { x: number; y: number; z?: number; t: number }[], config: MotionConfig) {
  const engine = new MotionEngine();
  let last: MotionUpdate | null = null;
  const emitted: string[] = [];
  for (const f of frames) {
    last = engine.update(makeLandmarks(f.x, f.y, f.z ?? 0), f.t, config);
    if (last.emittedGesture) {
      emitted.push(`${last.emittedGesture.name}@${last.emittedGesture.confidence.toFixed(2)}`);
    }
  }
  console.log(
    label,
    '=> emitted:', emitted.length ? emitted.join(', ') : 'none',
    '| last:', last?.lastDynamicGesture,
  );
  return emitted;
}

const config: MotionConfig = { ...DEFAULT_MOTION_CONFIG, mirrorX: false };
const F = 33;

// --- Swipe right ---
const swipeRight: { x: number; y: number; t: number }[] = [];
let t = 1000;
for (let i = 0; i < 6; i += 1) swipeRight.push({ x: 0.3, y: 0.5, t: t += F });
for (let i = 1; i <= 8; i += 1) swipeRight.push({ x: 0.3 + (0.35 * i) / 8, y: 0.5, t: t += F });
for (let i = 0; i < 12; i += 1) swipeRight.push({ x: 0.65, y: 0.5, t: t += F });
const right = run('swipe right', swipeRight, config);

// --- Swipe up ---
const swipeUp: { x: number; y: number; t: number }[] = [];
t = 1000;
for (let i = 0; i < 6; i += 1) swipeUp.push({ x: 0.5, y: 0.6, t: t += F });
for (let i = 1; i <= 8; i += 1) swipeUp.push({ x: 0.5, y: 0.6 - (0.3 * i) / 8, t: t += F });
for (let i = 0; i < 12; i += 1) swipeUp.push({ x: 0.5, y: 0.3, t: t += F });
const up = run('swipe up', swipeUp, config);

// --- Hold still ---
const hold: { x: number; y: number; t: number }[] = [];
t = 1000;
for (let i = 0; i < 45; i += 1) hold.push({ x: 0.4, y: 0.4, t: t += F });
const held = run('hold still', hold, config);

// --- Small accidental jitter (should not fire) ---
const jitter: { x: number; y: number; t: number }[] = [];
t = 1000;
for (let i = 0; i < 30; i += 1) jitter.push({ x: 0.4 + (i % 2 ? 0.02 : -0.02), y: 0.4, t: t += F });
const jit = run('small jitter', jitter, config);

// --- One long continuous motion should fire once ---
const longMove: { x: number; y: number; t: number }[] = [];
t = 1000;
for (let i = 0; i < 5; i += 1) longMove.push({ x: 0.2, y: 0.5, t: t += F });
for (let i = 1; i <= 30; i += 1) longMove.push({ x: 0.2 + (0.001 * i * 15), y: 0.5, t: t += F });
const long = run('long continuous move', longMove, config);

let ok = true;
if (right.filter((g) => g.startsWith('swipe_right')).length !== 1) ok = false;
if (up.filter((g) => g.startsWith('swipe_up')).length !== 1) ok = false;
if (held.filter((g) => g.startsWith('hold_still')).length !== 1) ok = false;
if (jit.length !== 0) ok = false;
if (long.filter((g) => g.startsWith('swipe_right')).length !== 1) ok = false;

console.log(ok ? 'PASS' : 'FAIL');
if (!ok) process.exit(1);
