export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

/**
 * A single MediaPipe hand landmark in normalized image space (0..1).
 * Alias kept in sync with the spec's naming.
 */
export type HandLandmark = LandmarkPoint;

/** All 21 landmarks for one hand. */
export type HandLandmarks = HandLandmark[];

export type Handedness = 'Left' | 'Right' | 'Unknown';

export type GestureName =
  | 'open_palm'
  | 'fist'
  | 'pinch'
  | 'point'
  | 'victory'
  | 'unknown';

/** Alias kept in sync with the spec's naming. */
export type GestureType = GestureName;

export interface GestureResult {
  name: GestureType;
  confidence: number;
}

/** High-level tracking state used by the HUD. */
export type TrackingStatus =
  | 'idle'
  | 'searching'
  | 'tracking'
  | 'lost'
  | 'unsupported'
  | 'error';

/** Real-time performance counters surfaced in the HUD. */
export interface PerformanceMetrics {
  fps: number;
  latencyMs: number;
  delegate: string | null;
}

/** A single processed hand frame as consumed by the UI. */
export interface HandTrackingResult {
  landmarks: HandLandmarks;
  gesture: GestureResult;
  handedness: Handedness;
  timestamp: number;
}

/** Raw detector output before smoothing + gesture recognition. */
export interface HandFrame {
  landmarks: HandLandmarks;
  handedness: Handedness;
  handednessScore: number;
  timestamp: number;
}

/** Smoothed + classified frame emitted by the pipeline. */
export interface TrackedHand extends HandFrame {
  gesture: GestureResult;
}

export interface DetectionTelemetry {
  detectionFps: number;
  latencyMs: number;
  lastError: string | null;
  delegate: string | null;
}

export type CameraPermissionState = 'undetermined' | 'granted' | 'denied';
