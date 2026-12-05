import type { GestureName } from '@/types/hand-tracking';

export const GESTURE_LABELS: Record<GestureName, string> = {
  open_palm: 'Open Palm',
  fist: 'Fist',
  pinch: 'Pinch',
  point: 'Point',
  victory: 'Victory',
  unknown: 'Unknown',
};

export function formatGesture(name: GestureName): string {
  return GESTURE_LABELS[name];
}
