import { Point2D } from "./Point2D.js";
import { Vector2 } from "./Vector2.js";
import { Line2D } from "./Line2D.js";
import { Polygon2D } from "./Polygon2D.js";
import { Circle2D } from "./Circle2D.js";

export class Transformations2D {
  /**
   * Translate point by vector v
   */
  public static translatePoint(p: Point2D, v: Vector2): Point2D {
    return p.translate(v);
  }

  /**
   * Reflect point across center point I: P' = 2*I - P
   */
  public static reflectPointAcrossCenter(p: Point2D, center: Point2D): Point2D {
    return new Point2D(
      `${p.id}_sym_pt`,
      `${p.label}'`,
      2 * center.x - p.x,
      2 * center.y - p.y
    );
  }

  /**
   * Reflect point across line ax + by + c = 0
   */
  public static reflectPointAcrossLine(p: Point2D, line: Line2D): Point2D {
    const proj = line.projectPoint(p);
    return new Point2D(
      `${p.id}_sym_line`,
      `${p.label}'`,
      2 * proj.x - p.x,
      2 * proj.y - p.y
    );
  }

  /**
   * Rotate point around center by angle radians
   */
  public static rotatePoint(p: Point2D, center: Point2D, angleRad: number): Point2D {
    return p.rotateAround(center, angleRad);
  }

  /**
   * Homothety / Dilation of point with center and ratio k
   */
  public static homothetyPoint(p: Point2D, center: Point2D, ratio: number): Point2D {
    return p.homothety(center, ratio);
  }

  /**
   * Rotate polygon around center
   */
  public static rotatePolygon(poly: Polygon2D, center: Point2D, angleRad: number): Polygon2D {
    const newVertices = poly.vertices.map((v) => v.rotateAround(center, angleRad));
    return new Polygon2D(`${poly.id}_rot`, `${poly.label}'`, newVertices);
  }

  /**
   * Reflect polygon across line
   */
  public static reflectPolygonAcrossLine(poly: Polygon2D, line: Line2D): Polygon2D {
    const newVertices = poly.vertices.map((v) => Transformations2D.reflectPointAcrossLine(v, line));
    return new Polygon2D(`${poly.id}_refl`, `${poly.label}'`, newVertices);
  }

  /**
   * Translate circle
   */
  public static translateCircle(c: Circle2D, v: Vector2): Circle2D {
    return new Circle2D(`${c.id}_trans`, `${c.label}'`, c.center.translate(v), c.radius);
  }
}

