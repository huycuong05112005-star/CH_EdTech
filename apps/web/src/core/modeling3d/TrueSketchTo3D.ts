// ==============================================================================
// CH EdTech — True Sketch-to-3D Geometry Reconstruction Engine
// Transforms user's exact hand-drawn 2D vertices, polygons, circles & planes into
// authentic 3D Polyhedrons faithfully preserving shape, slant, N-gons & dashed edges.
// ==============================================================================

import { Polyhedron } from '@ch-edtech/geometry-core';
import { AnyDrawingObject, Vector2D } from '../drawing/types';

export interface ExtractedVertex {
  id: string;
  label: string;
  x: number; // 2D canvas coordinates
  y: number;
  role?: 'apex' | 'base' | 'top_base' | 'base_interior' | 'edge_point' | 'auxiliary';
  edgeParentIds?: [string, string];
  edgeRatio?: number;
}

export interface ExtractedSegment {
  id: string;
  v1Id: string;
  v2Id: string;
  dashed: boolean;
  color?: string;
  label?: string;
}

export interface ExtractedSketchGeometry {
  vertices: ExtractedVertex[];
  segments: ExtractedSegment[];
  shapeName: string;
  detectedType: 'prism' | 'pyramid' | 'plane' | 'cuboid' | 'custom_polygon';
  isPrism?: boolean;
  isPlane?: boolean;
  isPyramid?: boolean;
  isCircle?: boolean;
  slantOffset?: { dx: number; dy: number };
  topBaseVertices?: ExtractedVertex[];
  bottomBaseVertices?: ExtractedVertex[];
  apexVertex?: ExtractedVertex;
  baseVertices: ExtractedVertex[];
  auxiliaryVertices: ExtractedVertex[];
  isClosedPolygon: boolean;
  centroid: { x: number; y: number };
  rawExtraSegments?: Array<{ p1: Vector2D; p2: Vector2D; dashed: boolean; color: string }>;
}

const ALPHABET = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'P', 'Q'];

/**
 * Polyline simplification via Ramer-Douglas-Peucker algorithm.
 * Extracts actual corner points from freehand strokes.
 */
function simplifyPolyline(points: Vector2D[], tolerance = 12): Vector2D[] {
  if (points.length <= 2) return points;

  const p1 = points[0];
  const p2 = points[points.length - 1];
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const lenSq = dx * dx + dy * dy;

  let maxDist = 0;
  let index = 0;

  for (let i = 1; i < points.length - 1; i++) {
    const p = points[i];
    let dist = 0;
    if (lenSq === 0) {
      dist = Math.hypot(p.x - p1.x, p.y - p1.y);
    } else {
      const t = Math.max(0, Math.min(1, ((p.x - p1.x) * dx + (p.y - p1.y) * dy) / lenSq));
      const projX = p1.x + t * dx;
      const projY = p1.y + t * dy;
      dist = Math.hypot(p.x - projX, p.y - projY);
    }
    if (dist > maxDist) {
      maxDist = dist;
      index = i;
    }
  }

  if (maxDist > tolerance) {
    const left = simplifyPolyline(points.slice(0, index + 1), tolerance);
    const right = simplifyPolyline(points.slice(index), tolerance);
    return left.slice(0, left.length - 1).concat(right);
  } else {
    return [p1, p2];
  }
}

/**
 * Extracts exact 2D vertices, topological layers, slant, and auxiliary segments from user drawing.
 */
export function extractSketchGeometry(objects: AnyDrawingObject[]): ExtractedSketchGeometry {
  if (!objects || objects.length === 0) {
    const basePts: ExtractedVertex[] = [
      { id: 'pt_A', label: 'A', x: 450, y: 500, role: 'base' },
      { id: 'pt_B', label: 'B', x: 750, y: 500, role: 'base' },
      { id: 'pt_C', label: 'C', x: 600, y: 580, role: 'base' },
    ];
    const topPts: ExtractedVertex[] = [
      { id: "pt_A'", label: "A'", x: 450, y: 220, role: 'top_base' },
      { id: "pt_B'", label: "B'", x: 750, y: 220, role: 'top_base' },
      { id: "pt_C'", label: "C'", x: 600, y: 300, role: 'top_base' },
    ];

    return {
      vertices: [...basePts, ...topPts],
      segments: [
        { id: 'seg_AB', v1Id: 'A', v2Id: 'B', dashed: true },
        { id: 'seg_BC', v1Id: 'B', v2Id: 'C', dashed: false },
        { id: 'seg_CA', v1Id: 'C', v2Id: 'A', dashed: false },
        { id: 'seg_AA1', v1Id: 'A', v2Id: "A'", dashed: true },
        { id: 'seg_BB1', v1Id: 'B', v2Id: "B'", dashed: false },
        { id: 'seg_CC1', v1Id: 'C', v2Id: "C'", dashed: false },
        { id: 'seg_A1B1', v1Id: "A'", v2Id: "B'", dashed: false },
        { id: 'seg_B1C1', v1Id: "B'", v2Id: "C'", dashed: false },
        { id: 'seg_C1A1', v1Id: "C'", v2Id: "A'", dashed: false },
      ],
      shapeName: "Hình lăng trụ đứng tam giác ABC.A'B'C'",
      detectedType: 'prism',
      isPrism: true,
      topBaseVertices: topPts,
      bottomBaseVertices: basePts,
      baseVertices: basePts,
      auxiliaryVertices: [],
      isClosedPolygon: true,
      centroid: { x: 600, y: 520 },
    };
  }

  interface RawLine {
    p1: Vector2D;
    p2: Vector2D;
    dashed: boolean;
    color: string;
  }
  const rawLines: RawLine[] = [];
  const textLabels: Array<{ text: string; x: number; y: number }> = [];
  let explicitPlaneDetected = false;
  let explicitPlaneVerts: Vector2D[] = [];
  let singleClosedShapeVerts: Vector2D[] = [];
  let isCircleShape = false;
  let shapeCount = 0;
  let lineOrStrokeCount = 0;

  objects.forEach((obj) => {
    if (obj.type === 'shape' && obj.shapeType === 'line') {
      lineOrStrokeCount++;
      const p1 = { x: obj.transform.x, y: obj.transform.y };
      const p2 = { x: obj.params.x2 ?? obj.transform.x + 50, y: obj.params.y2 ?? obj.transform.y + 50 };
      const isDashed =
        obj.strokePattern === 'dashed' ||
        (obj.stroke?.dashArray && obj.stroke.dashArray.length > 0) ||
        (obj.params as any).dashed === true;
      rawLines.push({ p1, p2, dashed: isDashed, color: obj.stroke?.color || '#0284c7' });
    } else if (obj.type === 'shape' && obj.shapeType === 'rect') {
      shapeCount++;
      const x = obj.transform.x;
      const y = obj.transform.y;
      const w = Math.max(20, obj.params.width || 100);
      const h = Math.max(20, obj.params.height || 80);
      const verts: Vector2D[] = [
        { x, y },
        { x: x + w, y },
        { x: x + w, y: y + h },
        { x, y: y + h },
      ];
      singleClosedShapeVerts = verts;
      for (let i = 0; i < verts.length; i++) {
        rawLines.push({
          p1: verts[i],
          p2: verts[(i + 1) % verts.length],
          dashed: false,
          color: obj.stroke?.color || '#0284c7',
        });
      }
    } else if (obj.type === 'shape' && obj.shapeType === 'circle') {
      shapeCount++;
      isCircleShape = true;
      const cx = obj.transform.x;
      const cy = obj.transform.y;
      const r = Math.max(15, obj.params.radius || 60);
      const segs = 16;
      const verts: Vector2D[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        verts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
      }
      singleClosedShapeVerts = verts;
      for (let i = 0; i < verts.length; i++) {
        rawLines.push({
          p1: verts[i],
          p2: verts[(i + 1) % verts.length],
          dashed: false,
          color: obj.stroke?.color || '#0284c7',
        });
      }
    } else if (obj.type === 'shape' && (obj.shapeType === 'polygon' || (obj.shapeType as any) === 'triangle')) {
      shapeCount++;
      const p = obj.params;
      let polyVerts: Vector2D[] = [];
      if ((p as any).vertices && Array.isArray((p as any).vertices)) {
        polyVerts = (p as any).vertices;
      }
      if (polyVerts.length >= 3) {
        singleClosedShapeVerts = polyVerts;
      }
      for (let i = 0; i < polyVerts.length; i++) {
        const p1 = polyVerts[i];
        const p2 = polyVerts[(i + 1) % polyVerts.length];
        rawLines.push({ p1, p2, dashed: false, color: obj.stroke?.color || '#0284c7' });
      }
      if (obj.name?.toLowerCase().includes('mặt phẳng') || obj.name?.includes('(P)')) {
        explicitPlaneDetected = true;
        if (polyVerts.length >= 3) explicitPlaneVerts = polyVerts;
      }
    } else if (obj.type === 'freehand_stroke') {
      lineOrStrokeCount++;
      const pts = obj.smoothedPoints || obj.rawPoints;
      if (pts.length >= 2) {
        const simplified = simplifyPolyline(pts, 12);
        const isDashed =
          obj.strokePattern === 'dashed' ||
          (obj.stroke?.dashArray && obj.stroke.dashArray.length > 0);
        for (let i = 0; i < simplified.length - 1; i++) {
          const pA = simplified[i];
          const pB = simplified[i + 1];
          if (Math.hypot(pA.x - pB.x, pA.y - pB.y) > 10) {
            rawLines.push({
              p1: { x: pA.x, y: pA.y },
              p2: { x: pB.x, y: pB.y },
              dashed: !!isDashed,
              color: obj.stroke?.color || '#0284c7',
            });
          }
        }
      }
    } else if (obj.type === 'text') {
      const txt = (obj as any).text?.trim().toUpperCase() || '';
      textLabels.push({
        text: txt,
        x: obj.transform.x,
        y: obj.transform.y,
      });
      if (txt.includes('(P)') || txt.includes('(Q)')) {
        explicitPlaneDetected = true;
      }
    }
  });

  // -------------------------------------------------------------------------
  // FAST PATH 1: Explicit Plane (P) with user-drawn lines
  // -------------------------------------------------------------------------
  if (explicitPlaneDetected && explicitPlaneVerts && explicitPlaneVerts.length >= 4) {
    const planeCentroid = {
      x: explicitPlaneVerts.reduce((s, v) => s + v.x, 0) / explicitPlaneVerts.length,
      y: explicitPlaneVerts.reduce((s, v) => s + v.y, 0) / explicitPlaneVerts.length,
    };
    const baseVertices: ExtractedVertex[] = explicitPlaneVerts.slice(0, 4).map((pt, idx) => ({
      id: `pt_P${idx + 1}`,
      label: `P${idx + 1}`,
      x: pt.x,
      y: pt.y,
      role: 'base' as const,
    }));

    // Collect non-plane lines drawn by the user (e.g. piercing line, perpendicular, projection)
    const planeEdgeSet = new Set<string>();
    for (let i = 0; i < explicitPlaneVerts.length; i++) {
      const a = explicitPlaneVerts[i];
      const b = explicitPlaneVerts[(i + 1) % explicitPlaneVerts.length];
      planeEdgeSet.add(`${Math.round(a.x)},${Math.round(a.y)}-${Math.round(b.x)},${Math.round(b.y)}`);
    }
    const extraLines = rawLines.filter((l) => {
      const k1 = `${Math.round(l.p1.x)},${Math.round(l.p1.y)}-${Math.round(l.p2.x)},${Math.round(l.p2.y)}`;
      const k2 = `${Math.round(l.p2.x)},${Math.round(l.p2.y)}-${Math.round(l.p1.x)},${Math.round(l.p1.y)}`;
      return !planeEdgeSet.has(k1) && !planeEdgeSet.has(k2);
    });

    return {
      vertices: baseVertices,
      segments: [],
      shapeName: 'Mặt phẳng (P) & Hệ đường thẳng theo nét vẽ',
      detectedType: 'plane',
      isPlane: true,
      baseVertices,
      auxiliaryVertices: [],
      isClosedPolygon: true,
      centroid: planeCentroid,
      rawExtraSegments: extraLines,
    };
  }

  // -------------------------------------------------------------------------
  // FAST PATH 2: Single 2D Closed Profile (Polygon, Rect, Triangle, Circle)
  // Extrude the EXACT 2D profile (N vertices, exact shape) instead of splitting!
  // -------------------------------------------------------------------------
  if (shapeCount === 1 && lineOrStrokeCount === 0 && singleClosedShapeVerts && singleClosedShapeVerts.length >= 3) {
    const centroid = {
      x: singleClosedShapeVerts.reduce((acc, p) => acc + p.x, 0) / singleClosedShapeVerts.length,
      y: singleClosedShapeVerts.reduce((acc, p) => acc + p.y, 0) / singleClosedShapeVerts.length,
    };
    const baseVertices: ExtractedVertex[] = singleClosedShapeVerts.map((pt, idx) => ({
      id: `pt_${isCircleShape ? `C${idx}` : ALPHABET[idx] || `V${idx + 1}`}`,
      label: isCircleShape ? `C${idx}` : ALPHABET[idx] || `V${idx + 1}`,
      x: pt.x,
      y: pt.y,
      role: 'base' as const,
    }));

    const shapeName = isCircleShape
      ? 'Hình trụ / Hình nón tròn xoay (từ Đường tròn)'
      : `Khối đa diện đáy ${baseVertices.length} cạnh (${baseVertices.map((v) => v.label).join('')})`;

    return {
      vertices: baseVertices,
      segments: [],
      shapeName,
      detectedType: 'prism',
      isPrism: true,
      isCircle: isCircleShape,
      baseVertices,
      auxiliaryVertices: [],
      isClosedPolygon: true,
      centroid,
    };
  }

  // -------------------------------------------------------------------------
  // GENERAL 3D PERSPECTIVE SKETCH ANALYZER (Prisms, Oblique Prisms, Pyramids)
  // -------------------------------------------------------------------------
  interface Pillar {
    top: Vector2D;
    bottom: Vector2D;
    isDashed: boolean;
    color: string;
  }
  const pillars: Pillar[] = [];
  rawLines.forEach((l) => {
    const dy = Math.abs(l.p1.y - l.p2.y);
    const dx = Math.abs(l.p1.x - l.p2.x);
    if (dy > 40 && dy > dx * 0.7) {
      const topPt = l.p1.y < l.p2.y ? l.p1 : l.p2;
      const botPt = l.p1.y < l.p2.y ? l.p2 : l.p1;
      pillars.push({ top: topPt, bottom: botPt, isDashed: l.dashed, color: l.color });
    }
  });

  const clusterRadius = 32;
  const topPillarClusters: Vector2D[] = [];
  pillars.forEach((p) => {
    const match = topPillarClusters.find((c) => Math.hypot(c.x - p.top.x, c.y - p.top.y) < clusterRadius);
    if (!match) topPillarClusters.push({ x: p.top.x, y: p.top.y });
  });

  const botPillarClusters: Vector2D[] = [];
  pillars.forEach((p) => {
    const match = botPillarClusters.find((c) => Math.hypot(c.x - p.bottom.x, c.y - p.bottom.y) < clusterRadius);
    if (!match) botPillarClusters.push({ x: p.bottom.x, y: p.bottom.y });
  });

  let maxTopSpread = 0;
  for (let i = 0; i < topPillarClusters.length; i++) {
    for (let j = i + 1; j < topPillarClusters.length; j++) {
      const d = Math.hypot(topPillarClusters[i].x - topPillarClusters[j].x, topPillarClusters[i].y - topPillarClusters[j].y);
      if (d > maxTopSpread) maxTopSpread = d;
    }
  }

  const uniquePoints: Vector2D[] = [];
  rawLines.forEach((l) => {
    [l.p1, l.p2].forEach((pt) => {
      const match = uniquePoints.find((u) => Math.hypot(u.x - pt.x, u.y - pt.y) < 24);
      if (!match) uniquePoints.push({ x: pt.x, y: pt.y });
    });
  });

  if (uniquePoints.length < 3) {
    return extractSketchGeometry([]);
  }

  const minY = Math.min(...uniquePoints.map((p) => p.y));
  const maxY = Math.max(...uniquePoints.map((p) => p.y));
  const minX = Math.min(...uniquePoints.map((p) => p.x));
  const maxX = Math.max(...uniquePoints.map((p) => p.x));
  const heightSpan = Math.max(1, maxY - minY);
  const widthSpan = Math.max(1, maxX - minX);

  const isPrismTopology =
    topPillarClusters.length >= 2 &&
    botPillarClusters.length >= 2 &&
    maxTopSpread > 35;

  const isPyramidTopology =
    !isPrismTopology &&
    (topPillarClusters.length === 1 || (topPillarClusters.length === 2 && maxTopSpread < 30)) &&
    botPillarClusters.length >= 3;

  const isPlaneTopology =
    explicitPlaneDetected ||
    (!isPrismTopology && !isPyramidTopology && uniquePoints.length >= 4 && uniquePoints.length <= 10 && widthSpan > heightSpan * 1.3 && pillars.length <= 1);

  let detectedType: 'prism' | 'pyramid' | 'plane' | 'cuboid' | 'custom_polygon' = 'prism';
  if (isPlaneTopology) {
    detectedType = 'plane';
  } else if (isPrismTopology) {
    const pillarCount = Math.max(topPillarClusters.length, botPillarClusters.length);
    detectedType = pillarCount >= 4 ? 'cuboid' : 'prism';
  } else if (isPyramidTopology) {
    detectedType = 'pyramid';
  } else {
    detectedType = 'prism';
  }

  const extractedVerts: ExtractedVertex[] = [];
  let baseVertices: ExtractedVertex[] = [];
  let topBaseVertices: ExtractedVertex[] = [];
  let apexVertex: ExtractedVertex | undefined = undefined;
  const auxiliaryVertices: ExtractedVertex[] = [];
  let slantOffset = { dx: 0, dy: 0 };

  if (detectedType === 'prism' || detectedType === 'cuboid') {
    let bottomPts = [...botPillarClusters];
    if (bottomPts.length < 3) {
      const midY = minY + heightSpan * 0.45;
      bottomPts = uniquePoints.filter((p) => p.y >= midY);
    }
    const botCentroid = {
      x: bottomPts.reduce((acc, p) => acc + p.x, 0) / Math.max(1, bottomPts.length),
      y: bottomPts.reduce((acc, p) => acc + p.y, 0) / Math.max(1, bottomPts.length),
    };
    bottomPts.sort((a, b) => Math.atan2(a.y - botCentroid.y, a.x - botCentroid.x) - Math.atan2(b.y - botCentroid.y, b.x - botCentroid.x));

    let topPts = [...topPillarClusters];
    if (topPts.length < 3) {
      const midY = minY + heightSpan * 0.45;
      topPts = uniquePoints.filter((p) => p.y < midY);
    }
    const topCentroid = {
      x: topPts.reduce((acc, p) => acc + p.x, 0) / Math.max(1, topPts.length),
      y: topPts.reduce((acc, p) => acc + p.y, 0) / Math.max(1, topPts.length),
    };
    topPts.sort((a, b) => Math.atan2(a.y - topCentroid.y, a.x - topCentroid.x) - Math.atan2(b.y - topCentroid.y, b.x - topCentroid.x));

    // Preserve slant for oblique prisms
    slantOffset = {
      dx: topCentroid.x - botCentroid.x,
      dy: topCentroid.y - botCentroid.y,
    };

    const count = Math.max(3, Math.min(bottomPts.length, topPts.length));
    bottomPts = bottomPts.slice(0, count);
    topPts = topPts.slice(0, count);

    baseVertices = bottomPts.map((pt, idx) => {
      const lbl = ALPHABET[idx] || `A${idx + 1}`;
      return { id: `pt_${lbl}`, label: lbl, x: pt.x, y: pt.y, role: 'base' as const };
    });

    topBaseVertices = topPts.map((pt, idx) => {
      const baseLbl = baseVertices[idx]?.label || ALPHABET[idx];
      const lbl = `${baseLbl}'`;
      return { id: `pt_${lbl}`, label: lbl, x: pt.x, y: pt.y, role: 'top_base' as const };
    });

    extractedVerts.push(...baseVertices, ...topBaseVertices);
  } else if (detectedType === 'plane') {
    const planeCentroid = {
      x: uniquePoints.reduce((s, p) => s + p.x, 0) / uniquePoints.length,
      y: uniquePoints.reduce((s, p) => s + p.y, 0) / uniquePoints.length,
    };
    // Sort 4 outer corners counter-clockwise for the plane
    const sortedOuter = [...uniquePoints]
      .sort((a, b) => Math.hypot(b.x - planeCentroid.x, b.y - planeCentroid.y) - Math.hypot(a.x - planeCentroid.x, a.y - planeCentroid.y))
      .slice(0, 4)
      .sort((a, b) => Math.atan2(a.y - planeCentroid.y, a.x - planeCentroid.x) - Math.atan2(b.y - planeCentroid.y, b.x - planeCentroid.x));

    baseVertices = sortedOuter.map((pt, idx) => ({
      id: `pt_P${idx + 1}`,
      label: `P${idx + 1}`,
      x: pt.x,
      y: pt.y,
      role: 'base' as const,
    }));
    extractedVerts.push(...baseVertices);
  } else {
    // PYRAMID: Single apex S
    const apexPt = topPillarClusters[0] || uniquePoints.reduce((lowest, p) => (p.y < lowest.y ? p : lowest), uniquePoints[0]);
    apexVertex = {
      id: 'pt_S',
      label: 'S',
      x: apexPt.x,
      y: apexPt.y,
      role: 'apex' as const,
    };
    extractedVerts.push(apexVertex);

    let basePts = botPillarClusters.length >= 3 ? botPillarClusters : uniquePoints.filter((p) => p !== apexPt);
    const botCentroid = {
      x: basePts.reduce((acc, p) => acc + p.x, 0) / Math.max(1, basePts.length),
      y: basePts.reduce((acc, p) => acc + p.y, 0) / Math.max(1, basePts.length),
    };
    basePts.sort((a, b) => Math.atan2(a.y - botCentroid.y, a.x - botCentroid.x) - Math.atan2(b.y - botCentroid.y, b.x - botCentroid.x));

    baseVertices = basePts.map((pt, idx) => {
      const lbl = ALPHABET[idx] || `A${idx + 1}`;
      return { id: `pt_${lbl}`, label: lbl, x: pt.x, y: pt.y, role: 'base' as const };
    });
    extractedVerts.push(...baseVertices);
  }

  // Map raw lines to extracted vertex labels
  const extractedSegments: ExtractedSegment[] = [];
  const findClosestVert = (pt: Vector2D) => {
    let closest = extractedVerts[0];
    let minDist = Infinity;
    extractedVerts.forEach((ev) => {
      const d = Math.hypot(ev.x - pt.x, ev.y - pt.y);
      if (d < minDist) {
        minDist = d;
        closest = ev;
      }
    });
    return closest;
  };

  rawLines.forEach((l) => {
    const v1 = findClosestVert(l.p1);
    const v2 = findClosestVert(l.p2);
    if (v1 && v2 && v1.id !== v2.id) {
      const exists = extractedSegments.some(
        (es) => (es.v1Id === v1.label && es.v2Id === v2.label) || (es.v1Id === v2.label && es.v2Id === v1.label)
      );
      if (!exists) {
        extractedSegments.push({
          id: `seg_${v1.label}${v2.label}`,
          v1Id: v1.label,
          v2Id: v2.label,
          dashed: l.dashed,
          color: l.color,
          label: `${v1.label}${v2.label}`,
        });
      }
    }
  });

  const baseLabels = baseVertices.map((v) => v.label).join('');
  let shapeName = '';
  if (detectedType === 'prism' || detectedType === 'cuboid') {
    const isOblique = Math.abs(slantOffset.dx) > 40;
    const prefix = baseVertices.length === 4 ? 'Hình lăng trụ tứ giác' : `Hình lăng trụ ${isOblique ? 'xiên' : 'đứng'}`;
    shapeName = `${prefix} ${baseLabels}.${baseLabels.split('').map((l) => l + "'").join('')}`;
  } else if (detectedType === 'plane') {
    shapeName = 'Mặt phẳng (P) & Đường thẳng theo nét vẽ';
  } else {
    shapeName = `Hình chóp S.${baseLabels}`;
  }

  const overallCentroid = {
    x: baseVertices.reduce((acc, p) => acc + p.x, 0) / Math.max(1, baseVertices.length),
    y: baseVertices.reduce((acc, p) => acc + p.y, 0) / Math.max(1, baseVertices.length),
  };

  return {
    vertices: extractedVerts,
    segments: extractedSegments,
    shapeName,
    detectedType,
    isPrism: detectedType === 'prism' || detectedType === 'cuboid',
    isPlane: detectedType === 'plane',
    isPyramid: detectedType === 'pyramid',
    isCircle: isCircleShape,
    slantOffset,
    topBaseVertices,
    bottomBaseVertices: baseVertices,
    apexVertex,
    baseVertices,
    auxiliaryVertices,
    isClosedPolygon: true,
    centroid: overallCentroid,
    rawExtraSegments: rawLines,
  };
}

/**
 * Builds an authentic 3D Polyhedron faithfully preserving the user's hand-drawn vertices,
 * proportions, oblique slant, N-gon base, custom plane + lines, and dashed line styles.
 */
export function buildCustomSolidFromVertices(
  geom: ExtractedSketchGeometry,
  solidType?: 'pyramid' | 'prism' | 'plane',
  height = 4.5
): Polyhedron {
  const effectiveType = solidType || geom.detectedType || (geom.isPrism ? 'prism' : geom.isPlane ? 'plane' : 'pyramid');
  const { segments, baseVertices, centroid, slantOffset, isCircle } = geom;

  let maxDist = 0;
  baseVertices.forEach((v) => {
    const d = Math.hypot(v.x - centroid.x, v.y - centroid.y);
    if (d > maxDist) maxDist = d;
  });
  const scale = 3.5 / Math.max(maxDist, 40);

  const polyId = `solid_${Date.now()}`;
  const baseLabels = baseVertices.map((v) => v.label).join('');
  const poly = new Polyhedron(polyId, geom.shapeName);

  // =========================================================================
  // CASE 1: PRISM / CUBOID / CYLINDER (Preserves exact N-gon base & slant!)
  // =========================================================================
  if (effectiveType === 'prism' || effectiveType === 'cuboid' || geom.isPrism) {
    const n = Math.max(3, baseVertices.length);
    const slantX = slantOffset && Math.abs(slantOffset.dx) > 40 ? Math.round(slantOffset.dx * scale * 100) / 100 : 0;

    baseVertices.forEach((v) => {
      const x3d = Math.round((v.x - centroid.x) * scale * 100) / 100;
      const z3d = Math.round((v.y - centroid.y) * scale * 100) / 100;
      poly.addVertex(v.label, v.label, x3d, 0, z3d);
    });

    baseVertices.forEach((bv) => {
      const topLabel = `${bv.label}'`;
      const x3d = Math.round(((bv.x - centroid.x) * scale + slantX) * 100) / 100;
      const z3d = Math.round((bv.y - centroid.y) * scale * 100) / 100;
      poly.addVertex(topLabel, topLabel, x3d, height, z3d);
    });

    const bottomIds = [...baseVertices.map((v) => v.label)].reverse();
    try {
      poly.addFace('face_bottom', isCircle ? 'Đáy dưới hình tròn' : `Đáy dưới (${baseLabels})`, bottomIds, '#3b82f6');
    } catch {}

    const topIds = baseVertices.map((v) => `${v.label}'`);
    try {
      poly.addFace('face_top', isCircle ? 'Đáy trên hình tròn' : `Đáy trên (${baseLabels.split('').map((l) => l + "'").join('')})`, topIds, '#06b6d4');
    } catch {}

    const faceColors = ['#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#38bdf8'];
    for (let i = 0; i < n; i++) {
      const b1 = baseVertices[i].label;
      const b2 = baseVertices[(i + 1) % n].label;
      const t1 = `${b1}'`;
      const t2 = `${b2}'`;
      try {
        poly.addFace(`face_side_${i}`, `Mặt bên (${b1}${b2}${b2}'${b1}')`, [b1, b2, t2, t1], faceColors[i % faceColors.length]);
      } catch {}
    }

    segments.forEach((seg) => {
      const edgeKey = seg.v1Id < seg.v2Id ? `${seg.v1Id}_${seg.v2Id}` : `${seg.v2Id}_${seg.v1Id}`;
      const existing = poly.edges.get(edgeKey);
      if (existing) {
        (existing as any).dashed = seg.dashed;
        if (seg.color) (existing as any).color = seg.color;
      }
    });

    return poly;
  }

  // =========================================================================
  // CASE 2: SPATIAL PLANE (P) + USER-DRAWN LINES (Faithful to user's drawing!)
  // =========================================================================
  if (effectiveType === 'plane' || geom.isPlane) {
    const planePts = baseVertices.length >= 4 ? baseVertices.slice(0, 4) : [
      { label: 'P1', x: centroid.x - 180, y: centroid.y - 70 },
      { label: 'P2', x: centroid.x + 200, y: centroid.y - 70 },
      { label: 'P3', x: centroid.x + 140, y: centroid.y + 85 },
      { label: 'P4', x: centroid.x - 240, y: centroid.y + 85 },
    ];

    // Sort counter-clockwise around centroid
    const sortedPlane = [...planePts].sort(
      (a, b) => Math.atan2(a.y - centroid.y, a.x - centroid.x) - Math.atan2(b.y - centroid.y, b.x - centroid.x)
    );

    sortedPlane.forEach((p, idx) => {
      const x3d = Math.round((p.x - centroid.x) * scale * 100) / 100;
      const z3d = Math.round((p.y - centroid.y) * scale * 100) / 100;
      poly.addVertex(`P${idx + 1}`, `P${idx + 1}`, x3d, 0, z3d);
    });

    try {
      poly.addFace('face_plane_P', 'Mặt phẳng (P)', ['P1', 'P4', 'P3', 'P2'], '#38bdf8');
    } catch {}

    const minPlaneY = Math.min(...sortedPlane.map((p) => p.y));
    const maxPlaneY = Math.max(...sortedPlane.map((p) => p.y));
    const planeSpanY = Math.max(30, maxPlaneY - minPlaneY);

    // Map every extra line drawn by the user onto 3D space!
    const extra = geom.rawExtraSegments || [];
    const ptLabels = ['M', 'N', 'A', 'B', 'H', 'I', 'K', 'Q'];
    let ptIdx = 0;

    const map2DToPlane3D = (pt: Vector2D): [number, number, number] => {
      const x3d = Math.round((pt.x - centroid.x) * scale * 100) / 100;
      let y3d = 0;
      if (pt.y < minPlaneY + 5) {
        y3d = Math.round(((minPlaneY + 5 - pt.y) / planeSpanY) * 3.5 * 100) / 100;
      } else if (pt.y > maxPlaneY + 5) {
        y3d = -Math.round(((pt.y - maxPlaneY - 5) / planeSpanY) * 2.5 * 100) / 100;
      }
      const clampedY = Math.max(minPlaneY, Math.min(maxPlaneY, pt.y));
      const z3d = Math.round((clampedY - centroid.y) * scale * 100) / 100;
      return [x3d, y3d, z3d];
    };

    extra.forEach((seg, idx) => {
      const l1 = ptLabels[ptIdx % ptLabels.length] + (ptIdx >= ptLabels.length ? Math.floor(ptIdx / ptLabels.length) : '');
      ptIdx++;
      const l2 = ptLabels[ptIdx % ptLabels.length] + (ptIdx >= ptLabels.length ? Math.floor(ptIdx / ptLabels.length) : '');
      ptIdx++;
      const c1 = map2DToPlane3D(seg.p1);
      const c2 = map2DToPlane3D(seg.p2);
      poly.addVertex(l1, l1, c1[0], c1[1], c1[2]);
      poly.addVertex(l2, l2, c2[0], c2[1], c2[2]);
      const key = `${l1}_${l2}_${idx}`;
      poly.edges.set(key, {
        id: key,
        v1Id: l1,
        v2Id: l2,
        faceIds: [],
        dashed: seg.dashed,
        color: seg.color || '#f59e0b',
      } as any);
    });

    return poly;
  }

  // =========================================================================
  // CASE 3: PYRAMID / CONE (Preserves exact N-gon base & apex offset!)
  // =========================================================================
  const apex = geom.apexVertex || { x: centroid.x, y: centroid.y - 180, label: 'S' };
  const apexId = apex.label || 'S';

  const perpBasePt = baseVertices.find((bv) => Math.abs(bv.x - apex.x) < 25);
  let apexX = Math.round((apex.x - centroid.x) * scale * 100) / 100;
  let apexZ = 0;
  if (perpBasePt) {
    apexX = Math.round((perpBasePt.x - centroid.x) * scale * 100) / 100;
    apexZ = Math.round((perpBasePt.y - centroid.y) * scale * 100) / 100;
  }

  poly.addVertex(apexId, apexId, apexX, height, apexZ);

  baseVertices.forEach((v) => {
    const x3d = Math.round((v.x - centroid.x) * scale * 100) / 100;
    const z3d = Math.round((v.y - centroid.y) * scale * 100) / 100;
    poly.addVertex(v.label, v.label, x3d, 0, z3d);
  });

  const baseVertexIds = [...baseVertices.map((v) => v.label)].reverse();
  try {
    poly.addFace('face_base', isCircle ? 'Đáy hình tròn' : `Mặt đáy (${baseLabels})`, baseVertexIds, '#0284c7');
  } catch {}

  const faceColors = ['#f59e0b', '#3b82f6', '#10b981', '#8b5cf6', '#ec4899', '#06b6d4'];
  const n = baseVertices.length;
  for (let i = 0; i < n; i++) {
    const vCurr = baseVertices[i].label;
    const vNext = baseVertices[(i + 1) % n].label;
    try {
      poly.addFace(
        `face_side_${i}`,
        `Mặt bên (S${vCurr}${vNext})`,
        [apexId, vCurr, vNext],
        faceColors[i % faceColors.length]
      );
    } catch {}
  }

  segments.forEach((seg) => {
    const v1Exists = poly.vertices.has(seg.v1Id);
    const v2Exists = poly.vertices.has(seg.v2Id);
    if (v1Exists && v2Exists) {
      const edgeKey = seg.v1Id < seg.v2Id ? `${seg.v1Id}_${seg.v2Id}` : `${seg.v2Id}_${seg.v1Id}`;
      const existing = poly.edges.get(edgeKey);
      if (existing) {
        (existing as any).dashed = seg.dashed;
        if (seg.color) (existing as any).color = seg.color;
      } else {
        poly.edges.set(edgeKey, {
          id: edgeKey,
          v1Id: seg.v1Id < seg.v2Id ? seg.v1Id : seg.v2Id,
          v2Id: seg.v1Id < seg.v2Id ? seg.v2Id : seg.v1Id,
          faceIds: [],
          dashed: seg.dashed,
          color: seg.color || (seg.dashed ? '#94a3b8' : '#0284c7'),
        } as any);
      }
    }
  });

  return poly;
}
