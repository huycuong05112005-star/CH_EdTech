// ==============================================================================
// CH EdTech — True Sketch to 3D Mathematical Extraction & Reconstruction
// Accurately maps user-drawn 2D strokes/shapes/constructions into exact 3D solids
// ==============================================================================

import { Polyhedron, Vector3 } from '@ch-edtech/geometry-core';
import { AnyDrawingObject, Vector2D } from '../drawing/types';
import { distance, douglasPeucker } from '../drawing/algorithms';

export interface SketchVertex2D {
  id: string;
  label: string;
  x: number;
  y: number;
  isApex?: boolean;
  isAuxiliary?: boolean;
  anchorEdge?: { p1Id: string; p2Id: string; t: number };
}

export interface SketchSegment2D {
  p1Id: string;
  p2Id: string;
  dashed: boolean;
  strokeColor?: string;
}

export interface ExtractedSketchGeometry {
  vertices: SketchVertex2D[];
  segments: SketchSegment2D[];
  apexVertex: SketchVertex2D | null;
  baseVertices: SketchVertex2D[];
  topBaseVertices?: SketchVertex2D[];
  auxiliaryVertices: SketchVertex2D[];
  boundingBox: {
    minX: number;
    maxX: number;
    minY: number;
    maxY: number;
    width: number;
    height: number;
    centerX: number;
    centerY: number;
  };
  isPlane: boolean;
  isPrism: boolean;
  isFrustum?: boolean;
  isSingleProfile?: boolean;
  prismSlantX?: number;
  prismPairMap?: Record<string, string>;
  computedHeight?: number;
  shapeName: string;
  faceCycles?: string[][];
}

interface RawEdge {
  p1: Vector2D;
  p2: Vector2D;
  dashed: boolean;
  strokeColor?: string;
  fromPlaneShape?: boolean;
}

const VERTEX_LABELS = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L',
  'M', 'N', 'P', 'Q', 'R', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z',
];

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function getLabelForIdx(idx: number): string {
  return idx < VERTEX_LABELS.length ? VERTEX_LABELS[idx] : `V${idx + 1}`;
}

/**
 * Extract clean corners/edges from a freehand stroke.
 * Uses farthest-point split on closed loops so Douglas-Peucker never collapses a triangle or parallelogram.
 */
function extractCleanEdgesFromStroke(
  pts: Vector2D[],
  dashed: boolean,
  strokeColor?: string
): RawEdge[] {
  if (!pts || pts.length < 2) return [];

  const first = pts[0];
  const last = pts[pts.length - 1];
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  let totalLen = 0;

  for (let i = 0; i < pts.length; i++) {
    if (pts[i].x < minX) minX = pts[i].x;
    if (pts[i].x > maxX) maxX = pts[i].x;
    if (pts[i].y < minY) minY = pts[i].y;
    if (pts[i].y > maxY) maxY = pts[i].y;
    if (i < pts.length - 1) totalLen += distance(pts[i], pts[i + 1]);
  }

  const diag = Math.hypot(maxX - minX, maxY - minY);
  const direct = distance(first, last);
  const isClosed = pts.length >= 6 && (direct < Math.max(36, diag * 0.2) || direct / Math.max(1, totalLen) < 0.14);

  if (isClosed) {
    // Check if near-circle -> 12-gon approximation
    let cx = 0, cy = 0;
    pts.forEach((p) => { cx += p.x; cy += p.y; });
    cx /= pts.length;
    cy /= pts.length;
    const radii = pts.map((p) => Math.hypot(p.x - cx, p.y - cy));
    const avgR = radii.reduce((a, b) => a + b, 0) / radii.length;
    const stdR = Math.sqrt(radii.reduce((s, r) => s + (r - avgR) ** 2, 0) / radii.length);
    const w = maxX - minX;
    const h = maxY - minY;

    if (avgR > 16 && stdR / avgR < 0.15 && Math.abs(w - h) < Math.max(w, h) * 0.35) {
      const segs = 12;
      const circlePts: Vector2D[] = [];
      for (let i = 0; i < segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        circlePts.push({ x: cx + (w / 2) * Math.cos(a), y: cy + (h / 2) * Math.sin(a) });
      }
      return circlePts.map((p, i) => ({
        p1: p,
        p2: circlePts[(i + 1) % segs],
        dashed,
        strokeColor,
      }));
    }

    // Farthest-point closed loop split
    let farIdx = 1;
    let maxD = -1;
    for (let i = 1; i < pts.length - 1; i++) {
      const d = distance(first, pts[i]);
      if (d > maxD) {
        maxD = d;
        farIdx = i;
      }
    }
    const eps = clamp(diag * 0.045, 10, 24);
    const h1 = douglasPeucker(pts.slice(0, farIdx + 1), eps);
    const h2 = douglasPeucker(pts.slice(farIdx), eps);
    const rawLoop = [...h1.slice(0, -1), ...h2.slice(0, -1)];

    const corners: Vector2D[] = [];
    for (const p of rawLoop) {
      if (corners.length === 0 || distance(corners[corners.length - 1], p) > 18) {
        corners.push(p);
      }
    }
    if (corners.length > 2 && distance(corners[0], corners[corners.length - 1]) < 20) {
      corners.pop();
    }

    if (corners.length >= 3) {
      return corners.map((p, i) => ({
        p1: p,
        p2: corners[(i + 1) % corners.length],
        dashed,
        strokeColor,
      }));
    }
  }

  // Open polyline or multi-corner stroke
  if (direct > 18 && direct / Math.max(1, totalLen) > 0.87) {
    return [{ p1: first, p2: last, dashed, strokeColor }];
  }

  const simplified = douglasPeucker(pts, clamp(diag * 0.045, 12, 24));
  const edges: RawEdge[] = [];
  for (let i = 0; i < simplified.length - 1; i++) {
    if (distance(simplified[i], simplified[i + 1]) > 14) {
      edges.push({ p1: simplified[i], p2: simplified[i + 1], dashed, strokeColor });
    }
  }
  return edges;
}

/**
 * Sort vertices counterclockwise around their 2D centroid.
 */
function sortCCW(verts: SketchVertex2D[]): SketchVertex2D[] {
  if (verts.length < 3) return verts;
  const cx = verts.reduce((s, v) => s + v.x, 0) / verts.length;
  const cy = verts.reduce((s, v) => s + v.y, 0) / verts.length;
  return [...verts].sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
}

/**
 * Project point P onto segment AB and return parameter t in [0, 1] and perpendicular distance.
 */
function projectPointToSegment(p: Vector2D, a: Vector2D, b: Vector2D): { t: number; dist: number } {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const l2 = dx * dx + dy * dy;
  if (l2 < 1e-6) return { t: 0, dist: distance(p, a) };
  const rawT = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  const t = clamp(rawT, 0, 1);
  const proj = { x: a.x + t * dx, y: a.y + t * dy };
  return { t, dist: distance(p, proj) };
}

/**
 * Find minimal chordless cycles (length 3..6) in an undirected graph for automatic face generation.
 */
function findMinimalFaceCycles(nodeIds: string[], segments: SketchSegment2D[], maxLen = 6): string[][] {
  const adj = new Map<string, string[]>();
  nodeIds.forEach((id) => adj.set(id, []));
  segments.forEach((s) => {
    adj.get(s.p1Id)?.push(s.p2Id);
    adj.get(s.p2Id)?.push(s.p1Id);
  });

  const seenKeys = new Set<string>();
  const cycles: string[][] = [];

  for (const s of segments) {
    // BFS from s.p1Id to s.p2Id without using direct edge (p1Id, p2Id)
    const queue: string[][] = [[s.p1Id]];
    const visited = new Set<string>([s.p1Id]);
    let foundPath: string[] | null = null;

    while (queue.length > 0 && !foundPath) {
      const path = queue.shift()!;
      if (path.length >= maxLen) continue;
      const tail = path[path.length - 1];
      const neighbors = adj.get(tail) || [];

      for (const nxt of neighbors) {
        if (tail === s.p1Id && nxt === s.p2Id) continue;
        if (nxt === s.p2Id && path.length >= 2) {
          foundPath = [...path, s.p2Id];
          break;
        }
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push([...path, nxt]);
        }
      }
    }

    if (foundPath && foundPath.length >= 3 && foundPath.length <= maxLen) {
      const key = [...foundPath].sort().join('|');
      if (!seenKeys.has(key)) {
        seenKeys.add(key);
        cycles.push(foundPath);
      }
    }
  }

  return cycles;
}

/**
 * Compute convex hull (Andrew's monotone chain) in 2D to separate outer polygon perimeter from interior points.
 */
function convexHull2D(verts: SketchVertex2D[]): SketchVertex2D[] {
  if (verts.length <= 3) return sortCCW(verts);
  const pts = [...verts].sort((a, b) => (a.x !== b.x ? a.x - b.x : a.y - b.y));
  const cross = (o: SketchVertex2D, a: SketchVertex2D, b: SketchVertex2D) =>
    (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x);

  const lower: SketchVertex2D[] = [];
  for (const p of pts) {
    while (lower.length >= 2 && cross(lower[lower.length - 2], lower[lower.length - 1], p) <= 0) {
      lower.pop();
    }
    lower.push(p);
  }
  const upper: SketchVertex2D[] = [];
  for (let i = pts.length - 1; i >= 0; i--) {
    const p = pts[i];
    while (upper.length >= 2 && cross(upper[upper.length - 2], upper[upper.length - 1], p) <= 0) {
      upper.pop();
    }
    upper.push(p);
  }
  upper.pop();
  lower.pop();
  return lower.concat(upper);
}

/**
 * Checks whether a set of 4 vertices forms a clean parallelogram (two pairs of parallel opposite edges).
 */
function isParallelogram4(quad: SketchVertex2D[]): boolean {
  if (quad.length !== 4) return false;
  const e01 = { x: quad[1].x - quad[0].x, y: quad[1].y - quad[0].y };
  const e32 = { x: quad[2].x - quad[3].x, y: quad[2].y - quad[3].y };
  const e12 = { x: quad[2].x - quad[1].x, y: quad[2].y - quad[1].y };
  const e03 = { x: quad[3].x - quad[0].x, y: quad[3].y - quad[0].y };

  const cosParallel = (a: Vector2D, b: Vector2D) => {
    const la = Math.hypot(a.x, a.y) || 1;
    const lb = Math.hypot(b.x, b.y) || 1;
    return Math.abs((a.x * b.x + a.y * b.y) / (la * lb));
  };

  return cosParallel(e01, e32) > 0.92 && cosParallel(e12, e03) > 0.92;
}

/**
 * Extract exact 2D vertices, edges, and topological classification from user objects.
 */
export function extractSketchGeometry(objects: AnyDrawingObject[]): ExtractedSketchGeometry {
  const emptyBox = { minX: 0, maxX: 0, minY: 0, maxY: 0, width: 0, height: 0, centerX: 0, centerY: 0 };

  if (!objects || objects.length === 0) {
    return {
      vertices: [],
      segments: [],
      apexVertex: null,
      baseVertices: [],
      auxiliaryVertices: [],
      boundingBox: emptyBox,
      isPlane: false,
      isPrism: false,
      shapeName: 'Trống',
    };
  }

  const rawEdges: RawEdge[] = [];
  let hasExplicitPlane = false;

  objects.forEach((obj) => {
    if (!obj || obj.visible === false || obj.type === 'text') return;

    const isObjDashed =
      obj.strokePattern === 'dashed' ||
      obj.strokePattern === 'dotted' ||
      (obj.type === 'shape' && obj.params?.dashed === true);
    const color = obj.stroke?.color;

    if (obj.type === 'freehand_stroke') {
      const pts = obj.rawPoints || obj.smoothedPoints || [];
      rawEdges.push(...extractCleanEdgesFromStroke(pts, isObjDashed, color));
      return;
    }

    if (obj.type === 'bezier_path' && obj.nodes?.length >= 2) {
      const n = obj.nodes;
      for (let i = 0; i < n.length - 1; i++) {
        rawEdges.push({ p1: { x: n[i].x, y: n[i].y }, p2: { x: n[i + 1].x, y: n[i + 1].y }, dashed: isObjDashed, strokeColor: color });
      }
      if (obj.isClosed && n.length >= 3) {
        rawEdges.push({ p1: { x: n[n.length - 1].x, y: n[n.length - 1].y }, p2: { x: n[0].x, y: n[0].y }, dashed: isObjDashed, strokeColor: color });
      }
      return;
    }

    if (obj.type === 'precision_geometry') {
      const { geomType, mathData } = obj;
      if ((geomType === 'segment' || geomType === 'line') && mathData.p1 && mathData.p2) {
        rawEdges.push({ p1: mathData.p1, p2: mathData.p2, dashed: isObjDashed, strokeColor: color });
      } else if (geomType === 'circle' && mathData.center && mathData.radius) {
        const segs = 12;
        const cPts: Vector2D[] = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          cPts.push({ x: mathData.center.x + mathData.radius * Math.cos(a), y: mathData.center.y + mathData.radius * Math.sin(a) });
        }
        cPts.forEach((p, i) => rawEdges.push({ p1: p, p2: cPts[(i + 1) % segs], dashed: isObjDashed, strokeColor: color }));
      }
      return;
    }

    if (obj.type === 'shape') {
      if (obj.name.toLowerCase().includes('mặt phẳng') || obj.id.toLowerCase().includes('plane')) {
        hasExplicitPlane = true;
      }

      if (obj.shapeType === 'line') {
        const x1 = obj.params.x1 ?? obj.transform.x;
        const y1 = obj.params.y1 ?? obj.transform.y;
        const x2 = obj.params.x2 ?? x1 + 100;
        const y2 = obj.params.y2 ?? y1;
        rawEdges.push({ p1: { x: x1, y: y1 }, p2: { x: x2, y: y2 }, dashed: isObjDashed, strokeColor: color });
      } else if (obj.shapeType === 'rect' || obj.shapeType === 'rounded_rect') {
        const x = obj.transform.x;
        const y = obj.transform.y;
        const w = obj.params.width || 120;
        const h = obj.params.height || 80;
        const corners: Vector2D[] = [
          { x, y },
          { x: x + w, y },
          { x: x + w, y: y + h },
          { x, y: y + h },
        ];
        corners.forEach((c, i) =>
          rawEdges.push({ p1: c, p2: corners[(i + 1) % 4], dashed: isObjDashed, strokeColor: color })
        );
      } else if (obj.shapeType === 'polygon' || (obj as any).shapeType === 'triangle') {
        const verts = obj.params.vertices;
        if (verts && verts.length >= 3) {
          verts.forEach((v, i) =>
            rawEdges.push({
              p1: v,
              p2: verts[(i + 1) % verts.length],
              dashed: isObjDashed,
              strokeColor: color,
              fromPlaneShape: hasExplicitPlane,
            })
          );
        } else {
          const cx = obj.transform.x;
          const cy = obj.transform.y;
          const r = obj.params.radius || 75;
          const sides = obj.params.sides || 3;
          const cPts: Vector2D[] = [];
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
            cPts.push({ x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) });
          }
          cPts.forEach((v, i) =>
            rawEdges.push({ p1: v, p2: cPts[(i + 1) % cPts.length], dashed: isObjDashed, strokeColor: color })
          );
        }
      } else if (obj.shapeType === 'circle' || obj.shapeType === 'ellipse') {
        const cx = obj.transform.x;
        const cy = obj.transform.y;
        const rx = obj.params.radiusX || obj.params.radius || 70;
        const ry = obj.params.radiusY || obj.params.radius || 70;
        const segs = 12;
        const cPts: Vector2D[] = [];
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          cPts.push({ x: cx + rx * Math.cos(a), y: cy + ry * Math.sin(a) });
        }
        cPts.forEach((v, i) =>
          rawEdges.push({ p1: v, p2: cPts[(i + 1) % segs], dashed: isObjDashed, strokeColor: color })
        );
      }
    }
  });

  if (rawEdges.length === 0) {
    return {
      vertices: [],
      segments: [],
      apexVertex: null,
      baseVertices: [],
      auxiliaryVertices: [],
      boundingBox: emptyBox,
      isPlane: false,
      isPrism: false,
      shapeName: 'Nét vẽ tự do',
    };
  }

  // Compute global drawing bounding box to derive adaptive vertex welding radius
  let gMinX = Infinity, gMaxX = -Infinity, gMinY = Infinity, gMaxY = -Infinity;
  rawEdges.forEach((e) => {
    gMinX = Math.min(gMinX, e.p1.x, e.p2.x);
    gMaxX = Math.max(gMaxX, e.p1.x, e.p2.x);
    gMinY = Math.min(gMinY, e.p1.y, e.p2.y);
    gMaxY = Math.max(gMaxY, e.p1.y, e.p2.y);
  });
  const gDiag = Math.hypot(gMaxX - gMinX, gMaxY - gMinY);
  const hasFreehand = objects.some((o) => o && o.type === 'freehand_stroke');
  const clusterRadius = hasFreehand ? clamp(gDiag * 0.068, 24, 40) : clamp(gDiag * 0.045, 18, 30);

  // Cluster endpoints into clean unique vertices
  let clusters: { x: number; y: number; count: number }[] = [];
  const assignCluster = (pt: Vector2D): number => {
    let bestIdx = -1;
    let bestDist = clusterRadius;
    for (let i = 0; i < clusters.length; i++) {
      const d = Math.hypot(pt.x - clusters[i].x, pt.y - clusters[i].y);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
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

  interface ClusterEdge {
    u: number;
    v: number;
    dashed: boolean;
    strokeColor?: string;
    fromPlaneShape?: boolean;
  }

  const dedupeEdges = (list: ClusterEdge[]): ClusterEdge[] => {
    const map = new Map<string, ClusterEdge>();
    for (const e of list) {
      if (e.u === e.v) continue;
      const key = e.u < e.v ? `${e.u}_${e.v}` : `${e.v}_${e.u}`;
      const existing = map.get(key);
      if (existing) {
        existing.dashed = existing.dashed || e.dashed;
        existing.fromPlaneShape = existing.fromPlaneShape || e.fromPlaneShape;
      } else {
        map.set(key, { ...e, u: Math.min(e.u, e.v), v: Math.max(e.u, e.v) });
      }
    }
    return Array.from(map.values());
  };

  const initialEdges: ClusterEdge[] = [];
  rawEdges.forEach((e) => {
    if (distance(e.p1, e.p2) < 8) return;
    const u = assignCluster(e.p1);
    const v = assignCluster(e.p2);
    if (u !== v) {
      initialEdges.push({ u, v, dashed: e.dashed, strokeColor: e.strokeColor, fromPlaneShape: e.fromPlaneShape });
    }
  });

  let graphEdges = dedupeEdges(initialEdges);

  // Pass 1: Snap & weld slight hand-drawn corner gaps (degree-1 endpoints near another vertex)
  const gapCloseRadius = hasFreehand ? clamp(gDiag * 0.095, 32, 50) : 24;
  let mergedGap = true;
  while (mergedGap) {
    mergedGap = false;
    const degMap = new Map<number, number[]>();
    graphEdges.forEach((e) => {
      if (!degMap.has(e.u)) degMap.set(e.u, []);
      if (!degMap.has(e.v)) degMap.set(e.v, []);
      degMap.get(e.u)!.push(e.v);
      degMap.get(e.v)!.push(e.u);
    });

    for (const [idx, nbs] of degMap.entries()) {
      if (nbs.length !== 1) continue;
      const onlyNb = nbs[0];
      const onlyEdgeLen = distance(clusters[idx], clusters[onlyNb]);
      let bestTarget = -1;
      let bestDist = Math.min(gapCloseRadius, Math.max(14, onlyEdgeLen * 0.35));

      for (let j = 0; j < clusters.length; j++) {
        if (j === idx || j === onlyNb || !degMap.has(j)) continue;
        const d = distance(clusters[idx], clusters[j]);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = j;
        }
      }

      if (bestTarget >= 0) {
        graphEdges = dedupeEdges(
          graphEdges.map((e) => ({
            ...e,
            u: e.u === idx ? bestTarget : e.u,
            v: e.v === idx ? bestTarget : e.v,
          }))
        );
        mergedGap = true;
        break;
      }
    }
  }

  // Pass 2: Collapse collinear degree-2 intermediate nodes caused by mouse tremor
  let collapsedMid = true;
  while (collapsedMid) {
    collapsedMid = false;
    const incidentEdges = new Map<number, ClusterEdge[]>();
    graphEdges.forEach((e) => {
      if (!incidentEdges.has(e.u)) incidentEdges.set(e.u, []);
      if (!incidentEdges.has(e.v)) incidentEdges.set(e.v, []);
      incidentEdges.get(e.u)!.push(e);
      incidentEdges.get(e.v)!.push(e);
    });

    for (const [mid, inc] of incidentEdges.entries()) {
      if (inc.length !== 2) continue;
      const u = inc[0].u === mid ? inc[0].v : inc[0].u;
      const w = inc[1].u === mid ? inc[1].v : inc[1].u;
      if (u === w) continue;

      // Never collapse a triangle corner into a direct duplicate edge
      const chordExists = graphEdges.some(
        (e) => (e.u === u && e.v === w) || (e.u === w && e.v === u)
      );
      if (chordExists) continue;

      const pm = clusters[mid];
      const pu = clusters[u];
      const pw = clusters[w];
      const d1x = pu.x - pm.x;
      const d1y = pu.y - pm.y;
      const d2x = pw.x - pm.x;
      const d2y = pw.y - pm.y;
      const l1 = Math.hypot(d1x, d1y);
      const l2 = Math.hypot(d2x, d2y);
      if (l1 < 1e-3 || l2 < 1e-3) continue;

      const cosA = (d1x * d2x + d1y * d2y) / (l1 * l2);
      const chordProj = projectPointToSegment(pm, pu, pw);
      const chordLen = distance(pu, pw);
      if (cosA < -0.975 && chordProj.dist < Math.max(10, chordLen * 0.045)) {
        graphEdges = dedupeEdges([
          ...graphEdges.filter((e) => e !== inc[0] && e !== inc[1]),
          {
            u,
            v: w,
            dashed: inc[0].dashed || inc[1].dashed,
            strokeColor: inc[0].strokeColor || inc[1].strokeColor,
            fromPlaneShape: inc[0].fromPlaneShape && inc[1].fromPlaneShape,
          },
        ]);
        collapsedMid = true;
        break;
      }
    }
  }

  // Pass 3: Re-index surviving vertices tightly 0..N-1
  const activeIndices = Array.from(
    new Set(graphEdges.flatMap((e) => [e.u, e.v]))
  ).sort((a, b) => a - b);
  const remapIdx = new Map<number, number>();
  activeIndices.forEach((oldIdx, newIdx) => remapIdx.set(oldIdx, newIdx));
  clusters = activeIndices.map((oldIdx) => clusters[oldIdx]);
  graphEdges = graphEdges.map((e) => ({
    ...e,
    u: remapIdx.get(e.u)!,
    v: remapIdx.get(e.v)!,
  }));

  if (clusters.length < 2 || graphEdges.length === 0) {
    return {
      vertices: [],
      segments: [],
      apexVertex: null,
      baseVertices: [],
      auxiliaryVertices: [],
      boundingBox: emptyBox,
      isPlane: false,
      isPrism: false,
      shapeName: 'Chưa đủ nét nối kín',
    };
  }

  // Adjacency map
  const adj = new Map<number, number[]>();
  clusters.forEach((_, i) => adj.set(i, []));
  graphEdges.forEach((e) => {
    adj.get(e.u)?.push(e.v);
    adj.get(e.v)?.push(e.u);
  });

  // Build vertex objects initially
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  clusters.forEach((c) => {
    if (c.x < minX) minX = c.x;
    if (c.x > maxX) maxX = c.x;
    if (c.y < minY) minY = c.y;
    if (c.y > maxY) maxY = c.y;
  });
  const boundingBox = {
    minX,
    maxX,
    minY,
    maxY,
    width: Math.max(maxX - minX, 1),
    height: Math.max(maxY - minY, 1),
    centerX: (minX + maxX) / 2,
    centerY: (minY + maxY) / 2,
  };

  const rawVertices: SketchVertex2D[] = clusters.map((c, idx) => ({
    id: `v_${idx}`,
    label: getLabelForIdx(idx),
    x: c.x,
    y: c.y,
  }));

  const segments: SketchSegment2D[] = graphEdges.map((e) => ({
    p1Id: rawVertices[e.u].id,
    p2Id: rawVertices[e.v].id,
    dashed: e.dashed,
    strokeColor: e.strokeColor,
  }));

  // Anchor any interior / on-edge vertex (degree 1 or crossing chords like M on SA) onto a supporting segment
  clusters.forEach((c, idx) => {
    const nbs = adj.get(idx) || [];
    if (nbs.length === 0) return;
    let bestEdge: { p1Id: string; p2Id: string; t: number; dist: number } | null = null;
    for (const e of graphEdges) {
      if (e.u === idx || e.v === idx) continue;
      if (nbs.includes(e.u) || nbs.includes(e.v)) continue;
      const proj = projectPointToSegment(c, clusters[e.u], clusters[e.v]);
      if (proj.t > 0.07 && proj.t < 0.93 && proj.dist < 15) {
        if (!bestEdge || proj.dist < bestEdge.dist) {
          bestEdge = { p1Id: rawVertices[e.u].id, p2Id: rawVertices[e.v].id, t: proj.t, dist: proj.dist };
        }
      }
    }
    if (bestEdge) {
      rawVertices[idx].anchorEdge = { p1Id: bestEdge.p1Id, p2Id: bestEdge.p2Id, t: bestEdge.t };
      rawVertices[idx].isAuxiliary = true;
    }
  });

  // Find minimal cycles across full graph
  const faceCycles = findMinimalFaceCycles(
    rawVertices.map((v) => v.id),
    segments,
    8
  );

  // =========================================================================
  // CLASSIFICATION 1: PLANE (P) + SPATIAL / PERPENDICULAR / PIERCING LINES
  // Check BEFORE Prism so Plane + 2 lines never turns into a Prism!
  // =========================================================================
  const quadCycles = faceCycles.filter((c) => c.length === 4);
  if (quadCycles.length === 1) {
    const qVerts = quadCycles[0].map((id) => rawVertices.find((v) => v.id === id)!);
    const qSet = new Set(quadCycles[0]);
    const extraVertices = rawVertices.filter((v) => !qSet.has(v.id));
    const extraLoops = faceCycles.filter((c) => c.some((id) => !qSet.has(id)));
    const allExtraAreOpenTips = extraLoops.length === 0;

    // Recognize Plane (P) if explicit Plane shape, OR single parallelogram + open lines/tips
    if (hasExplicitPlane || (extraVertices.length > 0 && isParallelogram4(qVerts) && allExtraAreOpenTips)) {
      const sortedBase = sortCCW(qVerts);
      sortedBase.forEach((v, i) => {
        v.label = getLabelForIdx(i);
      });
      extraVertices.forEach((v, i) => {
        v.isAuxiliary = true;
        v.label = i === 0 ? 'M' : i === 1 ? 'N' : `K${i}`;
      });
      return {
        vertices: [...sortedBase, ...extraVertices],
        segments,
        apexVertex: null,
        baseVertices: sortedBase,
        auxiliaryVertices: extraVertices,
        boundingBox,
        isPlane: true,
        isPrism: false,
        shapeName: `Mặt phẳng (${sortedBase.map((v) => v.label).join('')})${extraVertices.length ? ' & Đường thẳng' : ''}`,
        faceCycles,
      };
    }
  }

  // Single flat 2D closed polygon (max degree <= 2) must NEVER be misinterpreted as a 3D wireframe prism
  const isSingleFlatCycle =
    faceCycles.length === 1 &&
    faceCycles[0].length === rawVertices.length &&
    rawVertices.every((_, idx) => (adj.get(idx)?.length || 0) <= 2);

  // =========================================================================
  // CLASSIFICATION 2: PRISM / CUBOID / TRUNCATED PYRAMID (FRUSTUM)
  // Step A: Find strict vertical pillars (|dx| <= |dy| * 0.42, excluding depth diagonals!)
  // Step B: If < 2 strict vertical pillars, search for parallel oblique/horizontal pillar bundles (>= 3 edges)
  // =========================================================================
  interface PillarPair {
    topIdx: number;
    botIdx: number;
    dx: number;
    dy: number;
    len: number;
  }

  let candidatePillars: PillarPair[] = [];
  if (!isSingleFlatCycle) {
    graphEdges.forEach((e) => {
      const pU = clusters[e.u];
      const pV = clusters[e.v];
      const dyAbs = Math.abs(pV.y - pU.y);
      const dxAbs = Math.abs(pV.x - pU.x);
      // Strict near-vertical filter avoids diagonal depth edges on cubes/pyramids
      if (dyAbs > 36 && dxAbs <= dyAbs * 0.44) {
        const topIdx = pU.y < pV.y ? e.u : e.v;
        const botIdx = pU.y < pV.y ? e.v : e.u;
        candidatePillars.push({
          topIdx,
          botIdx,
          dx: clusters[topIdx].x - clusters[botIdx].x,
          dy: clusters[botIdx].y - clusters[topIdx].y,
          len: Math.hypot(dxAbs, dyAbs),
        });
      }
    });
  }

  // Fallback for Oblique Prism (slanted > 24 deg) or Horizontal Prism (dx > dy)
  if (candidatePillars.length < 2 && graphEdges.length >= 7) {
    // Group edges into parallel directional bundles within 13 deg and +/- 32% length
    let bestBundle: PillarPair[] = [];
    for (let i = 0; i < graphEdges.length; i++) {
      const e0 = graphEdges[i];
      const v0x = clusters[e0.v].x - clusters[e0.u].x;
      const v0y = clusters[e0.v].y - clusters[e0.u].y;
      const l0 = Math.hypot(v0x, v0y);
      if (l0 < 38) continue;

      const ux0 = v0x / l0;
      const uy0 = v0y / l0;
      const dirSign = uy0 < -0.15 ? 1 : uy0 > 0.15 ? -1 : ux0 >= 0 ? 1 : -1;
      const refX = ux0 * dirSign;
      const refY = uy0 * dirSign;

      const bundle: PillarPair[] = [];
      const usedVerts = new Set<number>();

      for (const e of graphEdges) {
        const vx = clusters[e.v].x - clusters[e.u].x;
        const vy = clusters[e.v].y - clusters[e.u].y;
        const len = Math.hypot(vx, vy);
        if (len < l0 * 0.65 || len > l0 * 1.4) continue;
        const dot = (vx * refX + vy * refY) / len;
        if (Math.abs(dot) < 0.965) continue; // within ~15 degrees

        const forward = dot >= 0;
        const topIdx = forward ? e.v : e.u;
        const botIdx = forward ? e.u : e.v;
        if (usedVerts.has(topIdx) || usedVerts.has(botIdx)) continue;
        usedVerts.add(topIdx);
        usedVerts.add(botIdx);

        bundle.push({
          topIdx,
          botIdx,
          dx: clusters[topIdx].x - clusters[botIdx].x,
          dy: clusters[botIdx].y - clusters[topIdx].y,
          len,
        });
      }

      if (bundle.length >= 3 && bundle.length > bestBundle.length) {
        // Verify disjoint top/bot sets each form edges internally (so we didn't just grab horizontal rectangle widths)
        const topSet = new Set(bundle.map((b) => b.topIdx));
        const botSet = new Set(bundle.map((b) => b.botIdx));
        const topInternalEdges = graphEdges.filter((e) => topSet.has(e.u) && topSet.has(e.v)).length;
        const botInternalEdges = graphEdges.filter((e) => botSet.has(e.u) && botSet.has(e.v)).length;
        if (topInternalEdges >= 2 && botInternalEdges >= 2) {
          bestBundle = bundle;
        }
      }
    }

    if (bestBundle.length >= 3) {
      candidatePillars = bestBundle;
    }
  }

  // Filter candidatePillars so lengths are consistent (drop tiny accidental vertical segments like a midpoint tick)
  if (candidatePillars.length >= 2) {
    const lens = candidatePillars.map((p) => p.len).sort((a, b) => a - b);
    const maxLen = lens[lens.length - 1];
    candidatePillars = candidatePillars.filter((p) => p.len >= maxLen * 0.45);
  }

  if (candidatePillars.length >= 2) {
    const topSet = new Set(candidatePillars.map((p) => p.topIdx));
    const botSet = new Set(candidatePillars.map((p) => p.botIdx));

    // Ensure no vertex is shared as both top and bottom in pillar pairs
    const overlap = [...topSet].some((id) => botSet.has(id));
    if (!overlap) {
      // Check how much top and bottom bases are separated horizontally/vertically
      const topVertsRaw = [...topSet].map((idx) => rawVertices[idx]);
      const botVertsRaw = [...botSet].map((idx) => rawVertices[idx]);

      const avgTopX = topVertsRaw.reduce((s, v) => s + v.x, 0) / topVertsRaw.length;
      const avgTopY = topVertsRaw.reduce((s, v) => s + v.y, 0) / topVertsRaw.length;
      const avgBotX = botVertsRaw.reduce((s, v) => s + v.x, 0) / botVertsRaw.length;
      const avgBotY = botVertsRaw.reduce((s, v) => s + v.y, 0) / botVertsRaw.length;

      // Classify remaining vertices (not part of detected pillar endpoints)
      const remainingIdxs = clusters
        .map((_, idx) => idx)
        .filter((idx) => !topSet.has(idx) && !botSet.has(idx));

      // Check if remaining vertices lie on top tier or bottom tier perimeter vs interior auxiliary
      const midBoundaryY = (avgTopY + avgBotY) / 2;
      remainingIdxs.forEach((idx) => {
        const neighbors = adj.get(idx) || [];
        const topConn = neighbors.filter((n) => topSet.has(n)).length;
        const botConn = neighbors.filter((n) => botSet.has(n)).length;
        const p = clusters[idx];
        // Attach corner if it closes top face or bottom face exclusively
        if (topConn >= 2 && botConn === 0 && Math.abs(p.y - avgTopY) < Math.abs(p.y - avgBotY)) {
          topSet.add(idx);
        } else if (botConn >= 2 && topConn === 0 && p.y > midBoundaryY) {
          // Verify it's not an interior center like O
          const hullTest = convexHull2D([...botSet, idx].map((i) => rawVertices[i]));
          if (hullTest.some((h) => h.id === rawVertices[idx].id)) {
            botSet.add(idx);
          }
        }
      });

      const finalTopList = [...topSet].map((idx) => rawVertices[idx]);
      const finalBotList = [...botSet].map((idx) => rawVertices[idx]);

      // Must have at least 3 base corners (or 2+ if one pillar was occluded, in which case we keep both sides valid)
      const topSpread = Math.hypot(
        Math.max(...finalTopList.map((v) => v.x)) - Math.min(...finalTopList.map((v) => v.x)),
        Math.max(...finalTopList.map((v) => v.y)) - Math.min(...finalTopList.map((v) => v.y))
      );
      const botSpread = Math.hypot(
        Math.max(...finalBotList.map((v) => v.x)) - Math.min(...finalBotList.map((v) => v.x)),
        Math.max(...finalBotList.map((v) => v.y)) - Math.min(...finalBotList.map((v) => v.y))
      );

      // Because both base polygons must have >= 3 corners, flat 2D shapes are never falsely split here
      if (!isSingleFlatCycle && finalTopList.length >= 3 && finalBotList.length >= 3 && topSpread > 22 && botSpread > 22) {
        const sortedBot = sortCCW(finalBotList);
        const pairMap: Record<string, string> = {};

        // Build direct 1-to-1 pairing from drawn pillar edges
        candidatePillars.forEach((p) => {
          pairMap[rawVertices[p.botIdx].id] = rawVertices[p.topIdx].id;
        });

        // Order topBaseVertices matching sortedBot strictly via pairMap
        const orderedTop: SketchVertex2D[] = [];
        const matchedTopIds = new Set<string>();
        const meanDx = candidatePillars.reduce((s, p) => s + p.dx, 0) / candidatePillars.length;
        const meanDy = candidatePillars.reduce((s, p) => s + (clusters[p.topIdx].y - clusters[p.botIdx].y), 0) / candidatePillars.length;

        sortedBot.forEach((bv, i) => {
          bv.label = getLabelForIdx(i);
          const pairedId = pairMap[bv.id];
          let tv = finalTopList.find((t) => t.id === pairedId);
          if (!tv) {
            // Find closest unmatched top vertex near predicted bv + (meanDx, meanDy)
            const predX = bv.x + meanDx;
            const predY = bv.y + meanDy;
            let bestD = Infinity;
            for (const cand of finalTopList) {
              if (matchedTopIds.has(cand.id)) continue;
              const d = Math.hypot(cand.x - predX, cand.y - predY);
              if (d < bestD) {
                bestD = d;
                tv = cand;
              }
            }
            if (!tv) {
              tv = {
                id: `v_synth_top_${i}`,
                label: `${bv.label}'`,
                x: predX,
                y: predY,
              };
            }
          }
          tv.label = `${bv.label}'`;
          pairMap[bv.id] = tv.id;
          matchedTopIds.add(tv.id);
          orderedTop.push(tv);
        });

        // Check if Truncated Pyramid (Frustum / Chóp cụt) vs Prism
        const botSpanX = Math.max(...sortedBot.map((v) => v.x)) - Math.min(...sortedBot.map((v) => v.x), 1);
        const topSpanX = Math.max(...orderedTop.map((v) => v.x)) - Math.min(...orderedTop.map((v) => v.x), 1);
        const topToBotRatio = topSpread / Math.max(botSpread, 1);
        const isFrustum = topToBotRatio < 0.78 || topToBotRatio > 1.28;

        const baseMinSpan = Math.max(botSpanX, topSpanX, 80);
        const avgPillarHeightPx = Math.abs(avgBotY - avgTopY);
        const computedHeight = clamp((avgPillarHeightPx / baseMinSpan) * 5.0, 2.2, 6.4);
        const slantX = ((avgTopX - avgBotX) / baseMinSpan) * 5.0;

        const usedIds = new Set([...sortedBot.map((v) => v.id), ...orderedTop.map((v) => v.id)]);
        const auxVerts = rawVertices.filter((v) => !usedIds.has(v.id));
        auxVerts.forEach((v, i) => {
          v.isAuxiliary = true;
          v.label = i === 0 ? 'O' : i === 1 ? 'H' : `M${i}`;
        });

        const baseLbl = sortedBot.map((v) => v.label).join('');
        const topLbl = orderedTop.map((v) => v.label).join('');

        return {
          vertices: [...orderedTop, ...sortedBot, ...auxVerts],
          segments,
          apexVertex: null,
          baseVertices: sortedBot,
          topBaseVertices: orderedTop,
          auxiliaryVertices: auxVerts,
          boundingBox,
          isPlane: false,
          isPrism: true,
          isFrustum,
          prismSlantX: slantX,
          prismPairMap: pairMap,
          computedHeight,
          shapeName: isFrustum
            ? `Hình Chóp Cụt ${baseLbl}.${topLbl}`
            : Math.abs(slantX) > 0.35
            ? `Lăng Trụ Xiên ${baseLbl}.${topLbl}`
            : `Lăng Trụ ${baseLbl}.${topLbl}`,
          faceCycles,
        };
      }
    }
  }

  // =========================================================================
  // CLASSIFICATION 3: PYRAMID (S.ABC, S.ABCD, CONE) vs 2D EXTRUDED PROFILE
  // =========================================================================
  // Single prominent apex at top among structural (non-edge-anchored) corners
  const structuralVerts = rawVertices.filter((v) => !v.anchorEdge);
  const sortedByY = [...structuralVerts].sort((a, b) => a.y - b.y);
  const highest = sortedByY[0];
  const secondHighest = sortedByY[1];

  const hasClearSingleApex =
    structuralVerts.length >= 4 &&
    Boolean(highest && secondHighest) &&
    highest.y < boundingBox.minY + boundingBox.height * 0.25 &&
    secondHighest.y - highest.y > Math.max(30, boundingBox.height * 0.22);

  if (hasClearSingleApex && highest) {
    highest.isApex = true;
    highest.label = 'S';
    const others = rawVertices.filter((v) => v.id !== highest.id);
    const baseOuterPool = others.filter((v) => !v.anchorEdge);

    // Separate outer base perimeter vertices from interior / lateral auxiliary points (O, H, M, N)
    const hull = convexHull2D(baseOuterPool.length >= 3 ? baseOuterPool : others);
    const hullIds = new Set(hull.map((h) => h.id));
    // Also keep any structural vertex connected directly to Apex S that isn't interior center O
    const apexIdx = rawVertices.findIndex((v) => v.id === highest.id);
    const apexNeighborIds = new Set((adj.get(apexIdx) || []).map((i) => rawVertices[i].id));

    const baseCandidates = baseOuterPool.filter((v) => {
      if (hullIds.has(v.id)) return true;
      if (!v.isAuxiliary && apexNeighborIds.has(v.id) && baseOuterPool.length <= 5) return true;
      return false;
    });

    const sortedBase = sortCCW(baseCandidates.length >= 3 ? baseCandidates : baseOuterPool);
    const baseIds = new Set(sortedBase.map((v) => v.id));
    const auxVerts = others.filter((v) => !baseIds.has(v.id));

    sortedBase.forEach((v, i) => {
      v.label = getLabelForIdx(i);
    });
    auxVerts.forEach((v, i) => {
      v.isAuxiliary = true;
      v.label = i === 0 ? 'O' : i === 1 ? 'H' : `M${i}`;
    });

    const baseCenterY = sortedBase.reduce((s, v) => s + v.y, 0) / sortedBase.length;
    const baseSpanX = Math.max(...sortedBase.map((v) => v.x)) - Math.min(...sortedBase.map((v) => v.x), 1);
    const computedHeight = clamp(((baseCenterY - highest.y) / Math.max(baseSpanX, 80)) * 5.0, 2.5, 6.8);

    return {
      vertices: [highest, ...sortedBase, ...auxVerts],
      segments,
      apexVertex: highest,
      baseVertices: sortedBase,
      auxiliaryVertices: auxVerts,
      boundingBox,
      isPlane: false,
      isPrism: false,
      computedHeight,
      shapeName: `Hình Chóp S.${sortedBase.map((v) => v.label).join('')}`,
      faceCycles,
    };
  }

  // =========================================================================
  // CLASSIFICATION 4: SINGLE CLOSED 2D PROFILE OR CUSTOM MULTI-FACE WIREFRAME
  // =========================================================================
  // Check if graph is simply a single closed polygon / circle drawn flat in 2D
  const isSingleClosedLoop =
    faceCycles.length === 1 &&
    faceCycles[0].length === rawVertices.length &&
    rawVertices.length >= 3;

  if (isSingleClosedLoop) {
    // Preserve exact polygon vertex winding from the cycle!
    const cycleVerts = faceCycles[0].map((id) => rawVertices.find((v) => v.id === id)!);
    cycleVerts.forEach((v, i) => {
      v.label = getLabelForIdx(i);
    });

    return {
      vertices: cycleVerts,
      segments,
      apexVertex: null,
      baseVertices: cycleVerts,
      auxiliaryVertices: [],
      boundingBox,
      isPlane: false,
      isPrism: true,
      isSingleProfile: true,
      computedHeight: 3.6,
      shapeName:
        cycleVerts.length >= 10
          ? 'Hình Trụ Tròn'
          : `Khối ${cycleVerts.length === 3 ? 'Lăng Trụ Tam Giác' : cycleVerts.length === 4 ? 'Hộp Chữ Nhật' : `Lăng Trụ ${cycleVerts.length} Cạnh`} ${cycleVerts.map((v) => v.label).join('')}`,
      faceCycles,
    };
  }

  // Check if planar 2D irregular polygon WITH interior lines/diagonals/altitudes (no 3D pillars/apex)
  if (faceCycles.length >= 1 && !isSingleClosedLoop) {
    const outerCand = rawVertices.filter((v) => !v.anchorEdge);
    const hull = convexHull2D(outerCand.length >= 3 ? outerCand : rawVertices);
    const hullIds = new Set(hull.map((h) => h.id));
    const hasBoundaryLink = (a: SketchVertex2D, b: SketchVertex2D) => {
      if (segments.some((s) => (s.p1Id === a.id && s.p2Id === b.id) || (s.p1Id === b.id && s.p2Id === a.id))) {
        return true;
      }
      // Also accept two collinear segments meeting at an intermediate point M along edge a-b
      return rawVertices.some((m) => {
        if (m.id === a.id || m.id === b.id) return false;
        const proj = projectPointToSegment(m, a, b);
        if (proj.t <= 0.05 || proj.t >= 0.95 || proj.dist > 16) return false;
        const toA = segments.some((s) => (s.p1Id === a.id && s.p2Id === m.id) || (s.p1Id === m.id && s.p2Id === a.id));
        const toB = segments.some((s) => (s.p1Id === b.id && s.p2Id === m.id) || (s.p1Id === m.id && s.p2Id === b.id));
        return toA && toB;
      });
    };

    const allEdgesOnOrInsideHull = rawVertices.every((v) => hullIds.has(v.id) || v.isAuxiliary || v.anchorEdge || (adj.get(rawVertices.indexOf(v))?.length || 0) >= 2);
    const hasHullBoundary = hull.length >= 3 && hull.every((hv, hi) => hasBoundaryLink(hv, hull[(hi + 1) % hull.length]));

    if (hasHullBoundary && allEdgesOnOrInsideHull) {
      const auxVerts = rawVertices.filter((v) => !hullIds.has(v.id));
      hull.forEach((v, i) => { v.label = getLabelForIdx(i); });
      auxVerts.forEach((v, i) => {
        v.isAuxiliary = true;
        v.label = i === 0 ? 'H' : i === 1 ? 'M' : `N${i}`;
      });
      return {
        vertices: [...hull, ...auxVerts],
        segments,
        apexVertex: null,
        baseVertices: hull,
        auxiliaryVertices: auxVerts,
        boundingBox,
        isPlane: false,
        isPrism: true,
        isSingleProfile: true,
        computedHeight: 3.4,
        shapeName: `Khối ${hull.map((v) => v.label).join('')} (${segments.length} nét)`,
        faceCycles,
      };
    }
  }

  // General Custom 3D Wireframe / Composite Multi-Cycle Drawing
  const sortedVerts = sortCCW(rawVertices);
  sortedVerts.forEach((v, i) => {
    v.label = getLabelForIdx(i);
  });

  return {
    vertices: sortedVerts,
    segments,
    apexVertex: null,
    baseVertices: sortedVerts,
    auxiliaryVertices: [],
    boundingBox,
    isPlane: false,
    isPrism: false,
    shapeName: `Khối Đa Diện (${sortedVerts.length} đỉnh, ${segments.length} cạnh)`,
    faceCycles,
  };
}

/**
 * Attach every user-drawn segment to the reconstructed Polyhedron:
 * - Outer face edges keep their user-drawn dashed/solid flag via `dashedEdgeKeys`.
 * - Every inner edge (diagonals, altitudes, medians, cross-sections, chords) is added to `customLines`.
 */
function attachAllUserEdges(solid: Polyhedron, segments: SketchSegment2D[]) {
  const mkKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const solidEdgeKeys = new Set<string>();
  solid.edges.forEach((e) => {
    solidEdgeKeys.add(mkKey(e.v1Id, e.v2Id));
  });

  const dashedEdgeKeys: Record<string, boolean> = {};
  const extraLines: { u: string; v: string; dashed: boolean; color?: string }[] = [];

  segments.forEach((s) => {
    if (!solid.vertices.has(s.p1Id) || !solid.vertices.has(s.p2Id) || s.p1Id === s.p2Id) return;
    const key = mkKey(s.p1Id, s.p2Id);
    if (solidEdgeKeys.has(key)) {
      if (s.dashed) dashedEdgeKeys[key] = true;
    } else {
      extraLines.push({
        u: s.p1Id,
        v: s.p2Id,
        dashed: Boolean(s.dashed),
        color: s.strokeColor || (s.dashed ? '#94a3b8' : '#f59e0b'),
      });
    }
  });

  (solid as any).dashedEdgeKeys = dashedEdgeKeys;
  if (extraLines.length > 0) {
    (solid as any).customLines = extraLines;
  }
}

/**
 * Safe face adder verifying >= 3 unique non-collinear vertices so Polyhedron.addFace never throws.
 */
function safeAddFace(
  solid: Polyhedron,
  id: string,
  label: string,
  vertexIds: string[],
  color: string
) {
  const uniqueIds: string[] = [];
  for (const vid of vertexIds) {
    if (uniqueIds[uniqueIds.length - 1] !== vid && !uniqueIds.includes(vid)) {
      uniqueIds.push(vid);
    }
  }
  if (uniqueIds.length < 3) return;

  const pts = uniqueIds
    .map((vid) => solid.vertices.get(vid)?.point)
    .filter((pt): pt is NonNullable<typeof pt> => Boolean(pt))
    .map((pt) => new Vector3(pt.x, pt.y, pt.z));
  if (pts.length < 3) return;

  const e1 = pts[1].subtract(pts[0]);
  const e2 = pts[2].subtract(pts[0]);
  if (e1.cross(e2).magnitude() < 1e-4) return;

  try {
    solid.addFace(id, label, uniqueIds, color);
  } catch {
    // Ignore degenerate faces safely
  }
}

/**
 * Reconstruct the true 3D Polyhedron matching the exact geometry drawn by the user.
 */
export function buildCustomSolidFromVertices(
  geom: ExtractedSketchGeometry,
  solidType?: 'pyramid' | 'prism' | 'plane' | 'custom_wireframe',
  heightOverride?: number
): Polyhedron {
  const effectiveType: 'pyramid' | 'prism' | 'plane' | 'custom_wireframe' =
    solidType ||
    (geom.isPlane
      ? 'plane'
      : geom.isPrism
      ? 'prism'
      : geom.apexVertex
      ? 'pyramid'
      : 'custom_wireframe');

  const height =
    heightOverride && Math.abs(heightOverride - 4.5) > 0.05
      ? heightOverride
      : geom.computedHeight || heightOverride || 4.5;

  const { boundingBox, baseVertices, topBaseVertices, apexVertex, auxiliaryVertices, segments } = geom;

  const TARGET_SPAN = 5.0;
  const maxSpan = Math.max(boundingBox.width, boundingBox.height, 80);

  // Perspective foreshortening compensation for flat/oblique 2D bases
  let depthBoost = 1.0;
  if (baseVertices.length >= 3) {
    const bXs = baseVertices.map((v) => v.x);
    const bYs = baseVertices.map((v) => v.y);
    const bSpanX = Math.max(...bXs) - Math.min(...bXs);
    const bSpanY = Math.max(...bYs) - Math.min(...bYs);
    if (bSpanY > 12 && bSpanX > 40 && bSpanY < bSpanX * 0.65) {
      depthBoost = clamp((bSpanX * 0.65) / bSpanY, 1.0, 2.2);
    }
  }

  const baseCenterX =
    baseVertices.length > 0
      ? baseVertices.reduce((s, v) => s + v.x, 0) / baseVertices.length
      : boundingBox.centerX;
  const baseCenterY =
    baseVertices.length > 0
      ? baseVertices.reduce((s, v) => s + v.y, 0) / baseVertices.length
      : boundingBox.centerY;

  const toBase3DX = (x2d: number) => ((x2d - baseCenterX) / maxSpan) * TARGET_SPAN;
  const toBase3DZ = (y2d: number) => ((y2d - baseCenterY) / maxSpan) * TARGET_SPAN * depthBoost;

  const posMap3D = new Map<string, Vector3>();

  // Helper to resolve auxiliary vertices cleanly onto their anchored segment or scaled base plane
  const resolveAuxiliaryPos = (aux: SketchVertex2D, yPos: number): Vector3 => {
    if (aux.anchorEdge) {
      const p1 = posMap3D.get(aux.anchorEdge.p1Id);
      const p2 = posMap3D.get(aux.anchorEdge.p2Id);
      if (p1 && p2) {
        return new Vector3(
          p1.x + aux.anchorEdge.t * (p2.x - p1.x),
          p1.y + aux.anchorEdge.t * (p2.y - p1.y),
          p1.z + aux.anchorEdge.t * (p2.z - p1.z)
        );
      }
    }
    return new Vector3(toBase3DX(aux.x), yPos, toBase3DZ(aux.y));
  };

  // =========================================================================
  // CASE 1: PRISM / CUBOID / CYLINDER / TRUNCATED PYRAMID (FRUSTUM)
  // =========================================================================
  if (effectiveType === 'prism' && baseVertices.length >= 3) {
    const baseLabels = baseVertices.map((v) => v.label).join('');
    const solidTitle = geom.isFrustum
      ? `Chóp cụt ${baseLabels}`
      : geom.isSingleProfile && baseVertices.length >= 10
      ? 'Hình trụ tròn 3D'
      : `Lăng trụ ${baseLabels}.${baseVertices.map((v) => v.label + "'").join('')}`;

    const solid = new Polyhedron(`custom_prism_${Date.now()}`, solidTitle);

    const hasExplicitTop = Boolean(topBaseVertices && topBaseVertices.length === baseVertices.length && !geom.isSingleProfile);
    const slantX = geom.prismSlantX || 0;

    const topCenterY = hasExplicitTop
      ? topBaseVertices!.reduce((s, v) => s + v.y, 0) / topBaseVertices!.length
      : baseCenterY;

    // 1. Add Bottom Base Vertices at y = 0
    baseVertices.forEach((v) => {
      const p = new Vector3(toBase3DX(v.x), 0, toBase3DZ(v.y));
      posMap3D.set(v.id, p);
      solid.addVertex(v.id, v.label, p.x, p.y, p.z);
    });

    // Check whether drawn vertical pillar lengths actually vary significantly (tilted wedge vs flat-top prism/frustum)
    const pillarDys = hasExplicitTop
      ? baseVertices.map((bv, idx) => Math.max(10, bv.y - topBaseVertices![idx].y))
      : [];
    const avgPillarDy =
      pillarDys.length > 0 ? pillarDys.reduce((a, b) => a + b, 0) / pillarDys.length : 1;
    const hasSignificantRoofTilt =
      pillarDys.length >= 3 &&
      !geom.isFrustum &&
      Math.max(...pillarDys.map((d) => Math.abs(d - avgPillarDy))) > avgPillarDy * 0.14;

    // 2. Add Top Base Vertices (preserves EXACT drawn top silhouette & true pillar-height tilt without confusing Z-depth)
    const topIds: string[] = [];
    baseVertices.forEach((bv, idx) => {
      const tv = hasExplicitTop ? topBaseVertices![idx] : null;
      const tId = tv ? tv.id : `${bv.id}_top`;
      const tLabel = tv ? tv.label : `${bv.label}'`;

      let tx: number;
      let tz: number;
      let ty = height;
      if (hasExplicitTop && tv) {
        tx = toBase3DX(tv.x);
        tz = ((tv.y - topCenterY) / maxSpan) * TARGET_SPAN * depthBoost;
        if (hasSignificantRoofTilt) {
          ty = clamp(height * (pillarDys[idx] / avgPillarDy), 1.2, 7.2);
        }
      } else {
        tx = toBase3DX(bv.x) + slantX;
        tz = toBase3DZ(bv.y);
      }

      const tp = new Vector3(tx, ty, tz);
      posMap3D.set(tId, tp);
      solid.addVertex(tId, tLabel, tp.x, tp.y, tp.z);
      topIds.push(tId);
    });

    // 3. Add Bottom & Top Faces (reversed bottom winding)
    const botIds = baseVertices.map((v) => v.id);
    safeAddFace(solid, 'f_bot', `Đáy ${baseLabels}`, [...botIds].reverse(), '#38bdf8');
    safeAddFace(solid, 'f_top', 'Đáy trên', topIds, '#a78bfa');

    // 4. Add Lateral Quads connecting corresponding base[i] -> top[i]
    const n = baseVertices.length;
    const sideColors = ['#818cf8', '#6366f1', '#4f46e5', '#a855f7', '#0ea5e9', '#14b8a6'];
    for (let i = 0; i < n; i++) {
      const next = (i + 1) % n;
      safeAddFace(
        solid,
        `f_side_${i}`,
        `Mặt bên ${i + 1}`,
        [botIds[i], botIds[next], topIds[next], topIds[i]],
        sideColors[i % sideColors.length]
      );
    }

    // 5. Preserve Auxiliary vertices & ALL user-drawn inner segments (diagonals, cross-sections, midpoints)
    auxiliaryVertices.forEach((aux) => {
      const auxY = aux.y < (boundingBox.minY + boundingBox.height * 0.45) ? height : 0;
      const p = resolveAuxiliaryPos(aux, auxY);
      posMap3D.set(aux.id, p);
      solid.addVertex(aux.id, aux.label, p.x, p.y, p.z);
    });

    attachAllUserEdges(solid, segments);

    // If this was a flat 2D profile with internal lines (e.g. triangle + altitude/median), project internal lines on top face too
    if (geom.isSingleProfile && auxiliaryVertices.length > 0 && (solid as any).customLines?.length > 0) {
      const topAuxLines: { u: string; v: string; dashed: boolean; color?: string }[] = [];
      auxiliaryVertices.forEach((aux) => {
        const tp = posMap3D.get(aux.id);
        if (tp) {
          const topAuxId = `${aux.id}_top`;
          solid.addVertex(topAuxId, `${aux.label}'`, tp.x, height, tp.z);
        }
      });
      const mapToTopId = (id: string) => {
        const bIdx = baseVertices.findIndex((b) => b.id === id);
        if (bIdx >= 0) return topIds[bIdx];
        if (auxiliaryVertices.some((a) => a.id === id)) return `${id}_top`;
        return id;
      };
      (solid as any).customLines.forEach((cl: any) => {
        topAuxLines.push({ u: mapToTopId(cl.u), v: mapToTopId(cl.v), dashed: cl.dashed, color: cl.color });
      });
      (solid as any).customLines = [...(solid as any).customLines, ...topAuxLines];
    }

    return solid;
  }

  // =========================================================================
  // CASE 2: PLANE (P) + SPATIAL / PERPENDICULAR / PIERCING LINES
  // =========================================================================
  if (effectiveType === 'plane' && baseVertices.length >= 3) {
    const baseLabels = baseVertices.map((v) => v.label).join('');
    const solid = new Polyhedron(`custom_plane_${Date.now()}`, `Mặt phẳng (${baseLabels})`);

    baseVertices.forEach((v) => {
      const p = new Vector3(toBase3DX(v.x), 0, toBase3DZ(v.y));
      posMap3D.set(v.id, p);
      solid.addVertex(v.id, v.label, p.x, p.y, p.z);
    });

    const minPlaneY = Math.min(...baseVertices.map((v) => v.y));
    const maxPlaneY = Math.max(...baseVertices.map((v) => v.y));

    // Lift spatial lines / piercing tips above/below (P) while keeping foot points anchored on y = 0
    auxiliaryVertices.forEach((aux, idx) => {
      let auxY = 0;
      if (!aux.anchorEdge) {
        if (aux.y < minPlaneY - 8) {
          auxY = clamp(((minPlaneY - aux.y) / maxSpan) * TARGET_SPAN * 1.35 + 1.2, 2.0, 5.5);
        } else if (aux.y > maxPlaneY + 8) {
          auxY = -clamp(((aux.y - maxPlaneY) / maxSpan) * TARGET_SPAN * 1.35 + 0.8, 1.5, 4.0);
        }
      }
      const p = resolveAuxiliaryPos(aux, auxY);
      posMap3D.set(aux.id, p);
      solid.addVertex(aux.id, aux.label || (idx === 0 ? 'M' : `N${idx}`), p.x, p.y, p.z);
    });

    const auxIdSet = new Set(auxiliaryVertices.map((a) => a.id));

    // Ensure at least a normal vector M-H appears if user drew plane alone
    if (auxiliaryVertices.length === 0) {
      solid.addVertex('pt_h', 'H', 0, 0, 0);
      solid.addVertex('pt_m', 'M', 0, 3.6, 0);
      (solid as any).customLines = [{ u: 'pt_h', v: 'pt_m', dashed: false, color: '#f59e0b' }];
    } else {
      (solid as any).customLines = segments
        .filter((s) => solid.vertices.has(s.p1Id) && solid.vertices.has(s.p2Id))
        .filter((s) => auxIdSet.has(s.p1Id) || auxIdSet.has(s.p2Id))
        .map((s) => ({ u: s.p1Id, v: s.p2Id, dashed: s.dashed, color: s.strokeColor || '#f59e0b' }));
    }

    safeAddFace(solid, 'f_plane', `Mặt phẳng (${baseLabels})`, baseVertices.map((v) => v.id), '#38bdf8');
    return solid;
  }

  // =========================================================================
  // CASE 3: PYRAMID (S.ABC, S.ABCD, CONE) WITH TRUE APEX ALIGNMENT
  // =========================================================================
  if (effectiveType === 'pyramid' && baseVertices.length >= 3) {
    const baseLabels = baseVertices.map((v) => v.label).join('');
    const apexLabel = apexVertex?.label || 'S';
    const solid = new Polyhedron(`custom_pyr_${Date.now()}`, `Hình chóp ${apexLabel}.${baseLabels}`);

    // 1. Add Base Vertices at y = 0
    baseVertices.forEach((v) => {
      const p = new Vector3(toBase3DX(v.x), 0, toBase3DZ(v.y));
      posMap3D.set(v.id, p);
      solid.addVertex(v.id, v.label, p.x, p.y, p.z);
    });

    // 2. Add Auxiliary Base Points (centroid O, foot H, midpoints M)
    auxiliaryVertices.forEach((aux) => {
      const isUpperPoint = apexVertex && aux.y < (apexVertex.y + baseCenterY) * 0.55;
      const p = resolveAuxiliaryPos(aux, isUpperPoint ? height * 0.5 : 0);
      posMap3D.set(aux.id, p);
      solid.addVertex(aux.id, aux.label, p.x, p.y, p.z);
    });

    // 3. Determine Exact Apex (S) 3D Position from Drawn Altitude / Edge Geometry
    let apex3DX = apexVertex ? toBase3DX(apexVertex.x) : 0;
    let apex3DZ = 0;

    if (apexVertex) {
      // Check if S is directly connected vertically (|dx| small or dashed segment) to a base/auxiliary foot
      const apexSegs = segments.filter((s) => s.p1Id === apexVertex.id || s.p2Id === apexVertex.id);
      let footMatch: { pos: Vector3; score: number } | null = null;

      apexSegs.forEach((s) => {
        const otherId = s.p1Id === apexVertex.id ? s.p2Id : s.p1Id;
        const other2D = [...baseVertices, ...auxiliaryVertices].find((v) => v.id === otherId);
        const other3D = posMap3D.get(otherId);
        if (!other2D || !other3D) return;

        const dxAbs = Math.abs(apexVertex.x - other2D.x);
        const dyAbs = Math.abs(other2D.y - apexVertex.y);
        const isNearlyVertical = dyAbs > 40 && dxAbs <= Math.max(24, dyAbs * 0.14);

        if (isNearlyVertical || other2D.isAuxiliary || s.dashed) {
          const score = (s.dashed ? 10 : 0) + (isNearlyVertical ? 20 : 0) + (other2D.isAuxiliary ? 15 : 0) - dxAbs * 0.1;
          if (!footMatch || score > footMatch.score) {
            footMatch = { pos: other3D, score };
          }
        }
      });

      if (footMatch !== null) {
        const matchedPos: Vector3 = (footMatch as { pos: Vector3 }).pos;
        apex3DX = matchedPos.x;
        apex3DZ = matchedPos.z;
      }
    }

    const apexId = apexVertex?.id || 'S_apex';
    solid.addVertex(apexId, apexLabel, apex3DX, height, apex3DZ);

    // 4. Add Base & Lateral Faces
    const botIds = baseVertices.map((v) => v.id);
    safeAddFace(solid, 'f_base', `Đáy ${baseLabels}`, [...botIds].reverse(), '#38bdf8');

    const pyrColors = ['#f59e0b', '#fbbf24', '#d97706', '#ea580c', '#f97316', '#eab308'];
    for (let i = 0; i < botIds.length; i++) {
      const next = (i + 1) % botIds.length;
      safeAddFace(
        solid,
        `f_pyr_${i}`,
        `Mặt bên ${apexLabel}${baseVertices[i].label}${baseVertices[next].label}`,
        [botIds[i], botIds[next], apexId],
        pyrColors[i % pyrColors.length]
      );
    }

    // 5. Preserve EVERY user-drawn inner/dashed/auxiliary segment inside the pyramid (SA, SO, AC, BD, MN, AM...)
    attachAllUserEdges(solid, segments);

    return solid;
  }

  // =========================================================================
  // CASE 4: CUSTOM 3D WIREFRAME / ARBITRARY MULTI-FACE GRAPH WITH CYCLIC FACES
  // =========================================================================
  const solid = new Polyhedron(`custom_wire_${Date.now()}`, geom.shapeName);
  const { vertices, faceCycles } = geom;

  let zSpread = 0;
  const computedPositions = new Map<string, Vector3>();

  vertices.forEach((v) => {
    const x3d = ((v.x - boundingBox.centerX) / maxSpan) * TARGET_SPAN;
    const y3d = ((boundingBox.maxY - v.y) / maxSpan) * TARGET_SPAN;
    const touchesDashed = segments.some((s) => s.dashed && (s.p1Id === v.id || s.p2Id === v.id));
    const normX = Math.abs(v.x - boundingBox.centerX) / (boundingBox.width / 2 || 1);
    const normY = (v.y - boundingBox.centerY) / (boundingBox.height / 2 || 1);
    const z3d = touchesDashed ? -1.4 : clamp(normY * 1.1 + (1 - normX) * 0.45, -1.2, 1.4);
    zSpread += Math.abs(z3d);
    const p = new Vector3(x3d, y3d, z3d);
    computedPositions.set(v.id, p);
    solid.addVertex(v.id, v.label, p.x, p.y, p.z);
  });

  // Automatically construct shaded faces from minimal graph cycles
  if (faceCycles && faceCycles.length > 0) {
    const cycleColors = ['#38bdf8', '#818cf8', '#f59e0b', '#10b981', '#a855f7', '#ec4899'];
    faceCycles.forEach((cycle, idx) => {
      safeAddFace(solid, `f_cycle_${idx}`, `Mặt ${idx + 1}`, cycle, cycleColors[idx % cycleColors.length]);
    });
  }

  // Always preserve every user-drawn solid and dashed outer/inner edge
  attachAllUserEdges(solid, segments);

  // If no faces could be extracted and shape was flat, extrude minimal thickness so it remains a tangible 3D object
  if (solid.faces.size === 0 && vertices.length >= 3 && zSpread < 0.2) {
    safeAddFace(solid, 'f_poly', geom.shapeName, vertices.map((v) => v.id), '#38bdf8');
  }

  return solid;
}

/**
 * Reconstruct a 3D Polyhedron directly from `Hình 2D` Euclidean construction entities
 * (points, segments, circles) when transitioning from Hình 2D -> Không Gian 3D.
 */
export function buildSolidFrom2DEntities(entities: {
  points: { id: string; label?: string; x: number; y: number }[];
  segments: { id: string; p1Id: string; p2Id: string; color?: string; dashed?: boolean }[];
  circles: { id: string; centerId: string; radius: number; color?: string }[];
}): Polyhedron | null {
  const ptMap = new Map(entities.points.map((p) => [p.id, p]));
  const mappedObjects: AnyDrawingObject[] = [];

  entities.segments.forEach((seg, idx) => {
    const p1 = ptMap.get(seg.p1Id);
    const p2 = ptMap.get(seg.p2Id);
    if (!p1 || !p2) return;
    mappedObjects.push({
      id: seg.id || `e2d_seg_${idx}`,
      name: `Đoạn thẳng ${idx + 1}`,
      layerId: 'layer_1',
      visible: true,
      locked: false,
      zIndex: idx + 1,
      type: 'shape',
      shapeType: 'line',
      strokePattern: seg.dashed ? 'dashed' : 'solid',
      stroke: { color: seg.color || '#38bdf8', width: 2.5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
      transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
      params: { x2: p2.x, y2: p2.y, dashed: Boolean(seg.dashed) },
    });
  });

  entities.circles.forEach((c, idx) => {
    const center = ptMap.get(c.centerId);
    if (!center || !c.radius) return;
    mappedObjects.push({
      id: c.id || `e2d_cir_${idx}`,
      name: `Đường tròn ${idx + 1}`,
      layerId: 'layer_1',
      visible: true,
      locked: false,
      zIndex: 100 + idx,
      type: 'shape',
      shapeType: 'circle',
      strokePattern: 'solid',
      stroke: { color: c.color || '#38bdf8', width: 2.5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
      transform: { x: center.x, y: center.y, scaleX: 1, scaleY: 1, rotation: 0 },
      params: { radius: c.radius },
    });
  });

  if (mappedObjects.length === 0) return null;
  const geom = extractSketchGeometry(mappedObjects);
  if (geom.vertices.length < 3) return null;
  return buildCustomSolidFromVertices(geom, undefined, 4.5);
}

