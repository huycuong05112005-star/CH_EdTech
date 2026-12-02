import { test, describe } from "node:test";
import assert from "node:assert/strict";
import {
  Vector3,
  Point3D,
  Line3D,
  Plane3D,
  RegularPyramid,
  Cuboid,
  CrossSectionSolver,
  Vector2,
  Point2D,
  Line2D,
  Circle2D,
  Arc2D,
  Polygon2D,
  Transformations2D,
  MathExpression,
  CalculusEngine,
} from "../dist/index.js";

describe("Geometry Engine Core Tests", () => {
  // 3D Tests
  test("Vector arithmetic and perpendicularity", () => {
    const v1 = new Vector3(1, 0, 0);
    const v2 = new Vector3(0, 1, 0);
    const cross = v1.cross(v2);

    assert.equal(cross.x, 0);
    assert.equal(cross.y, 0);
    assert.equal(cross.z, 1);
    assert.equal(v1.isPerpendicularTo(v2), true);
  });

  test("Plane from three points and distance to point", () => {
    const A = new Point3D("A", "A", 0, 0, 0);
    const B = new Point3D("B", "B", 4, 0, 0);
    const C = new Point3D("C", "C", 0, 4, 0);
    const plane = Plane3D.fromThreePoints(A, B, C, "P1", "(Oxy)");

    const S = new Point3D("S", "S", 2, 2, 6);
    const dist = plane.distanceToPoint(S);
    assert.equal(Math.round(dist), 6);

    const proj = plane.projectPoint(S);
    assert.equal(proj.x, 2);
    assert.equal(proj.y, 2);
    assert.equal(proj.z, 0);
  });

  test("Pyramid Volume calculation S.ABC", () => {
    const A = new Point3D("A", "A", 0, 0, 0);
    const B = new Point3D("B", "B", 3, 0, 0);
    const C = new Point3D("C", "C", 0, 4, 0);
    const S = new Point3D("S", "S", 0, 0, 5);

    const pyramid = new RegularPyramid("pyr1", "S.ABC", S, [A, B, C]);
    const volume = pyramid.getVolume();
    assert.equal(Math.round(volume * 100) / 100, 10);
  });

  test("Cuboid volume and surface area", () => {
    const origin = new Point3D("O", "O", 0, 0, 0);
    const box = new Cuboid("box1", "ABCD.A'B'C'D'", origin, 3, 4, 5);
    assert.equal(box.getVolume(), 60);
    assert.equal(box.getTotalSurfaceArea(), 94);
  });

  // 2D Geometry Tests
  test("2D Point and Line perpendicular bisector", () => {
    const A = new Point2D("A", "A", 0, 0);
    const B = new Point2D("B", "B", 4, 0);
    const bisect = Line2D.perpendicularBisector(A, B);

    // Bisector should pass through midpoint (2, 0) and be vertical (normal || Ox)
    const mid = A.midpoint(B);
    assert.equal(mid.x, 2);
    assert.equal(mid.y, 0);
    assert.equal(Math.abs(bisect.distanceToPoint(mid)) < 1e-6, true);
  });

  test("Circle through 3 points (Circumcircle)", () => {
    // Right triangle at (0, 0), (6, 0), (0, 8). Circumcenter is midpoint of hypotenuse = (3, 4), R = 5
    const A = new Point2D("A", "A", 0, 0);
    const B = new Point2D("B", "B", 6, 0);
    const C = new Point2D("C", "C", 0, 8);
    const circle = Circle2D.fromThreePoints(A, B, C);

    assert.equal(Math.round(circle.center.x), 3);
    assert.equal(Math.round(circle.center.y), 4);
    assert.equal(Math.round(circle.radius), 5);
  });

  test("Circle and Line Intersections and Tangents", () => {
    const O = new Point2D("O", "O", 0, 0);
    const circle = new Circle2D("c1", "(C)", O, 5);

    // Line y = 3 (horizontal line intersecting at x = ±4)
    const p1 = new Point2D("p1", "p1", -10, 3);
    const p2 = new Point2D("p2", "p2", 10, 3);
    const line = Line2D.fromTwoPoints(p1, p2);

    const intersections = circle.intersectWithLine(line);
    assert.equal(intersections.length, 2);
    const xs = intersections.map((p) => Math.round(p.x)).sort((a, b) => a - b);
    assert.deepEqual(xs, [-4, 4]);

    // Tangents from external point (5, 5)
    const P = new Point2D("P", "P", 5, 5);
    const tangents = circle.tangentsFromPoint(P);
    assert.equal(tangents.length, 2);
  });

  test("Circular Arc length and swept angle", () => {
    // Semicircle on diameter AB where A(-3, 0), B(3, 0) -> R = 3, sweptAngle = PI, arcLength = 3*PI
    const A = new Point2D("A", "A", -3, 0);
    const B = new Point2D("B", "B", 3, 0);
    const semi = Arc2D.semicircle(A, B);

    assert.equal(Math.round(semi.radius), 3);
    assert.equal(Math.round(semi.sweptAngle * 100) / 100, Math.round(Math.PI * 100) / 100);
    assert.equal(Math.round(semi.arcLength * 100) / 100, Math.round(3 * Math.PI * 100) / 100);
  });

  test("Polygon area using Shoelace formula", () => {
    // Trapezoid: (0,0), (6,0), (4,4), (1,4)
    // Area = (bottom + top) * height / 2 = (6 + 3) * 4 / 2 = 18
    const A = new Point2D("A", "A", 0, 0);
    const B = new Point2D("B", "B", 6, 0);
    const C = new Point2D("C", "C", 4, 4);
    const D = new Point2D("D", "D", 1, 4);
    const trapezoid = new Polygon2D("trap", "ABCD", [A, B, C, D]);

    assert.equal(trapezoid.area, 18);
  });

  // Calculus Tests
  test("Calculus Engine: Numerical derivative and integration", () => {
    // f(x) = x^3 - 3x
    const fn = (x) => x * x * x - 3 * x;

    // f'(2) = 3*(2^2) - 3 = 9
    const d = CalculusEngine.derivative(fn, 2);
    assert.equal(Math.round(d * 100) / 100, 9);

    // Integral of x^2 from 0 to 3 = [x^3 / 3]_0^3 = 9
    const fnSquare = (x) => x * x;
    const integral = CalculusEngine.integrate(fnSquare, 0, 3);
    assert.equal(Math.round(integral * 100) / 100, 9);
  });

  test("Calculus Engine: Roots and Extrema search", () => {
    // f(x) = x^2 - 4 -> roots at -2, 2
    const fn = (x) => x * x - 4;
    const roots = CalculusEngine.findRoots(fn, -5, 5);
    assert.equal(roots.length, 2);
    assert.deepEqual(roots.sort((a, b) => a - b), [-2, 2]);

    // f(x) = x^3 - 3x -> local max at x = -1, local min at x = 1
    const fnCubic = (x) => x * x * x - 3 * x;
    const extrema = CalculusEngine.findExtrema(fnCubic, -3, 3);
    assert.equal(extrema.length, 2);
    assert.equal(extrema.some((e) => Math.round(e.x) === -1 && e.type === "local_max"), true);
    assert.equal(extrema.some((e) => Math.round(e.x) === 1 && e.type === "local_min"), true);
  });

  // Spatial Angles & Slicing Tests
  test("3D Line: Skew lines distance and perpendicularity", () => {
    // Line 1: through (0,0,0) along X axis (1, 0, 0)
    const p1 = new Point3D("p1", "P1", 0, 0, 0);
    const p2 = new Point3D("p2", "P2", 2, 0, 0);
    const line1 = Line3D.fromPoints(p1, p2, "L1", "L1");

    // Line 2: through (0,0,5) along Y axis (0, 1, 0)
    const p3 = new Point3D("p3", "P3", 0, 0, 5);
    const p4 = new Point3D("p4", "P4", 0, 3, 5);
    const line2 = Line3D.fromPoints(p3, p4, "L2", "L2");

    const angle = line1.angleWithLine(line2);
    assert.equal(Math.round(angle * 100) / 100, Math.round((Math.PI / 2) * 100) / 100);

    const dist = line1.distanceToLine(line2);
    assert.equal(Math.round(dist * 100) / 100, 5);
  });

  test("CrossSectionSolver: Slicing pyramid S.ABC with horizontal plane", () => {
    const S = new Point3D("S", "S", 0, 0, 4);
    const A = new Point3D("A", "A", -2, -2, 0);
    const B = new Point3D("B", "B", 2, -2, 0);
    const C = new Point3D("C", "C", 0, 2, 0);

    // Edges of pyramid S.ABC
    const edges = [
      [A, B], [B, C], [C, A], // base
      [S, A], [S, B], [S, C], // lateral edges
    ];

    // Cutting plane at z = 2: normal = (0, 0, 1), point = (0, 0, 2)
    const cutPoint = new Point3D("cp", "CP", 0, 0, 2);
    const cutNormal = new Vector3(0, 0, 1);
    const cuttingPlane = new Plane3D("plane_cut", "(alpha)", cutPoint, cutNormal);

    const crossSection = CrossSectionSolver.slicePolyhedron(edges, cuttingPlane);
    // Should intersect the 3 lateral edges at z = 2
    assert.equal(crossSection.length, 3);
    for (const pt of crossSection) {
      assert.equal(Math.round(pt.z), 2);
    }
  });
});
