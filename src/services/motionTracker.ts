import { clamp } from '@/utils/geometry';
import type { LandmarkPoint } from '@/types/hand-tracking';
import type {
  MotionConfig,
  MotionDirection,
  MotionSample,
  MotionSnapshot,
  PalmCenter,
} from '@/types/motion';

/** Wrist + the four finger MCP joints give a stable palm centre. */
const PALM_LANDMARKS = [0, 5, 9, 13, 17] as const;

export function computePalmCenter(
  landmarks: LandmarkPoint[],
  mirrorX: boolean,
): PalmCenter {
  let x = 0;
  let y = 0;
  let z = 0;
  let count = 0;
  for (const index of PALM_LANDMARKS) {
    const point = landmarks[index];
    if (!point) continue;
    x += point.x;
    y += point.y;
    z += point.z;
    count += 1;
  }
  if (count === 0) return { x: 0, y: 0, z: 0 };
  const cx = x / count;
  return {
    x: mirrorX ? 1 - cx : cx,
    y: y / count,
    z: z / count,
  };
}

function directionFromDelta(dx: number, dy: number): MotionDirection {
  if (Math.abs(dx) < 1e-5 && Math.abs(dy) < 1e-5) return 'none';
  if (Math.abs(dx) >= Math.abs(dy)) return dx >= 0 ? 'right' : 'left';
  return dy >= 0 ? 'down' : 'up';
}

export function emptyMotionSnapshot(timestamp = 0): MotionSnapshot {
  return {
    handPresent: false,
    palm: { x: 0, y: 0, z: 0 },
    velocityX: 0,
    velocityY: 0,
    speed: 0,
    distance: 0,
    depthDelta: 0,
    direction: 'none',
    durationMs: 0,
    consistency: 0,
    stillDurationMs: 0,
    swipeProgress: 0,
    motionState: 'idle',
    classification: 'none',
    timestamp,
  };
}

/**
 * Maintains a bounded rolling history of smoothed palm-center samples and
 * derives velocity, displacement, direction and consistency for the recognizer.
 * Stateful: reuse a single instance and reset when tracking drops.
 */
export class MotionTracker {
  private samples: MotionSample[] = [];
  private anchor: MotionSample | null = null;
  private stillSince = 0;
  private restSince = 0;
  private lastTimestamp = 0;

  update(center: PalmCenter, timestamp: number, config: MotionConfig): MotionSnapshot {
    // A long gap (pause/background) invalidates the history entirely.
    if (this.lastTimestamp > 0 && timestamp - this.lastTimestamp > config.maxGapMs) {
      this.reset();
    }
    this.lastTimestamp = timestamp;

    const sample: MotionSample = {
      x: center.x,
      y: center.y,
      z: center.z,
      timestamp,
    };
    this.samples.push(sample);

    const cutoff = timestamp - config.historyMs;
    while (this.samples.length > 0 && this.samples[0].timestamp < cutoff) {
      this.samples.shift();
    }
    while (this.samples.length > config.maxHistorySamples) {
      this.samples.shift();
    }

    // Velocity over a short trailing window (responsive to direction changes).
    let oldest: MotionSample | null = null;
    for (let i = this.samples.length - 1; i >= 0; i -= 1) {
      const s = this.samples[i];
      if (timestamp - s.timestamp <= config.velocityWindowMs) {
        oldest = s;
      } else {
        break;
      }
    }
    const reference = oldest ?? this.samples[0] ?? sample;
    const dtSec = Math.max((timestamp - reference.timestamp) / 1000, 1 / 240);
    const velocityX = (sample.x - reference.x) / dtSec;
    const velocityY = (sample.y - reference.y) / dtSec;
    const speed = Math.hypot(velocityX, velocityY);

    // Stillness timer (drives hold-still detection).
    if (speed < config.stillSpeed) {
      if (this.stillSince === 0) this.stillSince = timestamp;
    } else {
      this.stillSince = 0;
    }
    const stillDurationMs = this.stillSince > 0 ? timestamp - this.stillSince : 0;

    // Motion anchor: rebase to the current position while the hand rests so
    // each intentional swipe starts measuring from rest.
    if (!this.anchor) {
      this.anchor = this.samples[0] ?? sample;
    } else if (this.anchor.timestamp < (this.samples[0]?.timestamp ?? this.anchor.timestamp)) {
      this.anchor = this.samples[0];
    }
    if (speed < config.resetSpeed) {
      if (this.restSince === 0) this.restSince = timestamp;
      if (timestamp - this.restSince >= config.settleMs) {
        this.anchor = sample;
        this.restSince = timestamp;
      }
    } else {
      this.restSince = 0;
    }

    const anchor = this.anchor ?? sample;
    const dx = sample.x - anchor.x;
    const dy = sample.y - anchor.y;
    const dz = sample.z - anchor.z;
    const distance = Math.hypot(dx, dy);
    const durationMs = Math.max(timestamp - anchor.timestamp, 0);

    // Consistency: net displacement vs total path length since the anchor.
    let pathLength = 0;
    let previous: MotionSample | null = null;
    for (const s of this.samples) {
      if (s.timestamp < anchor.timestamp) continue;
      if (previous) {
        pathLength += Math.hypot(s.x - previous.x, s.y - previous.y);
      }
      previous = s;
    }
    const consistency =
      pathLength > 1e-5 ? clamp(distance / pathLength, 0, 1) : distance > 0 ? 1 : 0;

    const effectiveDistance = config.minSwipeDistance / Math.max(config.sensitivity, 0.1);
    const swipeProgress = clamp(distance / Math.max(effectiveDistance, 1e-4), 0, 1);

    const motionState =
      speed >= config.movingSpeed
        ? 'moving'
        : stillDurationMs >= config.holdDurationMs
          ? 'holding'
          : 'idle';

    return {
      handPresent: true,
      palm: { x: sample.x, y: sample.y, z: sample.z },
      velocityX,
      velocityY,
      speed,
      distance,
      depthDelta: dz,
      direction: directionFromDelta(dx, dy),
      durationMs,
      consistency,
      stillDurationMs,
      swipeProgress,
      motionState,
      classification: 'none',
      timestamp,
    };
  }

  /** Re-anchor after a recognized gesture so the swipe does not repeat. */
  rebase(timestamp?: number): void {
    const latest = this.samples[this.samples.length - 1];
    if (latest) {
      this.anchor = latest;
      this.restSince = timestamp ?? latest.timestamp;
    }
  }

  reset(): void {
    this.samples = [];
    this.anchor = null;
    this.stillSince = 0;
    this.restSince = 0;
    this.lastTimestamp = 0;
  }
}
