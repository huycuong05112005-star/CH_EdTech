import { Point2D } from "./Point2D.js";
import { Line2D } from "./Line2D.js";
import { Vector2, EPSILON } from "./Vector2.js";

/**
 * Circle in 2D: (x - cx)^2 + (y - cy)^2 = R^2
 */
export class Circle2D {
  public readonly id: string;
  public readonly label: string;
  public readonly center: Point2D;
  public readonly radius: number;

  constructor(id: string, label: string, center: Point2D, radius: number) {
    if (radius <= 0) {
      throw new Error(`Circle radius must be strictly positive, received ${radius}`);
    }
    this.id = id;
    this.label = label;
    this.center = center;
    this.radius = radius;
  }

  /**
   * Circle from center and a point on the circumference
   */
  public static fromCenterAndPoint(center: Point2D, pointOnCircumference: Point2D, id: string = `circle_${center.id}`, label: string = `(C)`): Circle2D {
    const r = center.distanceTo(pointOnCircumference);
    if (r < EPSILON) {
      throw new Error("Point on circumference cannot coincide with center");
    }
    return new Circle2D(id, label, center, r);
  }

  /**
   * Circle with diameter AB
   */
  public static fromDiameter(pA: Point2D, pB: Point2D, id: string = `circle_diam`, label: string = `(C_diam)`): Circle2D {
    const center = pA.midpoint(pB, `O_${pA.id}_${pB.id}`, `O`);
    const r = pA.distanceTo(pB) / 2;
    return new Circle2D(id, label, center, r);
  }

  /**
   * Circle passing through three non-collinear points (Circumcircle of Triangle ABC)
   */
  public static fromThreePoints(pA: Point2D, pB: Point2D, pC: Point2D, id: string = `circle_3pts`, label: string = `(C_circum)`): Circle2D {
    const bisectAB = Line2D.perpendicularBisector(pA, pB);
    const bisectBC = Line2D.perpendicularBisector(pB, pC);
    const center = bisectAB.intersectWithLine(bisectBC, `O_circum`, `O`);
    if (!center) {
      throw new Error("Three points are collinear; no unique circumscribed circle exists");
    }
    const r = center.distanceTo(pA);
    return new Circle2D(id, label, center, r);
  }

  /**
   * Incircle of Triangle ABC (Tâm là giao điểm 3 đường phân giác trong)
   */
  public static incircle(pA: Point2D, pB: Point2D, pC: Point2D, id: string = `incircle`, label: string = `(C_in)`): Circle2D {
    const a = pB.distanceTo(pC); // edge BC opposite to A
    const b = pC.distanceTo(pA); // edge CA opposite to B
    const c = pA.distanceTo(pB); // edge AB opposite to C
    const perimeter = a + b + c;

    if (perimeter < EPSILON) {
      throw new Error("Degenerate triangle with zero perimeter");
    }

    // Incenter coordinates: (a*Ax + b*Bx + c*Cx) / perimeter
    const incenterX = (a * pA.x + b * pB.x + c * pC.x) / perimeter;
    const incenterY = (a * pA.y + b * pB.y + c * pC.y) / perimeter;
    const incenter = new Point2D(`I_in`, `I`, incenterX, incenterY);

    // Semiperimeter s = perimeter / 2
    const s = perimeter / 2;
    // Heron's formula for area
    const area = Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c)));
    const inradius = area / s;

    return new Circle2D(id, label, incenter, inradius);
  }

  /**
   * Concentric circle with new radius
   */
  public concentric(newRadius: number, newId: string = `conc_${this.id}`, newLabel: string = `(C')`): Circle2D {
    return new Circle2D(newId, newLabel, this.center, newRadius);
  }

  /**
   * Circle tangent to line with given center
   */
  public static tangentToLineWithCenter(center: Point2D, line: Line2D, id: string = `tangent_circle`, label: string = `(C)`): Circle2D {
    const r = line.distanceToPoint(center);
    return new Circle2D(id, label, center, r);
  }

  /**
   * Intersections with a Line
   * Returns 0, 1 (tangent point), or 2 points
   */
  public intersectWithLine(line: Line2D): Point2D[] {
    const proj = line.projectPoint(this.center);
    const d = this.center.distanceTo(proj);

    if (d > this.radius + EPSILON) {
      return []; // No intersection
    }

    if (Math.abs(d - this.radius) <= EPSILON) {
      // Tangent point
      return [proj];
    }

    // Two intersection points: proj ± h * line.getDirection()
    const h = Math.sqrt(Math.max(0, this.radius * this.radius - d * d));
    const dir = line.getDirection().normalize();

    const p1 = new Point2D(`int1`, `P1`, proj.x + dir.x * h, proj.y + dir.y * h);
    const p2 = new Point2D(`int2`, `P2`, proj.x - dir.x * h, proj.y - dir.y * h);
    return [p1, p2];
  }

  /**
   * Intersections with another Circle
   */
  public intersectWithCircle(other: Circle2D): Point2D[] {
    const d = this.center.distanceTo(other.center);

    // Separated or concentric or one inside other without touching
    if (d > this.radius + other.radius + EPSILON || d < Math.abs(this.radius - other.radius) - EPSILON || d < EPSILON) {
      return [];
    }

    // Distance from this.center to radical axis chord
    const a = (this.radius * this.radius - other.radius * other.radius + d * d) / (2 * d);
    const h = Math.sqrt(Math.max(0, this.radius * this.radius - a * a));

    // Midpoint on line of centers
    const vCenters = this.center.vectorTo(other.center).normalize();
    const midX = this.center.x + vCenters.x * a;
    const midY = this.center.y + vCenters.y * a;

    if (Math.abs(h) < EPSILON) {
      // Touching externally or internally (1 point)
      return [new Point2D(`touch`, `T`, midX, midY)];
    }

    const vPerp = vCenters.perpendicular();
    const p1 = new Point2D(`int1`, `K1`, midX + vPerp.x * h, midY + vPerp.y * h);
    const p2 = new Point2D(`int2`, `K2`, midX - vPerp.x * h, midY - vPerp.y * h);
    return [p1, p2];
  }

  /**
   * Tangent line to circle at a point on the circle
   */
  public tangentAtPoint(p: Point2D, id: string = `tangent_at_${p.id}`, label: string = `t`): Line2D {
    const normal = this.center.vectorTo(p);
    const c = -(normal.x * p.x + normal.y * p.y);
    return new Line2D(id, label, normal.x, normal.y, c);
  }

  /**
   * Tangent lines from an external point P to this circle
   */
  public tangentsFromPoint(p: Point2D): Line2D[] {
    const d = this.center.distanceTo(p);
    if (d < this.radius - EPSILON) {
      return []; // Point is inside the circle
    }

    if (Math.abs(d - this.radius) <= EPSILON) {
      // Point is on circumference -> 1 tangent
      return [this.tangentAtPoint(p)];
    }

    // Point is external -> 2 tangents
    // Angle between line of centers and tangent vector: cos(alpha) = R / d
    const alpha = Math.acos(this.radius / d);
    const vCenterToP = this.center.vectorTo(p);
    const baseAngle = Math.atan2(vCenterToP.y, vCenterToP.x);

    // Tangency points on circle
    const t1Angle = baseAngle - alpha;
    const t2Angle = baseAngle + alpha;

    const t1 = new Point2D(`t1`, `T1`, this.center.x + this.radius * Math.cos(t1Angle), this.center.y + this.radius * Math.sin(t1Angle));
    const t2 = new Point2D(`t2`, `T2`, this.center.x + this.radius * Math.cos(t2Angle), this.center.y + this.radius * Math.sin(t2Angle));

    return [
      Line2D.fromTwoPoints(p, t1, `tan1`, `t1`),
      Line2D.fromTwoPoints(p, t2, `tan2`, `t2`),
    ];
  }

  public get area(): number {
    return Math.PI * this.radius * this.radius;
  }

  public get circumference(): number {
    return 2 * Math.PI * this.radius;
  }
}

