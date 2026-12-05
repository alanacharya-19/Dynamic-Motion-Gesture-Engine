import { Canvas, Circle, Line, Shadow, vec } from '@shopify/react-native-skia';
import { StyleSheet } from 'react-native';

import { COLORS } from '@/constants/theme';
import { useTouchlessStore } from '@/stores/touchless-store';
import type { GestureName } from '@/types/hand-tracking';
import { MEDIAPIPE_HAND_CONNECTIONS } from '@/utils/hand-connections';

const GESTURE_ACCENTS: Record<GestureName, string> = {
  open_palm: COLORS.success,
  fist: COLORS.danger,
  pinch: COLORS.warning,
  point: COLORS.cyan,
  victory: COLORS.violet,
  unknown: COLORS.cyan,
};

type Props = {
  width: number;
  height: number;
  mirrored: boolean;
};

export function HandOverlay({ width, height, mirrored }: Props) {
  const hand = useTouchlessStore((s) => s.hand);

  if (!hand || width <= 0 || height <= 0) {
    return null;
  }

  const points = hand.landmarks.map((p) => {
    const x = (mirrored ? 1 - p.x : p.x) * width;
    const y = p.y * height;
    return { x, y, z: p.z };
  });

  const accent = GESTURE_ACCENTS[hand.gesture.name];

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
        const isTip = [4, 8, 12, 16, 20].includes(index);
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
