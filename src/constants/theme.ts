export const COLORS = {
  background: '#05050A',
  surface: 'rgba(14, 14, 24, 0.74)',
  surfaceStrong: 'rgba(8, 8, 16, 0.94)',
  border: 'rgba(255, 255, 255, 0.10)',
  text: '#F4F4FB',
  textMuted: '#8B8BA7',
  violet: '#8B5CF6',
  cyan: '#22D3EE',
  danger: '#FB7185',
  success: '#34D399',
  warning: '#FBBF24',
} as const;

export const HAND_CONNECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], [1, 2], [2, 3], [3, 4],
  [0, 5], [5, 6], [6, 7], [7, 8],
  [5, 9], [9, 10], [10, 11], [11, 12],
  [9, 13], [13, 14], [14, 15], [15, 16],
  [13, 17], [17, 18], [18, 19], [19, 20],
  [0, 17],
];

export const LANDMARK_COUNT = 21;
