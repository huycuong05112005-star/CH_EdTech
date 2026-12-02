import { Point2D } from "./Point2D.js";
import { Vector2, EPSILON } from "./Vector2.js";

/**
 * General 2D Line: a*x + b*y + c = 0
 * or parametric: origin + t * direction
 */
export class Line2D {
  public readonly id: string;
  public readonly label: string;
  public readonly a: number;
  public readonly b: number;
  public readonly c: number;

  constructor(id: string, label: string, a: number, b: number, c: number) {
    this.id = id;
    this.label = label;
    // Normalize coefficients so a^2 + b^2 = 1
    const norm = Math.hypot(a, b);
    if (norm < EPSILON) {
      throw new Error("Invalid line coefficients: a and b cannot both be 0");
    }
    this.a = a / norm;
    this.b = b / norm;
    this.c = c / norm;
  }

  public static fromTwoPoints(p1: Point2D, p2: Point2D, id: string = `line_${p1.id}_${p2.id}`, label: string = `${p1.label}${p2.label}`): Line2D {
    if (p1.equals(p2)) {
      throw new Error("Cannot define a unique line through two identical points");
    }
    const a = p2.y - p1.y;
    const b = p1.x - p2.x;
    const c = p2.x * p1.y - p1.x * p2.y;
    return new Line2D(id, label, a, b, c);
  }

  public static parallelThroughPoint(line: Line2D, p: Point2D, id: string = `par_${line.id}`, label: string = `d // ${line.label}`): Line2D {
    const c = -(line.a * p.x + line.b * p.y);
    return new Line2D(id, label, line.a, line.b, c);
  }

  public static perpendicularThroughPoint(line: Line2D, p: Point2D, id: string = `perp_${line.id}`, label: string = `d ⊥ ${line.label}`): Line2D {
    // Normal (a, b) -> Perpendicular normal (-b, a)
    const newA = -line.b;
    const newB = line.a;
    const newC = -(newA * p.x + newB * p.y);
    return new Line2D(id, label, newA, newB, newC);
  }

  public static perpendicularBisector(p1: Point2D, p2: Point2D, id: string = `bisect_${p1.id}_${p2.id}`, label: string = `d_AB`): Line2D {
    const mid = p1.midpoint(p2);
    const lineAB = Line2D.fromTwoPoints(p1, p2);
    return Line2D.perpendicularThroughPoint(lineAB, mid, id, label);
  }

  public static angleBisector(pA: Point2D, pB: Point2D, pC: Point2D, id: string = `bisect_angle`, label: string = `d_angle`): Line2D {
    // Bisector of angle ABC: vertex is B
    const vBA = pB.vectorTo(pA).normalize();
    const vBC = pB.vectorTo(pC).normalize();
    const bisectDir = vBA.add(vBC);

    if (bisectDir.magnitude() < EPSILON) {
      // Points A, B, C are collinear and B is in between -> perpendicular to line AC
      const lineAC = Line2D.fromTwoPoints(pA, pC);
      return Line2D.perpendicularThroughPoint(lineAC, pB, id, label);
    }

    const dir = bisectDir.normalize();
    const normal = dir.perpendicular();
    const c = -(normal.x * pB.x + normal.y * pB.y);
    return new Line2D(id, label, normal.x, normal.y, c);
  }

  public distanceToPoint(p: Point2D): number {
    return Math.abs(this.a * p.x + this.b * p.y + this.c);
  }

  public projectPoint(p: Point2D, id: string = `proj_${p.id}`, label: string = `H`): Point2D {
    const distSigned = this.a * p.x + this.b * p.y + this.c;
    return new Point2D(id, label, p.x - this.a * distSigned, p.y - this.b * distSigned);
  }

  public intersectWithLine(other: Line2D, id: string = `int_${this.id}_${other.id}`, label: string = `I`): Point2D | null {
    const det = this.a * other.b - this.b * other.a;
    if (Math.abs(det) < EPSILON) {
      return null; // Lines are parallel or coincident
    }
    const x = (this.b * other.c - this.c * other.b) / det;
    const y = (this.c * other.a - this.a * other.c) / det;
    return new Point2D(id, label, x, y);
  }

  public getDirection(): Vector2 {
    return new Vector2(-this.b, this.a);
  }

  public getNormal(): Vector2 {
    return new Vector2(this.a, this.b);
  }
}

export class Segment2D {
  public readonly id: string;
  public readonly p1: Point2D;
  public readonly p2: Point2D;
  public readonly label: string;

  constructor(id: string, p1: Point2D, p2: Point2D, label: string = `${p1.label}${p2.label}`) {
    this.id = id;
    this.p1 = p1;
    this.p2 = p2;
    this.label = label;
  }

  public get length(): number {
    return this.p1.distanceTo(this.p2);
  }

  public get midpoint(): Point2D {
    return this.p1.midpoint(this.p2);
  }

  public toLine(): Line2D {
    return Line2D.fromTwoPoints(this.p1, this.p2, `line_${this.id}`, this.label);
  }

  public containsPoint(p: Point2D): boolean {
    const d1 = this.p1.distanceTo(p);
    const d2 = p.distanceTo(this.p2);
    return Math.abs(d1 + d2 - this.length) < EPSILON;
  }
}

