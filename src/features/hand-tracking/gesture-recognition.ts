import { clamp, distance } from '@/utils/geometry';
import type { GestureResult, LandmarkPoint } from '@/types/hand-tracking';

const WRIST = 0;
const THUMB_MCP = 2;
const THUMB_TIP = 4;
const INDEX_PIP = 6;
const INDEX_TIP = 8;
const MIDDLE_MCP = 9;
const MIDDLE_PIP = 10;
const MIDDLE_TIP = 12;
const RING_PIP = 14;
const RING_TIP = 16;
const PINKY_MCP = 17;
const PINKY_PIP = 18;
const PINKY_TIP = 20;

/** Finger counts as extended above this normalized strength. */
const MIN_POINT = 0.5;
/** Pinch fires when thumb-to-index distance drops below this * hand scale. */
const PINCH_RATIO = 0.32;
/** Open palm additionally requires the fingers to be spread apart. */
const MIN_PALM_SPREAD = 0.4;

function fingerStrength(
  wrist: LandmarkPoint,
  tip: LandmarkPoint,
  pip: LandmarkPoint,
  handScale: number,
): number {
  const extended = distance(wrist, tip) - distance(wrist, pip);
  return clamp(extended / (handScale * 0.6), 0, 1);
}

function thumbStrength(
  landmarks: LandmarkPoint[],
  handScale: number,
): number {
  const tip = landmarks[THUMB_TIP];
  const mcp = landmarks[THUMB_MCP];
  const pinkyBase = landmarks[PINKY_MCP];
  if (!tip || !mcp || !pinkyBase) return 0;

  const extended = distance(tip, pinkyBase) - distance(mcp, pinkyBase);
  return clamp(extended / (handScale * 0.6), 0, 1);
}

function confidenceFor(
  values: number[],
  expected: boolean[],
): number {
  let sum = 0;
  for (let i = 0; i < values.length; i += 1) {
    sum += expected[i] ? values[i] : 1 - values[i];
  }
  return clamp(sum / values.length, 0, 1);
}

const UNKNOWN: GestureResult = { name: 'unknown', confidence: 0 };

/**
 * Classifies a single frame of 21 MediaPipe hand landmarks into a static gesture.
 * Heuristic and dependency-free so it can run on the JS thread between frames.
 * Thresholds are normalized against hand size, not raw screen pixels.
 */
export function recognizeGesture(
  landmarks: LandmarkPoint[],
): GestureResult {
  if (landmarks.length < 21) return UNKNOWN;

  const wrist = landmarks[WRIST];
  const thumbTip = landmarks[THUMB_TIP];
  const indexTip = landmarks[INDEX_TIP];
  const middleBase = landmarks[MIDDLE_MCP];
  if (!wrist || !thumbTip || !indexTip || !middleBase) return UNKNOWN;

  const handScale = distance(wrist, middleBase);
  if (handScale < 1e-4) return UNKNOWN;

  const thumb = thumbStrength(landmarks, handScale);
  const index = fingerStrength(
    wrist,
    landmarks[INDEX_TIP],
    landmarks[INDEX_PIP],
    handScale,
  );
  const middle = fingerStrength(
    wrist,
    landmarks[MIDDLE_TIP],
    landmarks[MIDDLE_PIP],
    handScale,
  );
  const ring = fingerStrength(
    wrist,
    landmarks[RING_TIP],
    landmarks[RING_PIP],
    handScale,
  );
  const pinky = fingerStrength(
    wrist,
    landmarks[PINKY_TIP],
    landmarks[PINKY_PIP],
    handScale,
  );

  const fingers = [index, middle, ring, pinky];
  const extended = fingers.map((value) => value > MIN_POINT);
  const extendedCount = extended.filter(Boolean).length;
  const thumbExtended = thumb > MIN_POINT;

  // Require a supporting posture so a closed fist (thumb resting near the
  // curled index) is not mistaken for a pinch.
  const pinchRatio = distance(thumbTip, indexTip) / handScale;
  const supportsPinch = extended[1] || extended[2] || extended[3] || index > 0.2;
  if (pinchRatio < PINCH_RATIO && supportsPinch) {
    const tightness = clamp(1 - pinchRatio / PINCH_RATIO, 0, 1);
    return { name: 'pinch', confidence: 0.6 + 0.4 * tightness };
  }

  // Open palm: all four fingers + thumb extended and fingers clearly spread.
  const palmSpread = distance(landmarks[INDEX_TIP], landmarks[PINKY_TIP]) / handScale;
  if (extendedCount === 4 && thumbExtended && palmSpread > MIN_PALM_SPREAD) {
    return {
      name: 'open_palm',
      confidence: confidenceFor([thumb, ...fingers], [true, true, true, true, true]),
    };
  }

  if (extendedCount === 0 && !thumbExtended) {
    return {
      name: 'fist',
      confidence: confidenceFor([thumb, ...fingers], [false, false, false, false, false]),
    };
  }

  if (extended[0] && !extended[1] && !extended[2] && !extended[3]) {
    return {
      name: 'point',
      confidence: confidenceFor(fingers, [true, false, false, false]),
    };
  }

  if (extended[0] && extended[1] && !extended[2] && !extended[3]) {
    return {
      name: 'victory',
      confidence: confidenceFor(fingers, [true, true, false, false]),
    };
  }

  return UNKNOWN;
}
