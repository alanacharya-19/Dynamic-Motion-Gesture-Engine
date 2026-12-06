import { create } from 'zustand';

import type {
  GestureResult,
  HandLandmarks,
  Handedness,
  TrackedHand,
} from '@/types/hand-tracking';

export type CameraStatus = 'initializing' | 'active' | 'paused' | 'unavailable' | 'denied';
export type ProcessingStatus = 'idle' | 'processing' | 'unsupported' | 'error';
export type PlatformSupport = 'supported' | 'unsupported';

const UNKNOWN_GESTURE: GestureResult = { name: 'unknown', confidence: 0 };
const EMPTY_LANDMARKS: HandLandmarks = [];

interface TouchlessState {
  // Camera
  cameraEnabled: boolean;
  cameraStatus: CameraStatus;

  // Processing / platform
  processingStatus: ProcessingStatus;
  platformSupport: PlatformSupport;
  platformReason: string | null;

  // Hand tracking
  handDetected: boolean;
  landmarks: HandLandmarks;
  currentGesture: GestureResult;
  handedness: Handedness;

  // Performance
  fps: number;
  latency: number;
  delegate: string | null;

  // Errors
  error: string | null;

  // Actions
  setCameraEnabled: (enabled: boolean) => void;
  setCameraStatus: (status: CameraStatus) => void;
  setProcessingStatus: (status: ProcessingStatus) => void;
  setPlatformSupport: (support: PlatformSupport, reason: string | null) => void;
  setHandDetection: (hand: TrackedHand | null) => void;
  setPerformance: (fps: number, latency: number, delegate: string | null) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

const initialState = {
  cameraEnabled: true,
  cameraStatus: 'initializing' as CameraStatus,
  processingStatus: 'idle' as ProcessingStatus,
  platformSupport: 'supported' as PlatformSupport,
  platformReason: null as string | null,
  handDetected: false,
  landmarks: EMPTY_LANDMARKS,
  currentGesture: UNKNOWN_GESTURE,
  handedness: 'Unknown' as Handedness,
  fps: 0,
  latency: 0,
  delegate: null as string | null,
  error: null as string | null,
};

export const useTouchlessStore = create<TouchlessState>((set) => ({
  ...initialState,
  setCameraEnabled: (cameraEnabled) => set({ cameraEnabled }),
  setCameraStatus: (cameraStatus) => set({ cameraStatus }),
  setProcessingStatus: (processingStatus) => set({ processingStatus }),
  setPlatformSupport: (platformSupport, platformReason) =>
    set({ platformSupport, platformReason }),
  setHandDetection: (hand) =>
    set(
      hand
        ? {
            handDetected: true,
            landmarks: hand.landmarks,
            currentGesture: hand.gesture,
            handedness: hand.handedness,
          }
        : {
            handDetected: false,
            landmarks: EMPTY_LANDMARKS,
            currentGesture: UNKNOWN_GESTURE,
            handedness: 'Unknown',
          },
    ),
  setPerformance: (fps, latency, delegate) => set({ fps, latency, delegate }),
  setError: (error) => set({ error }),
  reset: () => set(initialState),
}));
