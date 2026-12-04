export function clamp(value: number, min: number, max: number): number {
  'worklet';
  return Math.min(max, Math.max(min, value));
}

export function formatFps(value: number): string {
  if (!Number.isFinite(value) || value <= 0) return '0';
  return value.toFixed(0);
}
