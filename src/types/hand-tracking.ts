export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export type Handedness = 'Left' | 'Right' | 'Unknown';

export type GestureName =
  | 'open_palm'
  | 'fist'
  | 'pinch'
  | 'point'
  | 'victory'
  | 'unknown';

export interface GestureResult {
  name: GestureName;
  confidence: number;
}

export interface HandFrame {
  landmarks: LandmarkPoint[];
  handedness: Handedness;
  handednessScore: number;
  timestamp: number;
}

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
