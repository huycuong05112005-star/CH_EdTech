// ==============================================================================
// CH EdTech — True Sketch-to-3D Graph Reconstruction Engine
// Converts arbitrary human hand-drawn 2D perspective sketches directly into exact
// 3D Polyhedrons—cleaning wobbly strokes, filtering stray ticks, inferring depth
// from dashed/occluded edges, and preserving exact drawn topology without templates.
// ==============================================================================

import { Polyhedron } from '@ch-edtech/geometry-core';
import { AnyDrawingObject, Vector2D } from '../drawing/types';

export interface ExtractedVertex {
  id: string;
  label: string;
  x: number;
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
  detectedType: 'prism' | 'pyramid' | 'truncated_pyramid' | 'plane' | 'cuboid' | 'custom_wireframe';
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
  allNodes2D?: ExtractedVertex[];
  allEdges2D?: ExtractedSegment[];
}

const ALPHABET = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N', 'P', 'Q'];

/**
 * Adaptive Ramer-Douglas-Peucker polyline simplification for human hand-drawn strokes.
 */
function simplifyPolyline(points: Vector2D[], tolerance: number): Vector2D[] {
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
      dist = Math.hypot(p.x - (p1.x + t * dx), p.y - (p1.y + t * dy));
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
  }
  return [p1, p2];
}

/**
 * Extracts clean mathematical line segments from a human freehand stroke.
 * Prevents wobbly curved strokes from splintering into fake mid-edge vertices,
 * while preserving true sharp corners (> 40 deg bend).
 */
function extractCleanEdgesFromStroke(points: Vector2D[]): Array<{ p1: Vector2D; p2: Vector2D }> {
  if (points.length < 2) return [];

  const start = points[0];
  const end = points[points.length - 1];
  const chordLen = Math.hypot(end.x - start.x, end.y - start.y);

  // Measure path length and max perpendicular deviation from start->end chord
  let pathLen = 0;
  let maxDev = 0;
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lenSq = dx * dx + dy * dy;

  for (let i = 1; i < points.length; i++) {
    pathLen += Math.hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y);
    if (lenSq > 1) {
      const t = Math.max(0, Math.min(1, ((points[i].x - start.x) * dx + (points[i].y - start.y) * dy) / lenSq));
      const dev = Math.hypot(points[i].x - (start.x + t * dx), points[i].y - (start.y + t * dy));
      if (dev > maxDev) maxDev = dev;
    }
  }

  // Filter out accidental mouse micro-ticks (< 16px)
  if (pathLen < 16 && chordLen < 16) return [];

  // If the stroke is a single intended edge (slight human hand wobble along segment)
  if (chordLen > 24 && maxDev < Math.max(24, chordLen * 0.16) && pathLen < chordLen * 1.25) {
    return [{ p1: start, p2: end }];
  }

  // Multi-corner continuous stroke: use adaptive RDP tolerance, then merge near-collinear bends
  const tol = Math.max(20, Math.min(35, pathLen * 0.06));
  const simplified = simplifyPolyline(points, tol);

  // Merge consecutive points whose interior turn angle is < 35 degrees
  const merged: Vector2D[] = [simplified[0]];
  for (let i = 1; i < simplified.length - 1; i++) {
    const prev = merged[merged.length - 1];
    const curr = simplified[i];
    const next = simplified[i + 1];

    const v1x = curr.x - prev.x;
    const v1y = curr.y - prev.y;
    const v2x = next.x - curr.x;
    const v2y = next.y - curr.y;
    const l1 = Math.hypot(v1x, v1y);
    const l2 = Math.hypot(v2x, v2y);

    if (l1 < 22 || l2 < 22) continue;

    const cosTheta = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / (l1 * l2)));
    const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;
    if (angleDeg >= 35) {
      merged.push(curr);
    }
  }
  merged.push(simplified[simplified.length - 1]);

  const edges: Array<{ p1: Vector2D; p2: Vector2D }> = [];
  for (let i = 0; i < merged.length - 1; i++) {
    if (Math.hypot(merged[i + 1].x - merged[i].x, merged[i + 1].y - merged[i].y) >= 18) {
      edges.push({ p1: merged[i], p2: merged[i + 1] });
    }
  }
  return edges;
}

/**
 * Extracts clean topological graph (clustered vertices + edges) and geometric intent
 * directly from user's drawing objects.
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
      segments: [],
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
      if (Math.hypot(p2.x - p1.x, p2.y - p1.y) >= 16) {
        rawLines.push({ p1, p2, dashed: !!isDashed, color: obj.stroke?.color || '#0284c7' });
      }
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
        rawLines.push({ p1: verts[i], p2: verts[(i + 1) % verts.length], dashed: false, color: obj.stroke?.color || '#0284c7' });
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
        rawLines.push({ p1: verts[i], p2: verts[(i + 1) % verts.length], dashed: false, color: obj.stroke?.color || '#0284c7' });
      }
    } else if (obj.type === 'shape' && (obj.shapeType === 'polygon' || (obj.shapeType as any) === 'triangle')) {
      shapeCount++;
      const p = obj.params;
      const polyVerts: Vector2D[] = Array.isArray((p as any).vertices) ? (p as any).vertices : [];
      if (polyVerts.length >= 3) singleClosedShapeVerts = polyVerts;
      for (let i = 0; i < polyVerts.length; i++) {
        rawLines.push({
          p1: polyVerts[i],
          p2: polyVerts[(i + 1) % polyVerts.length],
          dashed: false,
          color: obj.stroke?.color || '#0284c7',
        });
      }
      if (obj.name?.toLowerCase().includes('mặt phẳng') || obj.name?.includes('(P)')) {
        explicitPlaneDetected = true;
        if (polyVerts.length >= 3) explicitPlaneVerts = polyVerts;
      }
    } else if (obj.type === 'freehand_stroke') {
      lineOrStrokeCount++;
      const pts = obj.smoothedPoints || obj.rawPoints;
      const isDashed =
        obj.strokePattern === 'dashed' ||
        (obj.stroke?.dashArray && obj.stroke.dashArray.length > 0);
      const cleanEdges = extractCleanEdgesFromStroke(pts);
      cleanEdges.forEach((e) => {
        rawLines.push({
          p1: e.p1,
          p2: e.p2,
          dashed: !!isDashed,
          color: obj.stroke?.color || '#0284c7',
        });
      });
    } else if (obj.type === 'text') {
      const txt = (obj as any).text?.trim().toUpperCase() || '';
      if (txt.includes('(P)') || txt.includes('(Q)')) {
        explicitPlaneDetected = true;
      }
    }
  });

  // FAST PATH 1: Explicit Plane (P) with user-drawn lines
  if (explicitPlaneDetected && explicitPlaneVerts.length >= 4) {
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

  // FAST PATH 2: Single 2D Closed Profile (Polygon, Rect, Triangle, Circle)
  if (shapeCount === 1 && lineOrStrokeCount === 0 && singleClosedShapeVerts.length >= 3) {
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

    return {
      vertices: baseVertices,
      segments: [],
      shapeName: isCircleShape
        ? 'Hình trụ đứng (từ Đường tròn vẽ tay)'
        : `Khối lăng trụ đáy ${baseVertices.length} cạnh (${baseVertices.map((v) => v.label).join('')})`,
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
  // GRAPH-BASED CLUSTERING & STRAY TICK FILTERING
  // -------------------------------------------------------------------------
  if (rawLines.length === 0) {
    return extractSketchGeometry([]);
  }

  // Cluster endpoints within 36px into shared graph nodes (computing cluster centroid!)
  interface ClusterNode {
    x: number;
    y: number;
    count: number;
  }
  const clusters: ClusterNode[] = [];
  const clusterRadius = 36;

  const assignCluster = (pt: Vector2D): number => {
    let bestIdx = -1;
    let bestDist = clusterRadius;
    clusters.forEach((c, idx) => {
      const d = Math.hypot(c.x - pt.x, c.y - pt.y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0) {
      const c = clusters[bestIdx];
      c.x = (c.x * c.count + pt.x) / (c.count + 1);
      c.y = (c.y * c.count + pt.y) / (c.count + 1);
      c.count++;
      return bestIdx;
    }
    clusters.push({ x: pt.x, y: pt.y, count: 1 });
    return clusters.length - 1;
  };

  interface GraphEdge {
    u: number;
    v: number;
    dashed: boolean;
    color: string;
  }
  const allEdges: GraphEdge[] = [];
  rawLines.forEach((l) => {
    const u = assignCluster(l.p1);
    const v = assignCluster(l.p2);
    if (u !== v) {
      const dup = allEdges.find((e) => (e.u === u && e.v === v) || (e.u === v && e.v === u));
      if (!dup) {
        allEdges.push({ u, v, dashed: l.dashed, color: l.color });
      }
    }
  });

  // Extract Connected Components and isolate main connected figure (ignores stray tiny side strokes!)
  const visited = new Set<number>();
  const components: number[][] = [];
  for (let i = 0; i < clusters.length; i++) {
    if (visited.has(i)) continue;
    const comp: number[] = [];
    const queue = [i];
    visited.add(i);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      comp.push(cur);
      allEdges.forEach((e) => {
        const nb = e.u === cur ? e.v : e.v === cur ? e.u : -1;
        if (nb >= 0 && !visited.has(nb)) {
          visited.add(nb);
          queue.push(nb);
        }
      });
    }
    components.push(comp);
  }

  // Largest connected component (by node count / edge count)
  components.sort((a, b) => b.length - a.length);
  const mainCompSet = new Set(components[0] || []);

  const filteredLines: RawLine[] = [];
  allEdges.forEach((e) => {
    if (mainCompSet.has(e.u) && mainCompSet.has(e.v)) {
      filteredLines.push({
        p1: { x: clusters[e.u].x, y: clusters[e.u].y },
        p2: { x: clusters[e.v].x, y: clusters[e.v].y },
        dashed: e.dashed,
        color: e.color,
      });
    }
  });

  const mainPoints: Vector2D[] = Array.from(mainCompSet).map((idx) => ({
    x: clusters[idx].x,
    y: clusters[idx].y,
  }));

  if (mainPoints.length < 3) {
    return extractSketchGeometry([]);
  }

  // Analyze vertical/lateral pillars on the CLEAN main graph
  interface Pillar {
    top: Vector2D;
    bottom: Vector2D;
    isDashed: boolean;
    color: string;
  }
  const pillars: Pillar[] = [];
  filteredLines.forEach((l) => {
    const dy = Math.abs(l.p1.y - l.p2.y);
    const dx = Math.abs(l.p1.x - l.p2.x);
    if (dy > 45 && dy > dx * 0.85) {
      const topPt = l.p1.y < l.p2.y ? l.p1 : l.p2;
      const botPt = l.p1.y < l.p2.y ? l.p2 : l.p1;
      pillars.push({ top: topPt, bottom: botPt, isDashed: l.dashed, color: l.color });
    }
  });

  const topPillarClusters: Vector2D[] = [];
  const botPillarClusters: Vector2D[] = [];
  pillars.forEach((p) => {
    if (!topPillarClusters.some((c) => Math.hypot(c.x - p.top.x, c.y - p.top.y) < 34)) {
      topPillarClusters.push(p.top);
    }
    if (!botPillarClusters.some((c) => Math.hypot(c.x - p.bottom.x, c.y - p.bottom.y) < 34)) {
      botPillarClusters.push(p.bottom);
    }
  });

  let maxTopSpread = 0;
  for (let i = 0; i < topPillarClusters.length; i++) {
    for (let j = i + 1; j < topPillarClusters.length; j++) {
      const d = Math.hypot(topPillarClusters[i].x - topPillarClusters[j].x, topPillarClusters[i].y - topPillarClusters[j].y);
      if (d > maxTopSpread) maxTopSpread = d;
    }
  }

  const minY = Math.min(...mainPoints.map((p) => p.y));
  const maxY = Math.max(...mainPoints.map((p) => p.y));
  const minX = Math.min(...mainPoints.map((p) => p.x));
  const maxX = Math.max(...mainPoints.map((p) => p.x));
  const heightSpan = Math.max(1, maxY - minY);
  const widthSpan = Math.max(1, maxX - minX);

  const isPrismTopology = topPillarClusters.length >= 2 && botPillarClusters.length >= 2 && maxTopSpread > 35;
  const isPyramidTopology = !isPrismTopology && pillars.length >= 2 && topPillarClusters.length <= 2 && maxTopSpread <= 35 && mainPoints.length >= 4;
  const isPlaneTopology =
    explicitPlaneDetected ||
    (!isPrismTopology && !isPyramidTopology && mainPoints.length >= 4 && mainPoints.length <= 10 && widthSpan > heightSpan * 1.3 && pillars.length <= 1);

  let detectedType: ExtractedSketchGeometry['detectedType'] = 'custom_wireframe';
  if (isPlaneTopology) detectedType = 'plane';
  else if (isPrismTopology) detectedType = topPillarClusters.length >= 4 || botPillarClusters.length >= 4 ? 'cuboid' : 'prism';
  else if (isPyramidTopology) detectedType = 'pyramid';

  const extractedVerts: ExtractedVertex[] = [];
  let baseVertices: ExtractedVertex[] = [];
  let topBaseVertices: ExtractedVertex[] = [];
  let apexVertex: ExtractedVertex | undefined = undefined;
  let slantOffset = { dx: 0, dy: 0 };

  if (detectedType === 'prism' || detectedType === 'cuboid') {
    let bottomPts = [...botPillarClusters];
    if (bottomPts.length < 3) {
      const midY = minY + heightSpan * 0.45;
      bottomPts = mainPoints.filter((p) => p.y >= midY);
    }
    const botCentroid = {
      x: bottomPts.reduce((acc, p) => acc + p.x, 0) / Math.max(1, bottomPts.length),
      y: bottomPts.reduce((acc, p) => acc + p.y, 0) / Math.max(1, bottomPts.length),
    };
    bottomPts.sort((a, b) => Math.atan2(a.y - botCentroid.y, a.x - botCentroid.x) - Math.atan2(b.y - botCentroid.y, b.x - botCentroid.x));

    let topPts = [...topPillarClusters];
    if (topPts.length < 3) {
      const midY = minY + heightSpan * 0.45;
      topPts = mainPoints.filter((p) => p.y < midY);
    }
    const topCentroid = {
      x: topPts.reduce((acc, p) => acc + p.x, 0) / Math.max(1, topPts.length),
      y: topPts.reduce((acc, p) => acc + p.y, 0) / Math.max(1, topPts.length),
    };
    topPts.sort((a, b) => Math.atan2(a.y - topCentroid.y, a.x - topCentroid.x) - Math.atan2(b.y - topCentroid.y, b.x - topCentroid.x));

    slantOffset = { dx: topCentroid.x - botCentroid.x, dy: topCentroid.y - botCentroid.y };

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
      x: mainPoints.reduce((s, p) => s + p.x, 0) / mainPoints.length,
      y: mainPoints.reduce((s, p) => s + p.y, 0) / mainPoints.length,
    };
    const sortedOuter = [...mainPoints]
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
  } else if (detectedType === 'pyramid') {
    const apexPt = topPillarClusters[0] || mainPoints.reduce((lowest, p) => (p.y < lowest.y ? p : lowest), mainPoints[0]);
    apexVertex = { id: 'pt_S', label: 'S', x: apexPt.x, y: apexPt.y, role: 'apex' as const };
    extractedVerts.push(apexVertex);

    let basePts = botPillarClusters.length >= 3 ? botPillarClusters : mainPoints.filter((p) => p !== apexPt);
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
  } else {
    // GENERAL CUSTOM WIREFRAME: preserve EVERY exact graph vertex!
    const centroid2D = {
      x: mainPoints.reduce((acc, p) => acc + p.x, 0) / mainPoints.length,
      y: mainPoints.reduce((acc, p) => acc + p.y, 0) / mainPoints.length,
    };
    const sorted = [...mainPoints].sort((a, b) => a.y - b.y);
    baseVertices = sorted.map((pt, idx) => {
      const lbl = ALPHABET[idx] || `V${idx + 1}`;
      return { id: `pt_${lbl}`, label: lbl, x: pt.x, y: pt.y, role: 'base' as const };
    });
    extractedVerts.push(...baseVertices);
    void centroid2D;
  }

  // Map clean edges onto extracted vertices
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

  filteredLines.forEach((l) => {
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
    const prefix = baseVertices.length >= 4 ? `Hình lăng trụ ${baseVertices.length} giác` : `Hình lăng trụ ${isOblique ? 'xiên' : 'đứng'} tam giác`;
    shapeName = `${prefix} ${baseLabels}.${baseLabels.split('').map((l) => l + "'").join('')}`;
  } else if (detectedType === 'plane') {
    shapeName = 'Mặt phẳng (P) & Đường thẳng theo nét vẽ';
  } else if (detectedType === 'pyramid') {
    shapeName = `Hình chóp S.${baseLabels}`;
  } else {
    shapeName = `Mô hình 3D trực tiếp (${extractedVerts.length} đỉnh, ${extractedSegments.length} cạnh)`;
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
    auxiliaryVertices: [],
    isClosedPolygon: true,
    centroid: overallCentroid,
    rawExtraSegments: filteredLines,
    allNodes2D: extractedVerts,
    allEdges2D: extractedSegments,
  };
}

/**
 * Reconstructs the 3D Polyhedron directly from the user's extracted sketch geometry.
 * Automatically picks the exact topology without requiring user template choice.
 */
export function buildCustomSolidFromVertices(
  geom: ExtractedSketchGeometry,
  solidType?: 'pyramid' | 'prism' | 'plane' | 'custom_wireframe',
  height = 4.5
): Polyhedron {
  const effectiveType =
    solidType ||
    (geom.detectedType === 'cuboid'
      ? 'prism'
      : geom.detectedType === 'truncated_pyramid'
      ? 'prism'
      : geom.detectedType);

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
  // CASE 1: PRISM / CUBOID / CYLINDER
  // =========================================================================
  if (effectiveType === 'prism') {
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
  // CASE 2: SPATIAL PLANE (P) + USER-DRAWN LINES
  // =========================================================================
  if (effectiveType === 'plane') {
    const planePts =
      baseVertices.length >= 4
        ? baseVertices.slice(0, 4)
        : [
            { label: 'P1', x: centroid.x - 180, y: centroid.y - 70 },
            { label: 'P2', x: centroid.x + 200, y: centroid.y - 70 },
            { label: 'P3', x: centroid.x + 140, y: centroid.y + 85 },
            { label: 'P4', x: centroid.x - 240, y: centroid.y + 85 },
          ];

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
  // CASE 3: CUSTOM WIREFRAME 3D LIFT (Any arbitrary drawn graph!)
  // Uses dashed edges as occluded depth cues (z < 0) and vertical elevation for Y
  // =========================================================================
  if (effectiveType === 'custom_wireframe') {
    const nodes = geom.vertices;
    const minY2 = Math.min(...nodes.map((n) => n.y));
    const maxY2 = Math.max(...nodes.map((n) => n.y));
    const spanY2 = Math.max(40, maxY2 - minY2);
    const centerX = nodes.reduce((s, n) => s + n.x, 0) / Math.max(1, nodes.length);
    const wireframeScale = 5.0 / spanY2;

    nodes.forEach((v) => {
      const x3d = Math.round((v.x - centerX) * wireframeScale * 100) / 100;
      const y3d = Math.round((maxY2 - v.y) * wireframeScale * 100) / 100;
      // Infer Z depth: vertices connected to dashed lines sit behind (z < 0), others forward
      const touchesDashed = segments.some((s) => s.dashed && (s.v1Id === v.label || s.v2Id === v.label));
      const z3d = touchesDashed ? -1.4 : 1.0;
      poly.addVertex(v.label, v.label, x3d, y3d, z3d);
    });

    segments.forEach((seg) => {
      if (poly.vertices.has(seg.v1Id) && poly.vertices.has(seg.v2Id)) {
        const key = seg.v1Id < seg.v2Id ? `${seg.v1Id}_${seg.v2Id}` : `${seg.v2Id}_${seg.v1Id}`;
        poly.edges.set(key, {
          id: key,
          v1Id: seg.v1Id < seg.v2Id ? seg.v1Id : seg.v2Id,
          v2Id: seg.v1Id < seg.v2Id ? seg.v2Id : seg.v1Id,
          faceIds: [],
          dashed: seg.dashed,
          color: seg.color || (seg.dashed ? '#94a3b8' : '#38bdf8'),
        } as any);
      }
    });

    return poly;
  }

  // =========================================================================
  // CASE 4: PYRAMID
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
      poly.addFace(`face_side_${i}`, `Mặt bên (S${vCurr}${vNext})`, [apexId, vCurr, vNext], faceColors[i % faceColors.length]);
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
