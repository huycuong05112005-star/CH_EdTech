// ==============================================================================
// CH EdTech — Mathematical Drawing & Curve Algorithms
// ==============================================================================

import {
  Vector2D,
  PathPoint,
  BoundingBox,
  AnyDrawingObject,
  SketchRecognitionResult,
} from './types';

/**
 * Distance between two 2D points
 */
export function distance(p1: Vector2D, p2: Vector2D): number {
  return Math.hypot(p2.x - p1.x, p2.y - p1.y);
}

/**
 * Douglas-Peucker line simplification algorithm
 */
export function douglasPeucker(points: Vector2D[], epsilon: number): Vector2D[] {
  if (points.length <= 2) return points;

  let dmax = 0;
  let index = 0;
  const start = points[0];
  const end = points[points.length - 1];

  for (let i = 1; i < points.length - 1; i++) {
    const d = perpendicularDistance(points[i], start, end);
    if (d > dmax) {
      index = i;
      dmax = d;
    }
  }

  if (dmax > epsilon) {
    const recResults1 = douglasPeucker(points.slice(0, index + 1), epsilon);
    const recResults2 = douglasPeucker(points.slice(index), epsilon);
    return recResults1.slice(0, -1).concat(recResults2);
  } else {
    return [start, end];
  }
}

function perpendicularDistance(p: Vector2D, lineStart: Vector2D, lineEnd: Vector2D): number {
  const dx = lineEnd.x - lineStart.x;
  const dy = lineEnd.y - lineStart.y;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return distance(p, lineStart);
  const num = Math.abs(dy * p.x - dx * p.y + lineEnd.x * lineStart.y - lineEnd.y * lineStart.x);
  return num / Math.sqrt(lenSq);
}

/**
 * Smooth raw freehand points into a series of Catmull-Rom / Bézier segments
 */
export function smoothStrokePoints(points: PathPoint[], tension = 0.5): Vector2D[] {
  if (points.length <= 2) return points.map((p) => ({ x: p.x, y: p.y }));

  // Simplify slightly to eliminate high-frequency micro-jitter
  const simplified = douglasPeucker(points, 1.2);
  if (simplified.length <= 2) return simplified;

  const result: Vector2D[] = [simplified[0]];

  for (let i = 0; i < simplified.length - 1; i++) {
    const p0 = i > 0 ? simplified[i - 1] : simplified[0];
    const p1 = simplified[i];
    const p2 = simplified[i + 1];
    const p3 = i < simplified.length - 2 ? simplified[i + 2] : p2;

    // Catmull-Rom tangents
    const cp1x = p1.x + ((p2.x - p0.x) / 6) * tension;
    const cp1y = p1.y + ((p2.y - p0.y) / 6) * tension;
    const cp2x = p2.x - ((p3.x - p1.x) / 6) * tension;
    const cp2y = p2.y - ((p3.y - p1.y) / 6) * tension;

    // Sample cubic bezier segment
    const steps = Math.max(4, Math.min(16, Math.round(distance(p1, p2) / 4)));
    for (let t = 1; t <= steps; t++) {
      const u = t / steps;
      const u2 = u * u;
      const u3 = u2 * u;
      const inv = 1 - u;
      const inv2 = inv * inv;
      const inv3 = inv2 * inv;

      const x = inv3 * p1.x + 3 * inv2 * u * cp1x + 3 * inv * u2 * cp2x + u3 * p2.x;
      const y = inv3 * p1.y + 3 * inv2 * u * cp1y + 3 * inv * u2 * cp2y + u3 * p2.y;
      result.push({ x, y });
    }
  }

  return result;
}

/**
 * Calculate Axis-Aligned Bounding Box (AABB) of an object
 */
export function computeBoundingBox(obj: AnyDrawingObject): BoundingBox {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  if (obj.type === 'freehand_stroke') {
    const pts = obj.smoothedPoints && obj.smoothedPoints.length > 0 ? obj.smoothedPoints : obj.rawPoints;
    pts.forEach((p) => {
      minX = Math.min(minX, p.x);
      minY = Math.min(minY, p.y);
      maxX = Math.max(maxX, p.x);
      maxY = Math.max(maxY, p.y);
    });
  } else if (obj.type === 'bezier_path') {
    obj.nodes.forEach((n) => {
      minX = Math.min(minX, n.x, n.x + n.handleIn.x, n.x + n.handleOut.x);
      minY = Math.min(minY, n.y, n.y + n.handleIn.y, n.y + n.handleOut.y);
      maxX = Math.max(maxX, n.x, n.x + n.handleIn.x, n.x + n.handleOut.x);
      maxY = Math.max(maxY, n.y, n.y + n.handleIn.y, n.y + n.handleOut.y);
    });
  } else if (obj.type === 'shape') {
    const x = obj.transform.x;
    const y = obj.transform.y;
    const w = obj.params.width || 0;
    const h = obj.params.height || 0;
    const r = obj.params.radius || 0;

    if (obj.shapeType === 'rect' || obj.shapeType === 'rounded_rect' || (obj.shapeType as any) === 'triangle') {
      minX = x;
      minY = y;
      maxX = x + w;
      maxY = y + h;
    } else if (obj.shapeType === 'polygon' && obj.params.vertices && obj.params.vertices.length > 0) {
      obj.params.vertices.forEach((v) => {
        minX = Math.min(minX, v.x);
        minY = Math.min(minY, v.y);
        maxX = Math.max(maxX, v.x);
        maxY = Math.max(maxY, v.y);
      });
    } else if (obj.shapeType === 'circle') {
      minX = x - r;
      minY = y - r;
      maxX = x + r;
      maxY = y + r;
    } else if (obj.shapeType === 'ellipse') {
      const rx = obj.params.radiusX || r;
      const ry = obj.params.radiusY || r;
      minX = x - rx;
      minY = y - ry;
      maxX = x + rx;
      maxY = y + ry;
    } else if (obj.shapeType === 'line') {
      const x2 = obj.params.x2 || x + 100;
      const y2 = obj.params.y2 || y + 100;
      minX = Math.min(x, x2);
      minY = Math.min(y, y2);
      maxX = Math.max(x, x2);
      maxY = Math.max(y, y2);
    } else {
      minX = x - 50;
      minY = y - 50;
      maxX = x + 50;
      maxY = y + 50;
    }
  } else if (obj.type === 'precision_geometry') {
    const md = obj.mathData;
    if (md.x !== undefined && md.y !== undefined) {
      minX = md.x - 8;
      minY = md.y - 8;
      maxX = md.x + 8;
      maxY = md.y + 8;
    } else if (md.p1 && md.p2) {
      minX = Math.min(md.p1.x, md.p2.x);
      minY = Math.min(md.p1.y, md.p2.y);
      maxX = Math.max(md.p1.x, md.p2.x);
      maxY = Math.max(md.p1.y, md.p2.y);
    } else if (md.center && md.radius) {
      minX = md.center.x - md.radius;
      minY = md.center.y - md.radius;
      maxX = md.center.x + md.radius;
      maxY = md.center.y + md.radius;
    }
  } else if (obj.type === 'image_overlay') {
    minX = obj.transform.x;
    minY = obj.transform.y;
    maxX = obj.transform.x + (obj.width || 300);
    maxY = obj.transform.y + (obj.height || 200);
  } else if (obj.type === 'text') {
    minX = obj.transform.x;
    minY = obj.transform.y;
    maxX = obj.transform.x + Math.max(80, (obj.text?.length || 4) * (obj.fontSize || 15) * 0.6);
    maxY = obj.transform.y + (obj.fontSize || 15) + 12;
  }

  if (minX === Infinity) {
    minX = obj.transform.x;
    minY = obj.transform.y;
    maxX = obj.transform.x + 20;
    maxY = obj.transform.y + 20;
  }

  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };
}

/**
 * Hit test: Point vs Drawing Object
 */
export function hitTestObject(pt: Vector2D, obj: AnyDrawingObject, tolerance = 8): boolean {
  const box = obj.boundingBox || computeBoundingBox(obj);
  // Quick AABB rejection
  if (
    pt.x < box.minX - tolerance ||
    pt.x > box.maxX + tolerance ||
    pt.y < box.minY - tolerance ||
    pt.y > box.maxY + tolerance
  ) {
    return false;
  }

  if (obj.type === 'freehand_stroke') {
    const pts = obj.smoothedPoints || obj.rawPoints;
    for (let i = 0; i < pts.length - 1; i++) {
      if (pointToSegmentDistance(pt, pts[i], pts[i + 1]) <= tolerance) {
        return true;
      }
    }
    return false;
  }

  if (obj.type === 'shape') {
    if (obj.shapeType === 'rect' || obj.shapeType === 'rounded_rect') {
      const inX = pt.x >= box.minX && pt.x <= box.maxX;
      const inY = pt.y >= box.minY && pt.y <= box.maxY;
      if (obj.fill?.enabled) return inX && inY;
      // Outline hit test
      return (
        (Math.abs(pt.x - box.minX) <= tolerance && inY) ||
        (Math.abs(pt.x - box.maxX) <= tolerance && inY) ||
        (Math.abs(pt.y - box.minY) <= tolerance && inX) ||
        (Math.abs(pt.y - box.maxY) <= tolerance && inX)
      );
    }
    if (obj.shapeType === 'polygon' && obj.params.vertices && obj.params.vertices.length >= 3) {
      const verts = obj.params.vertices;
      for (let i = 0; i < verts.length; i++) {
        const v1 = verts[i];
        const v2 = verts[(i + 1) % verts.length];
        if (pointToSegmentDistance(pt, v1, v2) <= tolerance) {
          return true;
        }
      }
      if (obj.fill?.enabled) {
        let inside = false;
        for (let i = 0, j = verts.length - 1; i < verts.length; j = i++) {
          const xi = verts[i].x;
          const yi = verts[i].y;
          const xj = verts[j].x;
          const yj = verts[j].y;
          const intersect = yi > pt.y !== yj > pt.y && pt.x < ((xj - xi) * (pt.y - yi)) / (yj - yi) + xi;
          if (intersect) inside = !inside;
        }
        if (inside) return true;
      }
      return false;
    }
    if (obj.shapeType === 'circle') {
      const d = distance(pt, { x: box.centerX, y: box.centerY });
      const r = (box.width) / 2;
      return obj.fill?.enabled ? d <= r : Math.abs(d - r) <= tolerance;
    }
    if ((obj.shapeType as any) === 'triangle') {
      const v1 = { x: box.centerX, y: box.minY };
      const v2 = { x: box.maxX, y: box.maxY };
      const v3 = { x: box.minX, y: box.maxY };
      const d1 = pointToSegmentDistance(pt, v1, v2);
      const d2 = pointToSegmentDistance(pt, v2, v3);
      const d3 = pointToSegmentDistance(pt, v3, v1);
      return Math.min(d1, d2, d3) <= tolerance;
    }
    if (obj.shapeType === 'line') {
      const x2 = obj.params.x2 ?? obj.transform.x + 100;
      const y2 = obj.params.y2 ?? obj.transform.y + 100;
      return pointToSegmentDistance(pt, { x: obj.transform.x, y: obj.transform.y }, { x: x2, y: y2 }) <= tolerance;
    }
  }

  if (obj.type === 'image_overlay' || obj.type === 'text') {
    return pt.x >= box.minX && pt.x <= box.maxX && pt.y >= box.minY && pt.y <= box.maxY;
  }

  return true;
}

export function pointToSegmentDistance(p: Vector2D, s1: Vector2D, s2: Vector2D): number {
  const l2 = (s2.x - s1.x) ** 2 + (s2.y - s1.y) ** 2;
  if (l2 === 0) return distance(p, s1);
  let t = ((p.x - s1.x) * (s2.x - s1.x) + (p.y - s1.y) * (s2.y - s1.y)) / l2;
  t = Math.max(0, Math.min(1, t));
  return distance(p, { x: s1.x + t * (s2.x - s1.x), y: s1.y + t * (s2.y - s1.y) });
}

// -----------------------------------------------------------------------------
// Sketch-to-Geometry Recognizer (AI/Mathematical Pattern Matcher)
// -----------------------------------------------------------------------------

export function recognizeSketch(strokePoints: PathPoint[]): SketchRecognitionResult {
  if (strokePoints.length < 8) {
    return { recognized: false, type: 'segment', confidence: 0, description: 'Nét vẽ quá ngắn' };
  }

  const pts: Vector2D[] = strokePoints.map((p) => ({ x: p.x, y: p.y }));
  const start = pts[0];
  const end = pts[pts.length - 1];
  const directDist = distance(start, end);

  // Compute total path length and bounding dimensions
  let totalLength = 0;
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (i < pts.length - 1) {
      totalLength += distance(p, pts[i + 1]);
    }
  }
  const w = Math.max(1, maxX - minX);
  const h = Math.max(1, maxY - minY);

  const isClosed =
    pts.length > 8 &&
    (directDist < Math.max(36, Math.hypot(w, h) * 0.2) || directDist / Math.max(1, totalLength) < 0.14);

  // Compute max perpendicular deviation from chord start->end
  let maxChordDev = 0;
  if (directDist > 1e-3) {
    const ux = (end.x - start.x) / directDist;
    const uy = (end.y - start.y) / directDist;
    for (let i = 1; i < pts.length - 1; i++) {
      const dev = Math.abs((pts[i].x - start.x) * uy - (pts[i].y - start.y) * ux);
      if (dev > maxChordDev) maxChordDev = dev;
    }
  }

  // 1. Check Straight Line Segment (avoids flattening intentional shallow V-bends)
  if (
    !isClosed &&
    directDist > 18 &&
    directDist / Math.max(1, totalLength) > 0.84 &&
    maxChordDev < Math.max(11, directDist * 0.08)
  ) {
    return {
      recognized: true,
      type: 'segment',
      confidence: Math.min(1.0, directDist / totalLength),
      description: `Đoạn thẳng (${Math.round(directDist)} px)`,
    };
  }

  // 2. Closed Shape Recognition
  if (isClosed) {
    // Check Circle: Centroid to all points radius deviation
    let cx = 0;
    let cy = 0;
    pts.forEach((p) => {
      cx += p.x;
      cy += p.y;
    });
    cx /= pts.length;
    cy /= pts.length;
    const center = { x: cx, y: cy };

    const radii = pts.map((p) => distance(p, center));
    const avgRadius = radii.reduce((a, b) => a + b, 0) / radii.length;
    const variance = radii.reduce((sum, r) => sum + (r - avgRadius) ** 2, 0) / radii.length;
    const stdDev = Math.sqrt(variance);

    // If radius coefficient of variation < 0.14 and aspect roughly round -> Circle!
    if (avgRadius > 14 && stdDev / avgRadius < 0.14 && Math.abs(w - h) < Math.max(w, h) * 0.35) {
      return {
        recognized: true,
        type: 'circle',
        confidence: Math.max(0.7, 1 - stdDev / avgRadius),
        description: `Đường tròn tâm O(${Math.round(cx)}, ${Math.round(cy)}), bán kính R=${Math.round(avgRadius)}`,
      };
    }

    // Split closed loop at farthest point from start so Douglas-Peucker does not collapse
    let farIdx = 1;
    let maxDistFromStart = -1;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = distance(pts[0], pts[i]);
      if (d > maxDistFromStart) {
        maxDistFromStart = d;
        farIdx = i;
      }
    }

    const eps = Math.max(10, Math.min(24, Math.hypot(w, h) * 0.045));
    const half1 = douglasPeucker(pts.slice(0, farIdx + 1), eps);
    const half2 = douglasPeucker(pts.slice(farIdx), eps);
    const rawLoop = [...half1.slice(0, -1), ...half2.slice(0, -1)];

    // Deduplicate close vertices
    const deduped: Vector2D[] = [];
    for (const p of rawLoop) {
      if (deduped.length === 0 || distance(deduped[deduped.length - 1], p) > 20) {
        deduped.push(p);
      }
    }
    if (deduped.length > 2 && distance(deduped[0], deduped[deduped.length - 1]) < 22) {
      deduped.pop();
    }

    // Remove nearly-collinear intermediate vertices around closed loop
    const vertices: Vector2D[] = [];
    for (let i = 0; i < deduped.length; i++) {
      const prev = deduped[(i - 1 + deduped.length) % deduped.length];
      const curr = deduped[i];
      const next = deduped[(i + 1) % deduped.length];
      const v1x = curr.x - prev.x;
      const v1y = curr.y - prev.y;
      const v2x = next.x - curr.x;
      const v2y = next.y - curr.y;
      const l1 = Math.hypot(v1x, v1y);
      const l2 = Math.hypot(v2x, v2y);
      if (l1 > 1e-3 && l2 > 1e-3) {
        const cosA = (v1x * v2x + v1y * v2y) / (l1 * l2);
        if (cosA > 0.975 && deduped.length > 3) continue;
      }
      vertices.push(curr);
    }

    if (vertices.length === 3) {
      return {
        recognized: true,
        type: 'triangle',
        confidence: 0.9,
        detectedVertices: vertices,
        description: 'Tam giác (3 đỉnh A, B, C)',
      };
    }

    if (vertices.length === 4) {
      let axisAlignedEdges = 0;
      for (let i = 0; i < 4; i++) {
        const a = vertices[i];
        const b = vertices[(i + 1) % 4];
        const dx = Math.abs(b.x - a.x);
        const dy = Math.abs(b.y - a.y);
        const len = Math.hypot(dx, dy) || 1;
        if (dx / len < 0.2 || dy / len < 0.2) axisAlignedEdges++;
      }

      if (axisAlignedEdges === 4) {
        return {
          recognized: true,
          type: 'rect',
          confidence: 0.88,
          detectedVertices: vertices,
          description: 'Hình chữ nhật',
        };
      }

      return {
        recognized: true,
        type: 'polygon',
        confidence: 0.88,
        detectedVertices: vertices,
        description: 'Hình bình hành / Tứ giác (4 đỉnh)',
      };
    }

    if (vertices.length >= 5 && vertices.length <= 8) {
      return {
        recognized: true,
        type: 'polygon',
        confidence: 0.84,
        detectedVertices: vertices,
        description: `Đa giác ${vertices.length} cạnh`,
      };
    }
  }

  return { recognized: false, type: 'polygon', confidence: 0, description: 'Nét tự do' };
}
