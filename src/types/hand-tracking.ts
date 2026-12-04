export interface LandmarkPoint {
  x: number;
  y: number;
  z: number;
}

export type Handedness = 'Left' | 'Right' | 'Unknown';

export interface HandFrame {
  landmarks: LandmarkPoint[];
  handedness: Handedness;
  handednessScore: number;
  timestamp: number;
}

export interface DetectionTelemetry {
  detectionFps: number;
  latencyMs: number;
  lastError: string | null;
  delegate: string | null;
}

export type CameraPermissionState = 'undetermined' | 'granted' | 'denied';
