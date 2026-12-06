import { Canvas, Circle, Line, Shadow, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { COLORS } from '@/constants/theme';
import { useTouchlessStore } from '@/stores/touchless-store';
import type { GestureType } from '@/types/hand-tracking';
import { MEDIAPIPE_HAND_CONNECTIONS } from '@/utils/hand-connections';

const GESTURE_ACCENTS: Record<GestureType, string> = {
  open_palm: COLORS.success,
  fist: COLORS.danger,
  pinch: COLORS.warning,
  point: COLORS.blue,
  victory: COLORS.violet,
  unknown: COLORS.gray,
};

const FINGERTIPS = new Set([4, 8, 12, 16, 20]);

type Props = {
  width: number;
  height: number;
  mirrored: boolean;
};

export function HandOverlay({ width, height, mirrored }: Props) {
  const handDetected = useTouchlessStore((s) => s.handDetected);
  const landmarks = useTouchlessStore((s) => s.landmarks);
  const gesture = useTouchlessStore((s) => s.currentGesture);

  if (!handDetected || landmarks.length === 0 || width <= 0 || height <= 0) {
    return null;
  }

  // MediaPipe returns normalized coords in the (unmirrored) image space, so
  // mirror x for the front camera and scale to the preview's layout box.
  const points = landmarks.map((p) => ({
    x: (mirrored ? 1 - p.x : p.x) * width,
    y: p.y * height,
    z: p.z,
  }));

  const accent = GESTURE_ACCENTS[gesture.name];

  return (
    <Canvas style={StyleSheet.absoluteFill} pointerEvents="none">
      {MEDIAPIPE_HAND_CONNECTIONS.map(([a, b], index) => {
        const p1 = points[a];
        const p2 = points[b];
        if (!p1 || !p2) return null;
        const glow = index % 2 === 0 ? accent : COLORS.violet;
        return (
          <Line
            key={`${a}-${b}`}
            p1={vec(p1.x, p1.y)}
            p2={vec(p2.x, p2.y)}
            color={glow}
            strokeWidth={2.5}
            opacity={0.9}
          >
            <Shadow dx={0} dy={0} blur={6} color={glow} />
          </Line>
        );
      })}
      {points.map((point, index) => {
        const isTip = FINGERTIPS.has(index);
        const radius = isTip ? 6 : 4;
        const color = isTip ? accent : COLORS.violet;
        return (
          <Circle key={index} cx={point.x} cy={point.y} r={radius} color={color} opacity={0.95}>
            <Shadow dx={0} dy={0} blur={8} color={color} />
          </Circle>
        );
      })}
    </Canvas>
  );
}
