import { Point2D } from "./Point2D.js";
import { Circle2D } from "./Circle2D.js";
import { EPSILON } from "./Vector2.js";

/**
 * Circular Arc in 2D
 */
export class Arc2D {
  public readonly id: string;
  public readonly label: string;
  public readonly center: Point2D;
  public readonly radius: number;
  public readonly startAngle: number; // in radians [-PI, PI]
  public readonly endAngle: number;   // in radians
  public readonly anticlockwise: boolean;

  constructor(
    id: string,
    label: string,
    center: Point2D,
    radius: number,
    startAngle: number,
    endAngle: number,
    anticlockwise: boolean = false
  ) {
    this.id = id;
    this.label = label;
    this.center = center;
    this.radius = radius;
    this.startAngle = startAngle;
    this.endAngle = endAngle;
    this.anticlockwise = anticlockwise;
  }

  /**
   * Arc passing through three non-collinear points: P1 (start), P2 (through), P3 (end)
   */
  public static fromThreePoints(p1: Point2D, p2: Point2D, p3: Point2D, id: string = `arc_3pts`, label: string = `Arc`): Arc2D {
    const circle = Circle2D.fromThreePoints(p1, p2, p3);
    const center = circle.center;
    const r = circle.radius;

    const a1 = Math.atan2(p1.y - center.y, p1.x - center.x);
    const a2 = Math.atan2(p2.y - center.y, p2.x - center.x);
    const a3 = Math.atan2(p3.y - center.y, p3.x - center.x);

    // Normalize angles relative to a1 in [0, 2PI)
    const norm = (a: number) => {
      let diff = (a - a1) % (2 * Math.PI);
      if (diff < 0) diff += 2 * Math.PI;
      return diff;
    };

    const diff2 = norm(a2);
    const diff3 = norm(a3);

    // If diff2 < diff3, counter-clockwise goes through p2 before p3
    const anticlockwise = diff2 > diff3;

    return new Arc2D(id, label, center, r, a1, a3, anticlockwise);
  }

  /**
   * Semicircle on diameter AB
   */
  public static semicircle(pA: Point2D, pB: Point2D, id: string = `semicircle`, label: string = `Semi`): Arc2D {
    const center = pA.midpoint(pB);
    const r = pA.distanceTo(pB) / 2;
    const a1 = Math.atan2(pA.y - center.y, pA.x - center.x);
    const a2 = Math.atan2(pB.y - center.y, pB.x - center.x);

    return new Arc2D(id, label, center, r, a1, a2, false);
  }

  /**
   * Swept angle in radians [0, 2PI]
   */
  public get sweptAngle(): number {
    let diff = this.anticlockwise
      ? this.startAngle - this.endAngle
      : this.endAngle - this.startAngle;

    diff = diff % (2 * Math.PI);
    if (diff < 0) diff += 2 * Math.PI;
    if (Math.abs(diff) < EPSILON && Math.abs(this.startAngle - this.endAngle) > EPSILON) {
      diff = 2 * Math.PI;
    }
    return diff;
  }

  public get sweptAngleDegrees(): number {
    return (this.sweptAngle * 180) / Math.PI;
  }

  /**
   * Arc length: s = R * theta
   */
  public get arcLength(): number {
    return this.radius * this.sweptAngle;
  }

  /**
   * Straight chord length: c = 2 * R * sin(theta / 2)
   */
  public get chordLength(): number {
    return 2 * this.radius * Math.sin(this.sweptAngle / 2);
  }

  public get startPoint(): Point2D {
    return new Point2D(
      `start_${this.id}`,
      `S`,
      this.center.x + this.radius * Math.cos(this.startAngle),
      this.center.y + this.radius * Math.sin(this.startAngle)
    );
  }

  public get endPoint(): Point2D {
    return new Point2D(
      `end_${this.id}`,
      `E`,
      this.center.x + this.radius * Math.cos(this.endAngle),
      this.center.y + this.radius * Math.sin(this.endAngle)
    );
  }
}

