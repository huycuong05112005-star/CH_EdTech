import { Point2D } from "./Point2D.js";
import { EPSILON } from "./Vector2.js";

export class Polygon2D {
  public readonly id: string;
  public readonly label: string;
  public readonly vertices: Point2D[];

  constructor(id: string, label: string, vertices: Point2D[]) {
    if (vertices.length < 3) {
      throw new Error(`Polygon must have at least 3 vertices, got ${vertices.length}`);
    }
    this.id = id;
    this.label = label;
    this.vertices = vertices;
  }

  /**
   * Area using Shoelace Formula (Gauss's Area Formula)
   */
  public get area(): number {
    let sum = 0;
    const n = this.vertices.length;
    for (let i = 0; i < n; i++) {
      const curr = this.vertices[i];
      const next = this.vertices[(i + 1) % n];
      sum += curr.x * next.y - next.x * curr.y;
    }
    return Math.abs(sum) / 2;
  }

  /**
   * Perimeter
   */
  public get perimeter(): number {
    let sum = 0;
    const n = this.vertices.length;
    for (let i = 0; i < n; i++) {
      sum += this.vertices[i].distanceTo(this.vertices[(i + 1) % n]);
    }
    return sum;
  }

  /**
   * Centroid (Geometric Center)
   */
  public get centroid(): Point2D {
    let cx = 0;
    let cy = 0;
    const n = this.vertices.length;
    const a = this.area;

    if (Math.abs(a) < EPSILON) {
      // Degenerate polygon: arithmetic mean of vertices
      for (const v of this.vertices) {
        cx += v.x;
        cy += v.y;
      }
      return new Point2D(`centroid_${this.id}`, `G`, cx / n, cy / n);
    }

    let factor = 0;
    for (let i = 0; i < n; i++) {
      const curr = this.vertices[i];
      const next = this.vertices[(i + 1) % n];
      const cross = curr.x * next.y - next.x * curr.y;
      factor += cross;
      cx += (curr.x + next.x) * cross;
      cy += (curr.y + next.y) * cross;
    }

    const signedArea = factor / 2;
    return new Point2D(
      `centroid_${this.id}`,
      `G`,
      cx / (6 * signedArea),
      cy / (6 * signedArea)
    );
  }

  /**
   * Factory: Regular n-gon centered at center with radius R
   */
  public static regular(n: number, center: Point2D, radius: number, startAngle: number = 0, id: string = `reg_${n}`, label: string = `P_${n}`): Polygon2D {
    if (n < 3) throw new Error("Regular polygon must have >= 3 sides");
    const vertices: Point2D[] = [];
    const step = (2 * Math.PI) / n;

    for (let i = 0; i < n; i++) {
      const angle = startAngle + i * step;
      vertices.push(
        new Point2D(
          `v_${i}`,
          String.fromCharCode(65 + (i % 26)),
          center.x + radius * Math.cos(angle),
          center.y + radius * Math.sin(angle)
        )
      );
    }

    return new Polygon2D(id, label, vertices);
  }

  /**
   * Factory: Rectangle given bottom-left and width, height
   */
  public static rectangle(bottomLeft: Point2D, width: number, height: number, id: string = `rect`, label: string = `ABCD`): Polygon2D {
    const A = bottomLeft;
    const B = new Point2D(`B`, `B`, A.x + width, A.y);
    const C = new Point2D(`C`, `C`, A.x + width, A.y + height);
    const D = new Point2D(`D`, `D`, A.x, A.y + height);
    return new Polygon2D(id, label, [A, B, C, D]);
  }

  /**
   * Factory: Square given side length
   */
  public static square(bottomLeft: Point2D, side: number, id: string = `sq`, label: string = `ABCD`): Polygon2D {
    return Polygon2D.rectangle(bottomLeft, side, side, id, label);
  }
}

