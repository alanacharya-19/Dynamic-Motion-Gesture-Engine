import { MotionEngine } from '@/features/gestures/motion/motion-engine';
import { GestureStabilizer } from '@/features/hand-tracking/gesture-stabilizer';
import { recognizeGesture } from '@/features/hand-tracking/gesture-recognition';
import { LandmarkSmoother } from '@/features/hand-tracking/landmark-smoother';
import type { RecognizedGestureEvent } from '@/types/actions';
import type {
  GestureName,
  Handedness,
  HandFrame,
  TrackedHand,
} from '@/types/hand-tracking';
import type { MotionConfig, MotionUpdate } from '@/types/motion';

const smoother = new LandmarkSmoother();
const stabilizer = new GestureStabilizer();
const motionEngine = new MotionEngine();

let lastHandedness: Handedness | null = null;
let lastStaticGesture: GestureName = 'unknown';

/** Static poses that can resolve to an in-app action (mapper filters unmapped). */
const ACTIONABLE_STATIC: ReadonlySet<GestureName> = new Set<GestureName>([
  'open_palm',
  'fist',
  'pinch',
  'point',
  'victory',
]);

export interface FrameProcessingResult {
  hand: TrackedHand | null;
  motion: MotionUpdate;
  gestureEvents: RecognizedGestureEvent[];
}

function resetTracking(timestamp: number): MotionUpdate {
  smoother.reset();
  stabilizer.reset();
  lastHandedness = null;
  lastStaticGesture = 'unknown';
  return motionEngine.reset(timestamp);
}

/**
 * Turns a raw detector frame into a tracked frame plus motion state:
 * 1. One Euro smoothing removes landmark jitter while keeping fast motion responsive.
 * 2. Static gesture classification runs on smoothed landmarks and is debounced.
 * 3. Motion engine derives velocity/swipe gestures from smoothed palm motion.
 * 4. Recognized gestures are emitted as events; action mapping stays separate.
 */
export function processHandFrame(
  frame: HandFrame | null,
  config: MotionConfig,
): FrameProcessingResult {
  const now = frame?.timestamp ?? Date.now();

  if (!frame || frame.landmarks.length !== 21) {
    const motion = resetTracking(now);
    return { hand: null, motion, gestureEvents: [] };
  }

  if (lastHandedness !== null && lastHandedness !== frame.handedness) {
    resetTracking(frame.timestamp);
  }
  lastHandedness = frame.handedness;

  const landmarks = smoother.smooth(frame.landmarks, frame.timestamp);
  const gesture = stabilizer.update(recognizeGesture(landmarks));
  const hand: TrackedHand = { ...frame, landmarks, gesture };

  const gestureEvents: RecognizedGestureEvent[] = [];

  if (gesture.name !== lastStaticGesture) {
    if (ACTIONABLE_STATIC.has(gesture.name)) {
      gestureEvents.push({
        gesture: gesture.name,
        kind: 'static',
        confidence: gesture.confidence,
        timestamp: frame.timestamp,
      });
    }
    lastStaticGesture = gesture.name;
  }

  const motion = motionEngine.update(landmarks, frame.timestamp, config);
  if (motion.emittedGesture) {
    gestureEvents.push({
      gesture: motion.emittedGesture.name,
      kind: 'dynamic',
      confidence: motion.emittedGesture.confidence,
      timestamp: motion.emittedGesture.timestamp,
      direction: motion.emittedGesture.direction,
    });
  }

  return { hand, motion, gestureEvents };
}
