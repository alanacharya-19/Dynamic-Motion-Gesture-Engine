import type {
  DynamicGestureName,
  DynamicGestureResult,
  MotionConfig,
  MotionSnapshot,
} from '@/types/motion';

export interface MotionStabilizerOutput {
  emitted: DynamicGestureResult | null;
  cooldownRemainingMs: number;
  isCoolingDown: boolean;
}

/**
 * Turns a continuous stream of dynamic-gesture candidates into one-shot
 * gesture events. Guarantees:
 * - a gesture must win `stableFrames` consecutive frames,
 * - a cooldown is enforced after each recognition,
 * - a single physical swipe cannot trigger twice (latch until motion resets).
 */
export class MotionGestureStabilizer {
  private candidateName: DynamicGestureName | null = null;
  private candidateFrames = 0;
  private cooldownUntil = 0;
  private awaitingReset = false;
  private lastEmittedName: DynamicGestureName | null = null;
  private lastEmitted: DynamicGestureResult | null = null;

  update(
    candidate: DynamicGestureResult | null,
    snapshot: MotionSnapshot,
    now: number,
    config: MotionConfig,
  ): MotionStabilizerOutput {
    if (candidate) {
      if (candidate.name === this.candidateName) {
        this.candidateFrames += 1;
      } else {
        this.candidateName = candidate.name;
        this.candidateFrames = 1;
      }
    } else {
      this.candidateName = null;
      this.candidateFrames = 0;
    }

    // Re-arm only once the hand has returned to a neutral state for the type
    // of gesture that just fired.
    if (this.awaitingReset) {
      if (this.lastEmittedName === 'hold_still') {
        if (snapshot.speed > config.movingSpeed) this.awaitingReset = false;
      } else if (
        snapshot.speed < config.resetSpeed &&
        snapshot.distance < config.resetDistance
      ) {
        this.awaitingReset = false;
      }
    }

    const isCoolingDown = now < this.cooldownUntil;
    let emitted: DynamicGestureResult | null = null;

    if (
      candidate &&
      this.candidateFrames >= config.stableFrames &&
      !isCoolingDown &&
      !this.awaitingReset
    ) {
      emitted = candidate;
      this.lastEmitted = candidate;
      this.lastEmittedName = candidate.name;
      this.cooldownUntil = now + config.cooldownMs;
      this.awaitingReset = true;
      this.candidateFrames = 0;
    }

    return {
      emitted,
      cooldownRemainingMs: Math.max(this.cooldownUntil - now, 0),
      isCoolingDown: emitted !== null || isCoolingDown,
    };
  }

  getLastEmitted(): DynamicGestureResult | null {
    return this.lastEmitted;
  }

  /** Clears tracking state but keeps the last emitted gesture for the HUD. */
  reset(): void {
    this.candidateName = null;
    this.candidateFrames = 0;
    this.cooldownUntil = 0;
    this.awaitingReset = false;
    this.lastEmittedName = null;
  }
}
