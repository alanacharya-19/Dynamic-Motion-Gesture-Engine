import type { GestureName, GestureResult } from '@/types/hand-tracking';

/** A new gesture must win this many consecutive frames before it is emitted. */
export const STABLE_FRAMES = 3;

const UNKNOWN: GestureResult = { name: 'unknown', confidence: 0 };

/**
 * Debounces gesture output so brief classifier flicker never reaches the UI.
 * A new gesture must win `STABLE_FRAMES` consecutive frames before the
 * stabilized gesture changes.
 */
export class GestureStabilizer {
  private candidate: GestureName = 'unknown';
  private candidateFrames = 0;
  private current: GestureResult = UNKNOWN;

  update(result: GestureResult): GestureResult {
    if (result.name === this.candidate) {
      this.candidateFrames += 1;
    } else {
      this.candidate = result.name;
      this.candidateFrames = 1;
    }

    if (this.candidateFrames >= STABLE_FRAMES) {
      this.current = result;
    }

    return this.current;
  }

  reset(): void {
    this.candidate = 'unknown';
    this.candidateFrames = 0;
    this.current = UNKNOWN;
  }
}
