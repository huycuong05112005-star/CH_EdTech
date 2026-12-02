export const EPSILON_2D = 1e-9;
export const EPSILON = EPSILON_2D;

export class Vector2 {
  public readonly x: number;
  public readonly y: number;

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  public add(v: Vector2): Vector2 {
    return new Vector2(this.x + v.x, this.y + v.y);
  }

  public subtract(v: Vector2): Vector2 {
    return new Vector2(this.x - v.x, this.y - v.y);
  }

  public multiply(scalar: number): Vector2 {
    return new Vector2(this.x * scalar, this.y * scalar);
  }

  public divide(scalar: number): Vector2 {
    if (Math.abs(scalar) < EPSILON) {
      throw new Error("Division by zero in Vector2");
    }
    return new Vector2(this.x / scalar, this.y / scalar);
  }

  public dot(v: Vector2): number {
    return this.x * v.x + this.y * v.y;
  }

  /**
   * 2D Cross product (z-component of 3D cross product): v1.x * v2.y - v1.y * v2.x
   * > 0 if v is counter-clockwise to this, < 0 if clockwise, 0 if collinear.
   */
  public cross(v: Vector2): number {
    return this.x * v.y - this.y * v.x;
  }

  public magnitudeSquared(): number {
    return this.x * this.x + this.y * this.y;
  }

  public magnitude(): number {
    return Math.sqrt(this.magnitudeSquared());
  }

  public normalize(): Vector2 {
    const mag = this.magnitude();
    if (mag < EPSILON) return new Vector2(0, 0);
    return this.divide(mag);
  }

  public angle(): number {
    return Math.atan2(this.y, this.x);
  }

  /**
   * Rotate vector counter-clockwise by radians theta
   */
  public rotate(theta: number): Vector2 {
    const cos = Math.cos(theta);
    const sin = Math.sin(theta);
    return new Vector2(this.x * cos - this.y * sin, this.x * sin + this.y * cos);
  }

  /**
   * Get perpendicular vector rotated 90 degrees counter-clockwise (-y, x)
   */
  public perpendicular(): Vector2 {
    return new Vector2(-this.y, this.x);
  }

  public isParallelTo(v: Vector2): boolean {
    return Math.abs(this.cross(v)) < EPSILON;
  }

  public isPerpendicularTo(v: Vector2): boolean {
    return Math.abs(this.dot(v)) < EPSILON;
  }

  public toArray(): [number, number] {
    return [this.x, this.y];
  }
}
