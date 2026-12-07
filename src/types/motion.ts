export type SwipeDirection = 'left' | 'right' | 'up' | 'down';

export type MotionDirection = SwipeDirection | 'none';

/** High-level motion state for the HUD. */
export type MotionState = 'idle' | 'moving' | 'holding';

export type DynamicGestureName =
  | 'swipe_left'
  | 'swipe_right'
  | 'swipe_up'
  | 'swipe_down'
  | 'push_forward'
  | 'hold_still';

export type DynamicGestureType = DynamicGestureName | 'none';

export interface PalmCenter {
  x: number;
  y: number;
  z: number;
}

export interface MotionSample extends PalmCenter {
  timestamp: number;
}

/** A single, allocation-light snapshot of the tracked palm motion. */
export interface MotionSnapshot {
  handPresent: boolean;
  palm: PalmCenter;
  velocityX: number;
  velocityY: number;
  speed: number;
  /** Distance travelled from the current motion anchor, normalized (0..1). */
  distance: number;
  /** Depth change from the anchor; negative means moving toward the camera. */
  depthDelta: number;
  direction: MotionDirection;
  durationMs: number;
  /** Net displacement divided by path length (1 = perfectly straight). */
  consistency: number;
  stillDurationMs: number;
  /** 0..1 progress toward the configured swipe distance threshold. */
  swipeProgress: number;
  motionState: MotionState;
  /** Live classifier output (not necessarily emitted yet). */
  classification: DynamicGestureType;
  timestamp: number;
}

export interface DynamicGestureResult {
  name: DynamicGestureName;
  confidence: number;
  direction: MotionDirection;
  timestamp: number;
}

/** Tuning knobs shared by the tracker, recognizer and stabilizer. */
export interface MotionConfig {
  historyMs: number;
  maxHistorySamples: number;
  velocityWindowMs: number;
  minSwipeDistance: number;
  minSwipeSpeed: number;
  minSwipeDurationMs: number;
  maxSwipeDurationMs: number;
  minConsistency: number;
  stableFrames: number;
  cooldownMs: number;
  resetSpeed: number;
  movingSpeed: number;
  stillSpeed: number;
  holdDurationMs: number;
  resetDistance: number;
  settleMs: number;
  /** Multiplies swipe thresholds; >1 makes swipes easier to trigger. */
  sensitivity: number;
  /** Mirror palm X to match the mirrored front-camera preview. */
  mirrorX: boolean;
  /** Optional depth-based push detection (off by default, z is noisy). */
  enablePushGesture: boolean;
  minPushDepth: number;
  /** Reset motion history when frames are missing for longer than this. */
  maxGapMs: number;
}

/** Everything the UI needs after one motion-engine tick. */
export interface MotionUpdate {
  snapshot: MotionSnapshot;
  lastDynamicGesture: DynamicGestureType;
  lastDynamicTimestamp: number;
  cooldownRemainingMs: number;
  isCoolingDown: boolean;
  /** Fires only once per intentional motion (already stabilized). */
  emittedGesture: DynamicGestureResult | null;
}
