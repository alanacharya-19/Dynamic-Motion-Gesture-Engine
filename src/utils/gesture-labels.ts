import type { GestureType } from '@/types/hand-tracking';

export const GESTURE_LABELS: Record<GestureType, string> = {
  open_palm: 'Open Palm',
  fist: 'Fist',
  pinch: 'Pinch',
  point: 'Point',
  victory: 'Victory',
  unknown: 'Unknown',
};

export function formatGesture(name: GestureType): string {
  return GESTURE_LABELS[name];
}
