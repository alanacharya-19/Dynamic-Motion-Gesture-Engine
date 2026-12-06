import { GestureStabilizer } from '@/features/hand-tracking/gesture-stabilizer';
import { recognizeGesture } from '@/features/hand-tracking/gesture-recognition';
import { LandmarkSmoother } from '@/features/hand-tracking/landmark-smoother';
import type { Handedness, HandFrame, TrackedHand } from '@/types/hand-tracking';

const smoother = new LandmarkSmoother();
const stabilizer = new GestureStabilizer();

let lastHandedness: Handedness | null = null;

function reset(): void {
  smoother.reset();
  stabilizer.reset();
  lastHandedness = null;
}

/**
 * Turns a raw detector frame into a tracked frame:
 * 1. One Euro smoothing removes landmark jitter while keeping fast motion responsive.
 * 2. Gesture classification runs on smoothed landmarks and is temporally debounced.
 */
export function processHandFrame(frame: HandFrame | null): TrackedHand | null {
  if (!frame || frame.landmarks.length !== 21) {
    reset();
    return null;
  }

  if (lastHandedness !== null && lastHandedness !== frame.handedness) {
    reset();
  }
  lastHandedness = frame.handedness;

  const landmarks = smoother.smooth(frame.landmarks, frame.timestamp);
  const gesture = stabilizer.update(recognizeGesture(landmarks));

  return { ...frame, landmarks, gesture };
}
