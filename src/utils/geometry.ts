import type { LandmarkPoint } from '@/types/hand-tracking';

export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

/** 2D distance between two normalized landmarks. */
export function distance(a: LandmarkPoint, b: LandmarkPoint): number {
  'worklet';
  const dx = a.x - b.x;
  const dy = a.y - b.y;
  return Math.hypot(dx, dy);
}

export function formatFps(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return value.toFixed(0);
}
