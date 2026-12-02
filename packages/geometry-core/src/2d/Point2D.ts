import { Vector2, EPSILON } from "./Vector2.js";

export class Point2D {
  public readonly id: string;
  public readonly label: string;
  public readonly x: number;
  public readonly y: number;

  constructor(id: string, label: string, x: number, y: number) {
    this.id = id;
    this.label = label;
    this.x = x;
    this.y = y;
  }

  public toVector(): Vector2 {
    return new Vector2(this.x, this.y);
  }

  public vectorTo(other: Point2D): Vector2 {
    return new Vector2(other.x - this.x, other.y - this.y);
  }

  public distanceTo(other: Point2D): number {
    const dx = other.x - this.x;
    const dy = other.y - this.y;
    return Math.sqrt(dx * dx + dy * dy);
  }

  public midpoint(other: Point2D, newId: string = `mid_${this.id}_${other.id}`, label: string = `M`): Point2D {
    return new Point2D(newId, label, (this.x + other.x) / 2, (this.y + other.y) / 2);
  }

  public translate(v: Vector2, newId: string = `${this.id}_trans`, label: string = `${this.label}'`): Point2D {
    return new Point2D(newId, label, this.x + v.x, this.y + v.y);
  }

  public rotateAround(center: Point2D, angleRad: number, newId: string = `${this.id}_rot`, label: string = `${this.label}'`): Point2D {
    const v = center.vectorTo(this);
    const rotated = v.rotate(angleRad);
    return new Point2D(newId, label, center.x + rotated.x, center.y + rotated.y);
  }

  public homothety(center: Point2D, ratio: number, newId: string = `${this.id}_hom`, label: string = `${this.label}'`): Point2D {
    const v = center.vectorTo(this).multiply(ratio);
    return new Point2D(newId, label, center.x + v.x, center.y + v.y);
  }

  public equals(other: Point2D): boolean {
    return Math.abs(this.x - other.x) < EPSILON && Math.abs(this.y - other.y) < EPSILON;
  }

  public toArray(): [number, number] {
    return [this.x, this.y];
  }
}

