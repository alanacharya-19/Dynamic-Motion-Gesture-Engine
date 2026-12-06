import { LANDMARK_COUNT } from '@/constants/theme';
import { clamp } from '@/utils/geometry';
import type { LandmarkPoint } from '@/types/hand-tracking';

class LowPassFilter {
  private initialized = false;
  private value = 0;

  filter(input: number, alpha: number): number {
    if (!this.initialized) {
      this.initialized = true;
      this.value = input;
      return input;
    }
    this.value = alpha * input + (1 - alpha) * this.value;
    return this.value;
  }

  get last(): number {
    return this.value;
  }

  get ready(): boolean {
    return this.initialized;
  }

  reset(): void {
    this.initialized = false;
    this.value = 0;
  }
}

/**
 * One Euro filter: low jitter at rest, low latency during fast movement.
 * Reference: Casiez et al. 2012, https://cristal.univ-lille.fr/~casiez/1euro/
 */
class OneEuroFilter {
  private readonly valueFilter = new LowPassFilter();
  private readonly derivativeFilter = new LowPassFilter();

  constructor(
    private readonly minCutoff = 1,
    private readonly beta = 0.05,
    private readonly derivativeCutoff = 1,
  ) {}

  private alpha(cutoff: number, dt: number): number {
    const tau = 1 / (2 * Math.PI * cutoff);
    return 1 / (1 + tau / dt);
  }

  filter(input: number, dt: number): number {
    const safeDt = clamp(dt, 1 / 240, 0.1);
    const derivative = this.valueFilter.ready
      ? (input - this.valueFilter.last) / safeDt
      : 0;
    const filteredDerivative = this.derivativeFilter.filter(
      derivative,
      this.alpha(this.derivativeCutoff, safeDt),
    );
    const cutoff = this.minCutoff + this.beta * Math.abs(filteredDerivative);
    return this.valueFilter.filter(input, this.alpha(cutoff, safeDt));
  }

  reset(): void {
    this.valueFilter.reset();
    this.derivativeFilter.reset();
  }
}

type AxisFilters = {
  x: OneEuroFilter;
  y: OneEuroFilter;
  z: OneEuroFilter;
};

/**
 * Applies independent One Euro filters to every coordinate of every landmark.
 * Stateful: reuse a single instance across frames, and reset when tracking drops.
 */
export class LandmarkSmoother {
  private readonly filters: AxisFilters[] = Array.from(
    { length: LANDMARK_COUNT },
    () => ({
      x: new OneEuroFilter(),
      y: new OneEuroFilter(),
      z: new OneEuroFilter(),
    }),
  );
  private lastTimestamp = 0;

  smooth(landmarks: LandmarkPoint[], timestamp: number): LandmarkPoint[] {
    const dt = this.lastTimestamp > 0 ? (timestamp - this.lastTimestamp) / 1000 : 0;
    this.lastTimestamp = timestamp;

    return landmarks.map((point, index) => {
      const axis = this.filters[index] ?? this.filters[this.filters.length - 1];
      return {
        x: axis.x.filter(point.x, dt),
        y: axis.y.filter(point.y, dt),
        z: axis.z.filter(point.z, dt),
      };
    });
  }

  reset(): void {
    this.lastTimestamp = 0;
    for (const axis of this.filters) {
      axis.x.reset();
      axis.y.reset();
      axis.z.reset();
    }
  }
}
