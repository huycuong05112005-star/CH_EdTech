import { MathExpression } from "./MathExpression.js";

export interface ValueTableRow {
  x: number;
  y: number;
  dy?: number;
}

export interface ExtremaPoint {
  x: number;
  y: number;
  type: "local_min" | "local_max" | "inflection";
}

export class CalculusEngine {
  private static readonly H = 1e-5;

  /**
   * First derivative f'(x) using central difference
   */
  public static derivative(fn: (x: number) => number, x: number): number {
    const h = CalculusEngine.H;
    const y1 = fn(x + h);
    const y0 = fn(x - h);
    if (isNaN(y1) || isNaN(y0)) return NaN;
    return (y1 - y0) / (2 * h);
  }

  /**
   * Second derivative f''(x)
   */
  public static secondDerivative(fn: (x: number) => number, x: number): number {
    const h = CalculusEngine.H;
    const y1 = fn(x + h);
    const y_mid = fn(x);
    const y0 = fn(x - h);
    if (isNaN(y1) || isNaN(y_mid) || isNaN(y0)) return NaN;
    return (y1 - 2 * y_mid + y0) / (h * h);
  }

  /**
   * Numerical Definite Integral from a to b using Composite Simpson's 1/3 Rule
   */
  public static integrate(fn: (x: number) => number, a: number, b: number, steps: number = 200): number {
    if (a === b) return 0;
    if (a > b) return -CalculusEngine.integrate(fn, b, a, steps);

    // Ensure steps is even
    const n = steps % 2 === 0 ? steps : steps + 1;
    const h = (b - a) / n;
    let sum = fn(a) + fn(b);

    for (let i = 1; i < n; i++) {
      const x = a + i * h;
      const val = fn(x);
      if (isNaN(val)) return NaN;
      sum += (i % 2 === 1 ? 4 : 2) * val;
    }

    return (h / 3) * sum;
  }

  /**
   * Generate Table of Values [xMin, xMax] with step delta
   */
  public static generateValueTable(
    fn: (x: number) => number,
    xMin: number,
    xMax: number,
    step: number = 0.5
  ): ValueTableRow[] {
    const rows: ValueTableRow[] = [];
    const validStep = step <= 0 ? 0.5 : step;

    for (let x = xMin; x <= xMax + 1e-9; x += validStep) {
      const roundedX = Math.round(x * 1000) / 1000;
      const y = fn(roundedX);
      const dy = CalculusEngine.derivative(fn, roundedX);
      rows.push({
        x: roundedX,
        y: Math.round(y * 1000) / 1000,
        dy: isNaN(dy) ? undefined : Math.round(dy * 1000) / 1000,
      });
    }

    return rows;
  }

  /**
   * Find Real Roots (x-intercepts where f(x) = 0) in [xMin, xMax]
   */
  public static findRoots(fn: (x: number) => number, xMin: number, xMax: number, samples: number = 100): number[] {
    const roots: number[] = [];
    const step = (xMax - xMin) / samples;
    let prevX = xMin;
    let prevY = fn(prevX);

    for (let i = 1; i <= samples; i++) {
      const currX = xMin + i * step;
      const currY = fn(currX);

      if (!isNaN(prevY) && !isNaN(currY)) {
        // Sign change detected -> root bracketed
        if (prevY * currY <= 0) {
          // Bisection root refinement
          let low = prevX;
          let high = currX;
          for (let iter = 0; iter < 20; iter++) {
            const mid = (low + high) / 2;
            const midY = fn(mid);
            if (Math.abs(midY) < 1e-7) {
              low = mid;
              break;
            }
            if (fn(low) * midY <= 0) {
              high = mid;
            } else {
              low = mid;
            }
          }
          const root = Math.round(low * 10000) / 10000;
          if (!roots.some((r) => Math.abs(r - root) < 1e-4)) {
            roots.push(root);
          }
        }
      }
      prevX = currX;
      prevY = currY;
    }

    return roots;
  }

  /**
   * Find Critical Points (Local Minima and Maxima) where f'(x) = 0
   */
  public static findExtrema(fn: (x: number) => number, xMin: number, xMax: number, samples: number = 100): ExtremaPoint[] {
    const dFn = (x: number) => CalculusEngine.derivative(fn, x);
    const criticalXs = CalculusEngine.findRoots(dFn, xMin, xMax, samples);
    const extrema: ExtremaPoint[] = [];

    for (const x of criticalXs) {
      const y = fn(x);
      const d2 = CalculusEngine.secondDerivative(fn, x);
      let type: "local_min" | "local_max" | "inflection" = "local_min";
      if (d2 < -1e-4) {
        type = "local_max";
      } else if (d2 > 1e-4) {
        type = "local_min";
      } else {
        type = "inflection";
      }

      extrema.push({
        x: Math.round(x * 1000) / 1000,
        y: Math.round(y * 1000) / 1000,
        type,
      });
    }

    return extrema;
  }
}

