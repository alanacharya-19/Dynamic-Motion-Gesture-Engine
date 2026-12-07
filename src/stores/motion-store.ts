import { create } from 'zustand';

import {
  DEFAULT_MOTION_CONFIG,
  MOTION_UI_REFRESH_MS,
} from '@/constants/motionConfig';
import { emptyMotionSnapshot } from '@/services/motionTracker';
import type {
  DynamicGestureType,
  MotionConfig,
  MotionSnapshot,
  MotionUpdate,
} from '@/types/motion';

interface MotionStoreState {
  snapshot: MotionSnapshot;
  lastDynamicGesture: DynamicGestureType;
  lastDynamicTimestamp: number;
  cooldownRemainingMs: number;
  isCoolingDown: boolean;
  config: MotionConfig;
  lastPublishAt: number;
  ingest: (update: MotionUpdate) => void;
  reset: () => void;
  updateConfig: (partial: Partial<MotionConfig>) => void;
  resetConfig: () => void;
}

const initialState = {
  snapshot: emptyMotionSnapshot(),
  lastDynamicGesture: 'none' as DynamicGestureType,
  lastDynamicTimestamp: 0,
  cooldownRemainingMs: 0,
  isCoolingDown: false,
  config: { ...DEFAULT_MOTION_CONFIG },
  lastPublishAt: 0,
};

export const useMotionStore = create<MotionStoreState>((set, get) => ({
  ...initialState,
  // Recognition runs every frame, but React state is throttled so the HUD does
  // not re-render at camera frame rate.
  ingest: (update) => {
    const state = get();
    const now = update.snapshot.timestamp || Date.now();
    const wasPresent = state.snapshot.handPresent;
    const isPresent = update.snapshot.handPresent;
    const presenceChanged = wasPresent !== isPresent;

    // No hand and nothing new: nothing to publish.
    if (!isPresent && !presenceChanged && update.emittedGesture === null) {
      return;
    }

    const shouldForce = update.emittedGesture !== null || presenceChanged;
    if (!shouldForce && now - state.lastPublishAt < MOTION_UI_REFRESH_MS) {
      return;
    }

    set({
      snapshot: update.snapshot,
      lastDynamicGesture: update.lastDynamicGesture,
      lastDynamicTimestamp: update.lastDynamicTimestamp,
      cooldownRemainingMs: update.cooldownRemainingMs,
      isCoolingDown: update.isCoolingDown,
      lastPublishAt: now,
    });
  },
  reset: () =>
    set({
      snapshot: emptyMotionSnapshot(Date.now()),
      cooldownRemainingMs: 0,
      isCoolingDown: false,
      lastPublishAt: 0,
    }),
  updateConfig: (partial) =>
    set((state) => ({ config: { ...state.config, ...partial } })),
  resetConfig: () => set({ config: { ...DEFAULT_MOTION_CONFIG } }),
}));
