import { recognizeDynamicGesture } from '@/services/dynamicGestureRecognizer';
import { MotionGestureStabilizer } from '@/services/motionGestureStabilizer';
import {
  computePalmCenter,
  emptyMotionSnapshot,
  MotionTracker,
} from '@/services/motionTracker';
import type { LandmarkPoint } from '@/types/hand-tracking';
import type {
  DynamicGestureResult,
  MotionConfig,
  MotionUpdate,
} from '@/types/motion';

/**
 * Composes the motion service layer into a single per-frame engine.
 * Runs on the JS thread (inside the existing runOnJS pipeline bridge), so it
 * never allocates inside the VisionCamera frame-processor worklet.
 */
export class MotionEngine {
  private readonly tracker = new MotionTracker();
  private readonly stabilizer = new MotionGestureStabilizer();
  private lastDynamic: DynamicGestureResult | null = null;
  private lastDynamicTimestamp = 0;

  update(
    landmarks: LandmarkPoint[],
    timestamp: number,
    config: MotionConfig,
  ): MotionUpdate {
    const center = computePalmCenter(landmarks, config.mirrorX);
    const snapshot = this.tracker.update(center, timestamp, config);
    const candidate = recognizeDynamicGesture(snapshot, config);
    const stabilized = this.stabilizer.update(
      candidate,
      snapshot,
      timestamp,
      config,
    );

    snapshot.classification = candidate ? candidate.name : 'none';

    if (stabilized.emitted) {
      this.lastDynamic = stabilized.emitted;
      this.lastDynamicTimestamp = timestamp;
      this.tracker.rebase(timestamp);
    }

    return {
      snapshot,
      lastDynamicGesture: this.lastDynamic?.name ?? 'none',
      lastDynamicTimestamp: this.lastDynamicTimestamp,
      cooldownRemainingMs: stabilized.cooldownRemainingMs,
      isCoolingDown: stabilized.isCoolingDown,
      emittedGesture: stabilized.emitted,
    };
  }

  /** Idle update used when tracking is lost; keeps the last gesture for the HUD. */
  reset(timestamp: number): MotionUpdate {
    this.tracker.reset();
    this.stabilizer.reset();
    return {
      snapshot: emptyMotionSnapshot(timestamp),
      lastDynamicGesture: this.lastDynamic?.name ?? 'none',
      lastDynamicTimestamp: this.lastDynamicTimestamp,
      cooldownRemainingMs: 0,
      isCoolingDown: false,
      emittedGesture: null,
    };
  }
}
