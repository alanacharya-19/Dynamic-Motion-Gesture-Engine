import { clamp } from '@/utils/geometry';
import type {
  DynamicGestureResult,
  MotionConfig,
  MotionSnapshot,
  SwipeDirection,
} from '@/types/motion';

const DIRECTION_TO_NAME: Record<SwipeDirection, DynamicGestureResult['name']> = {
  left: 'swipe_left',
  right: 'swipe_right',
  up: 'swipe_up',
  down: 'swipe_down',
};

/**
 * Classifies a motion snapshot into a dynamic gesture candidate.
 * Returns `null` while there is not enough intentional motion.
 * This is stateless; temporal debouncing lives in MotionGestureStabilizer.
 */
export function recognizeDynamicGesture(
  snapshot: MotionSnapshot,
  config: MotionConfig,
): DynamicGestureResult | null {
  if (!snapshot.handPresent) return null;

  const sensitivity = Math.max(config.sensitivity, 0.1);
  const minDistance = config.minSwipeDistance / sensitivity;
  const minSpeed = config.minSwipeSpeed / sensitivity;

  // Optional depth push (off by default; MediaPipe z is noisy).
  if (
    config.enablePushGesture &&
    snapshot.depthDelta <= -config.minPushDepth &&
    snapshot.distance < minDistance * 0.8 &&
    snapshot.speed >= config.movingSpeed
  ) {
    const depthRatio = clamp(
      Math.abs(snapshot.depthDelta) / Math.max(config.minPushDepth, 1e-4),
      0,
      1,
    );
    return {
      name: 'push_forward',
      confidence: clamp(0.55 + 0.45 * depthRatio, 0, 1),
      direction: 'none',
      timestamp: snapshot.timestamp,
    };
  }

  // Hold still: hand is stationary for long enough.
  if (
    snapshot.speed < config.stillSpeed &&
    snapshot.stillDurationMs >= config.holdDurationMs
  ) {
    const stability = clamp(
      snapshot.stillDurationMs / Math.max(config.holdDurationMs * 3, 1),
      0,
      1,
    );
    return {
      name: 'hold_still',
      confidence: clamp(0.6 + 0.4 * stability, 0, 1),
      direction: 'none',
      timestamp: snapshot.timestamp,
    };
  }

  if (snapshot.direction === 'none') return null;
  if (snapshot.distance < minDistance) return null;
  if (snapshot.speed < minSpeed) return null;
  if (snapshot.durationMs < config.minSwipeDurationMs) return null;
  if (snapshot.durationMs > config.maxSwipeDurationMs) return null;
  if (snapshot.consistency < config.minConsistency) return null;

  const confidence = clamp(
    0.4 * clamp(snapshot.distance / minDistance, 0, 1) +
      0.3 * clamp(snapshot.speed / Math.max(minSpeed * 2, 1e-4), 0, 1) +
      0.3 * clamp(snapshot.consistency, 0, 1),
    0,
    1,
  );

  return {
    name: DIRECTION_TO_NAME[snapshot.direction],
    confidence,
    direction: snapshot.direction,
    timestamp: snapshot.timestamp,
  };
}
