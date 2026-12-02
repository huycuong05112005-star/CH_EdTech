import { Point3D } from "../primitives/Point3D.js";
import { Plane3D } from "../primitives/Plane3D.js";
import { Vector3, EPSILON } from "../primitives/Vector3.js";

/**
 * Solid 3D Mathematical Entities (Pyramid, Prism, Cuboid, Sphere, Cylinder, Cone)
 */
export class RegularPyramid {
  public readonly id: string;
  public readonly label: string;
  public readonly apex: Point3D;
  public readonly baseVertices: Point3D[];

  constructor(id: string, label: string, apex: Point3D, baseVertices: Point3D[]) {
    this.id = id;
    this.label = label;
    this.apex = apex;
    this.baseVertices = baseVertices;

    if (baseVertices.length < 3) {
      throw new Error("Pyramid base must have at least 3 vertices");
    }
  }

  public getBasePlane(): Plane3D {
    return Plane3D.fromThreePoints(
      this.baseVertices[0],
      this.baseVertices[1],
      this.baseVertices[2],
      `plane_${this.id}_base`,
      `(Base)`
    );
  }

  public getHeight(): number {
    return this.getBasePlane().distanceToPoint(this.apex);
  }

  public getBaseArea(): number {
    // Triangular base area using cross product
    if (this.baseVertices.length === 3) {
      const v1 = this.baseVertices[0].vectorTo(this.baseVertices[1]);
      const v2 = this.baseVertices[0].vectorTo(this.baseVertices[2]);
      return 0.5 * v1.cross(v2).magnitude();
    }
    // Quadrilateral base area (sum of 2 triangles)
    if (this.baseVertices.length === 4) {
      const v1 = this.baseVertices[0].vectorTo(this.baseVertices[1]);
      const v2 = this.baseVertices[0].vectorTo(this.baseVertices[2]);
      const a1 = 0.5 * v1.cross(v2).magnitude();

      const v3 = this.baseVertices[0].vectorTo(this.baseVertices[2]);
      const v4 = this.baseVertices[0].vectorTo(this.baseVertices[3]);
      const a2 = 0.5 * v3.cross(v4).magnitude();
      return a1 + a2;
    }
    throw new Error("Base area calculation supported for triangle and quadrilateral bases");
  }

  public getVolume(): number {
    return (1 / 3) * this.getBaseArea() * this.getHeight();
  }
}

export class Cuboid {
  public readonly id: string;
  public readonly label: string;
  public readonly origin: Point3D;
  public readonly width: number;
  public readonly length: number;
  public readonly height: number;

  constructor(
    id: string,
    label: string,
    origin: Point3D,
    width: number,
    length: number,
    height: number
  ) {
    this.id = id;
    this.label = label;
    this.origin = origin;
    this.width = width;
    this.length = length;
    this.height = height;
  }

  public getVolume(): number {
    return this.width * this.length * this.height;
  }

  public getTotalSurfaceArea(): number {
    return 2 * (this.width * this.length + this.width * this.height + this.length * this.height);
  }
}

/**
 * CrossSectionSolver: Computes cross-section (thiết diện) of a polyhedron
 * intersected by an arbitrary 3D cutting plane.
 */
export class CrossSectionSolver {
  public static slicePolyhedron(
    edges: Array<[Point3D, Point3D]>,
    cuttingPlane: Plane3D,
    idPrefix = "cross_pt"
  ): Point3D[] {
    const intersections: Point3D[] = [];

    for (let i = 0; i < edges.length; i++) {
      const [p1, p2] = edges[i];
      const d1 = cuttingPlane.normal.dot(p1.position) + cuttingPlane.d;
      const d2 = cuttingPlane.normal.dot(p2.position) + cuttingPlane.d;

      if (Math.abs(d1) < EPSILON) {
        intersections.push(p1);
      } else if (Math.abs(d2) < EPSILON) {
        intersections.push(p2);
      } else if ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) {
        const t = d1 / (d1 - d2);
        const intPos = p1.position.add(p2.position.subtract(p1.position).multiply(t));
        const pt = new Point3D(
          `${idPrefix}_${intersections.length + 1}`,
          `M${intersections.length + 1}`,
          Math.round(intPos.x * 1000) / 1000,
          Math.round(intPos.y * 1000) / 1000,
          Math.round(intPos.z * 1000) / 1000
        );
        intersections.push(pt);
      }
    }

    // Filter duplicate points within 1e-3 distance
    const unique: Point3D[] = [];
    for (const pt of intersections) {
      const isDuplicate = unique.some((u) => u.position.distanceTo(pt.position) < 1e-3);
      if (!isDuplicate) {
        unique.push(pt);
      }
    }

    if (unique.length < 3) {
      return unique;
    }

    // Sort vertices angularly around centroid to form a closed convex polygon
    let cx = 0, cy = 0, cz = 0;
    for (const pt of unique) {
      cx += pt.x;
      cy += pt.y;
      cz += pt.z;
    }
    cx /= unique.length;
    cy /= unique.length;
    cz /= unique.length;
    const center = new Point3D("centroid", "C", cx, cy, cz);

    const n = cuttingPlane.normal;
    const arb = Math.abs(n.x) < 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
    const u = n.cross(arb).normalize();
    const v = n.cross(u).normalize();

    return [...unique].sort((a, b) => {
      const da = a.position.subtract(center.position);
      const db = b.position.subtract(center.position);
      const angleA = Math.atan2(da.dot(v), da.dot(u));
      const angleB = Math.atan2(db.dot(v), db.dot(u));
      return angleA - angleB;
    });
  }

  /**
   * Calculates the 3D surface area of a planar polygon using vector cross product sum.
   */
  public static calculatePolygonArea3D(points: Point3D[]): number {
    if (points.length < 3) return 0;
    let totalCross = new Vector3(0, 0, 0);
    const p0 = points[0].position;
    for (let i = 1; i < points.length - 1; i++) {
      const v1 = points[i].position.subtract(p0);
      const v2 = points[i + 1].position.subtract(p0);
      totalCross = totalCross.add(v1.cross(v2));
    }
    return Math.round(0.5 * totalCross.magnitude() * 100) / 100;
  }

  /**
   * Identifies the geometric type of cross-section polygon.
   */
  public static getCrossSectionName(vertexCount: number): string {
    switch (vertexCount) {
      case 3:
        return 'Tam giác';
      case 4:
        return 'Tứ giác';
      case 5:
        return 'Ngũ giác';
      case 6:
        return 'Lục giác';
      default:
        return `Đa giác ${vertexCount} cạnh`;
    }
  }

  /**
   * Generates textbook-standard step-by-step mathematical explanation for the cross-section.
   */
  public static getSliceEducationalSteps(
    polyLabel: string,
    planeLabel: string,
    cutVertices: Point3D[],
    area: number,
    upperRatio?: number,
    totalVolume?: number
  ): Array<{ step: string; title: string; latex: string; explanation: string }> {
    const steps: Array<{ step: string; title: string; latex: string; explanation: string }> = [];
    const polygonName = this.getCrossSectionName(cutVertices.length);
    const vertexLabels = cutVertices.map((v) => v.label).join('');

    // Step 1: Plane intersection
    steps.push({
      step: 'Bước 1',
      title: 'Xác định giao tuyến của mặt phẳng cắt với các mặt',
      latex: `(\\alpha) \\cap \\text{các cạnh} = \\{${cutVertices.map((v) => v.label).join(', ')}\\}`,
      explanation: `Mặt phẳng cắt ${planeLabel} lần lượt cắt các cạnh của khối ${polyLabel} tại ${cutVertices.length} điểm: ${cutVertices.map((v) => `${v.label}(${v.x}, ${v.y}, ${v.z})`).join(', ')}.`,
    });

    // Step 2: Shape of Cross Section
    steps.push({
      step: 'Bước 2',
      title: 'Kết luận dạng hình học của thiết diện',
      latex: `\\text{Thiết diện thu được là } ${polygonName} \\ ${vertexLabels}`,
      explanation: `Nối liên tiếp các giao điểm theo chu trình khép kín, thiết diện sinh bởi mặt phẳng ${planeLabel} cắt khối đa diện là ${polygonName} ${vertexLabels}.`,
    });

    // Step 3: Area of Cross Section
    steps.push({
      step: 'Bước 3',
      title: 'Tính diện tích thiết diện',
      latex: `S_{\\text{thiết diện}} = ${area} \\ \\text{(đvdt)}`,
      explanation: `Áp dụng công thức diện tích đa giác phẳng trong không gian 3D qua tích có hướng các vectơ cạnh, diện tích thiết diện bằng ${area}.`,
    });

    // Step 4: Volume & Simson Ratio (if applicable)
    if (upperRatio !== undefined && totalVolume !== undefined) {
      const vUpper = Math.round(totalVolume * upperRatio * 100) / 100;
      const vLower = Math.round((totalVolume - vUpper) * 100) / 100;
      steps.push({
        step: 'Bước 4',
        title: 'Tính tỉ số thể tích & thể tích các khối bị phân tách',
        latex: `\\frac{V_{\\text{trên}}}{V} = ${Math.round(upperRatio * 1000) / 1000} \\implies V_{\\text{trên}} = ${vUpper}, \\ V_{\\text{dưới}} = ${vLower}`,
        explanation: `Khối đa diện bị cắt thành 2 phần: khối chóp đỉnh phía trên có thể tích V₁ = ${vUpper} và khối chóp cụt phía dưới có thể tích V₂ = ${vLower}.`,
      });
    }

    return steps;
  }
}

