import { Worklets } from 'react-native-worklets-core';
import { useFrameProcessor } from 'react-native-vision-camera';

import { gestureActionMapper } from '@/features/actions/gestureActionMapper';
import { processHandFrame } from '@/features/hand-tracking/hand-tracking-pipeline';
import { getHandTrackingSupport } from '@/services/hand-tracking-support';
import { useMotionStore } from '@/stores/motion-store';
import { useTouchlessStore } from '@/stores/touchless-store';
import type { HandFrame, Handedness, LandmarkPoint } from '@/types/hand-tracking';

type NativeLandmark = { x: number; y: number; z: number };
type NativeHandedness = { categoryName?: string; score?: number };
type NativeHandResult = {
  hands?: NativeLandmark[][];
  handedness?: NativeHandedness[][];
  delegates?: Record<string, string>;
  error?: string;
};

const support = getHandTrackingSupport();

function toHandedness(value: string | undefined): Handedness {
  if (value === 'Left' || value === 'Right') return value;
  return 'Unknown';
}

function normalizeLandmarks(raw: NativeLandmark[]): LandmarkPoint[] {
  return raw.map((p) => ({ x: p.x, y: p.y, z: p.z }));
}

export function useHandTrackingFrameProcessor() {
  const setHandDetection = useTouchlessStore((s) => s.setHandDetection);
  const setPerformance = useTouchlessStore((s) => s.setPerformance);
  const setError = useTouchlessStore((s) => s.setError);
  const setProcessingStatus = useTouchlessStore((s) => s.setProcessingStatus);
  const ingestMotion = useMotionStore((s) => s.ingest);

  const publishHand = Worklets.createRunOnJS((frame: HandFrame | null) => {
    const config = useMotionStore.getState().config;
    const result = processHandFrame(frame, config);
    setHandDetection(result.hand);
    ingestMotion(result.motion);
    for (const event of result.gestureEvents) {
      gestureActionMapper.handle(event);
    }
  });
  const publishError = Worklets.createRunOnJS((error: string | null) => {
    setError(error);
  });
  const publishPerformance = Worklets.createRunOnJS(
    (fps: number, latencyMs: number, delegate: string | null) => {
      setPerformance(fps, latencyMs, delegate);
    },
  );
  const publishProcessing = Worklets.createRunOnJS((value: boolean) => {
    setProcessingStatus(value ? 'processing' : 'idle');
  });

  return useFrameProcessor(
    (frame) => {
      'worklet';
      if (!support.supported) {
        return;
      }

      // Compute FPS/latency inside the worklet to avoid JS-thread pressure.
      const now = Date.now() as number;
      const g = globalThis as unknown as {
        __touchlessLastTs?: number;
        __touchlessFrames?: number;
        __touchlessFpsStart?: number;
        __touchlessFpsFrames?: number;
        __touchlessLastFps?: number;
      };
      const last = g.__touchlessLastTs ?? 0;
      g.__touchlessFrames = (g.__touchlessFrames ?? 0) + 1;
      g.__touchlessLastTs = now;
      const latencyMs = last > 0 ? now - last : 0;
      const fpsWindowStart = g.__touchlessFpsStart ?? now;
      const fpsFrames = (g.__touchlessFpsFrames ?? 0) + 1;
      g.__touchlessFpsFrames = fpsFrames;
      let fps = 0;
      if (now - fpsWindowStart >= 1000) {
        fps = Math.round((fpsFrames * 1000) / (now - fpsWindowStart));
        g.__touchlessFpsStart = now;
        g.__touchlessFpsFrames = 0;
        g.__touchlessLastFps = fps;
      } else {
        fps = g.__touchlessLastFps ?? 0;
      }

      try {
        publishProcessing(true);
        // detectHandLandmarks is injected globally by expo-vision-camera-v4-mediapipe.
        // @ts-expect-error - native frame processor plugin global
        const result = detectHandLandmarks(frame) as NativeHandResult | undefined;

        if (!result) {
          publishHand(null);
          publishError('No result from hand detector');
          publishPerformance(fps, latencyMs, null);
          return;
        }
        if (result.error) {
          publishHand(null);
          publishError(result.error);
          publishPerformance(fps, latencyMs, result.delegates?.HandLandmarker ?? null);
          return;
        }

        const firstHand = result.hands?.[0];
        if (!firstHand || firstHand.length !== 21) {
          publishHand(null);
          publishError(null);
          publishPerformance(fps, latencyMs, result.delegates?.HandLandmarker ?? null);
          return;
        }

        const handednessEntry = result.handedness?.[0]?.[0];
        const payload: HandFrame = {
          landmarks: normalizeLandmarks(firstHand),
          handedness: toHandedness(handednessEntry?.categoryName),
          handednessScore: handednessEntry?.score ?? 0,
          timestamp: Date.now(),
        };

        publishHand(payload);
        publishError(null);
        publishPerformance(fps, latencyMs, result.delegates?.HandLandmarker ?? null);
      } catch (e) {
        const message = e instanceof Error ? e.message : 'Unknown frame processor error';
        publishHand(null);
        publishError(message);
        publishPerformance(fps, latencyMs, null);
      } finally {
        publishProcessing(false);
      }
    },
    [publishError, publishHand, publishPerformance, publishProcessing, ingestMotion],
  );
}
