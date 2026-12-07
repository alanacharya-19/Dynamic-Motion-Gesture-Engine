import type { MotionConfig } from '@/types/motion';

/**
 * Default motion tuning. Distances are normalized to the camera frame (0..1)
 * and velocities are normalized units per second, so values are resolution
 * independent.
 */
export const DEFAULT_MOTION_CONFIG: MotionConfig = {
  historyMs: 700,
  maxHistorySamples: 90,
  velocityWindowMs: 120,
  minSwipeDistance: 0.16,
  minSwipeSpeed: 0.5,
  minSwipeDurationMs: 70,
  maxSwipeDurationMs: 900,
  minConsistency: 0.55,
  stableFrames: 2,
  cooldownMs: 450,
  resetSpeed: 0.28,
  movingSpeed: 0.4,
  stillSpeed: 0.12,
  holdDurationMs: 700,
  resetDistance: 0.05,
  settleMs: 120,
  sensitivity: 1,
  mirrorX: true,
  enablePushGesture: false,
  minPushDepth: 0.05,
  maxGapMs: 500,
};

/** Throttle for pushing motion telemetry into React state (12.5 Hz). */
export const MOTION_UI_REFRESH_MS = 80;
