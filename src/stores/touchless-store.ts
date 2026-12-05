import { create } from 'zustand';

import type {
  DetectionTelemetry,
  TrackedHand,
} from '@/types/hand-tracking';

interface TouchlessState {
  hand: TrackedHand | null;
  telemetry: DetectionTelemetry;
  cameraEnabled: boolean;
  isProcessing: boolean;
  setHand: (hand: TrackedHand | null) => void;
  setTelemetry: (telemetry: Partial<DetectionTelemetry>) => void;
  setCameraEnabled: (enabled: boolean) => void;
  setProcessing: (processing: boolean) => void;
  reset: () => void;
}

const initialTelemetry: DetectionTelemetry = {
  detectionFps: 0,
  latencyMs: 0,
  lastError: null,
  delegate: null,
};

export const useTouchlessStore = create<TouchlessState>((set) => ({
  hand: null,
  telemetry: initialTelemetry,
  cameraEnabled: true,
  isProcessing: false,
  setHand: (hand) => set({ hand }),
  setTelemetry: (telemetry) =>
    set((state) => ({ telemetry: { ...state.telemetry, ...telemetry } })),
  setCameraEnabled: (cameraEnabled) => set({ cameraEnabled }),
  setProcessing: (isProcessing) => set({ isProcessing }),
  reset: () =>
    set({
      hand: null,
      telemetry: initialTelemetry,
      cameraEnabled: true,
      isProcessing: false,
    }),
}));
