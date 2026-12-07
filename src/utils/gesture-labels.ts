import type { GestureType } from '@/types/hand-tracking';
import type { DynamicGestureType, MotionDirection } from '@/types/motion';

export const GESTURE_LABELS: Record<GestureType, string> = {
  open_palm: 'Open Palm',
  fist: 'Fist',
  pinch: 'Pinch',
  point: 'Point',
  victory: 'Victory',
  unknown: 'Unknown',
};

export const DYNAMIC_GESTURE_LABELS: Record<DynamicGestureType, string> = {
  swipe_left: 'Swipe Left',
  swipe_right: 'Swipe Right',
  swipe_up: 'Swipe Up',
  swipe_down: 'Swipe Down',
  push_forward: 'Push Forward',
  hold_still: 'Hold Still',
  none: 'None',
};

export const DIRECTION_LABELS: Record<MotionDirection, string> = {
  left: 'Left',
  right: 'Right',
  up: 'Up',
  down: 'Down',
  none: '—',
};

export function formatGesture(name: GestureType): string {
  return GESTURE_LABELS[name];
}

export function formatDynamicGesture(name: DynamicGestureType): string {
  return DYNAMIC_GESTURE_LABELS[name];
}

export function formatDirection(direction: MotionDirection): string {
  return DIRECTION_LABELS[direction];
}
