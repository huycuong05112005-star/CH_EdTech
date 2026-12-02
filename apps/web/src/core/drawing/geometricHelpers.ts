// ==============================================================================
// CH EdTech — Mathematical Geometric Construction Helpers Engine
// Implements exact analytical geometry for:
// - Altitudes (Đường cao) & Orthogonal Projections
// - Medians (Đường trung tuyến) & Midpoints
// - Angle Bisectors (Đường phân giác)
// - Circumcircles (Đường tròn ngoại tiếp) & Incircles (Đường tròn nội tiếp)
// - Mathematical SGK Symbols (Ký hiệu góc vuông ∟, cung góc ∡, đoạn bằng nhau)
// ==============================================================================

import { Vector2D, ShapeObject, StrokeStyle } from './types';

export interface AltitudeConstructionResult {
  foot: Vector2D; // Chân đường cao H
  footLabel: string;
  altitudeSegment: ShapeObject;
  rightAngleMarker: ShapeObject;
}

export interface MedianConstructionResult {
  midpoint: Vector2D; // Trung điểm M
  midpointLabel: string;
  medianSegment: ShapeObject;
}

export interface BisectorConstructionResult {
  intersection: Vector2D; // Điểm D trên cạnh đối diện
  bisectorLabel: string;
  bisectorSegment: ShapeObject;
}

export interface CircumcircleResult {
  center: Vector2D; // Tâm O
  radius: number;
  circleObject: ShapeObject;
}

export interface IncircleResult {
  center: Vector2D; // Tâm I
  radius: number;
  circleObject: ShapeObject;
}

/**
 * Computes Euclidean distance between two 2D points
 */
export function dist(a: Vector2D, b: Vector2D): number {
  return Math.hypot(b.x - a.x, b.y - a.y);
}

/**
 * 1. Hạ đường cao từ đỉnh A xuống cạnh BC (Orthogonal Projection Foot H)
 * Vector BC = C - B, BA = A - B
 * t = (BA . BC) / |BC|^2
 * H = B + t * BC
 */
export function constructAltitude(
  A: Vector2D,
  B: Vector2D,
  C: Vector2D,
  labelA = 'A',
  labelFoot = 'H',
  baseStroke?: StrokeStyle
): AltitudeConstructionResult {
  const bcX = C.x - B.x;
  const bcY = C.y - B.y;
  const bcLenSq = bcX * bcX + bcY * bcY;

  let t = 0.5;
  if (bcLenSq > 0.0001) {
    const baX = A.x - B.x;
    const baY = A.y - B.y;
    t = (baX * bcX + baY * bcY) / bcLenSq;
  }

  const H: Vector2D = {
    x: Math.round(B.x + t * bcX),
    y: Math.round(B.y + t * bcY),
  };

  const stroke: StrokeStyle = baseStroke || {
    color: '#ef4444', // Red for altitude
    width: 2.5,
    opacity: 1,
    lineCap: 'round',
    lineJoin: 'round',
  };

  const altitudeSegment: ShapeObject = {
    id: `alt_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    name: `Đường cao ${labelA}${labelFoot} ⊥ BC`,
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 20,
    type: 'shape',
    shapeType: 'line',
    stroke: { ...stroke, dashArray: [6, 4] },
    transform: { x: A.x, y: A.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x2: H.x, y2: H.y },
  };

  // Right-angle symbol '∟' at foot H
  const dirAH = { x: A.x - H.x, y: A.y - H.y };
  const lenAH = Math.hypot(dirAH.x, dirAH.y) || 1;
  const uAH = { x: (dirAH.x / lenAH) * 12, y: (dirAH.y / lenAH) * 12 };

  const dirHC = { x: C.x - H.x, y: C.y - H.y };
  const lenHC = Math.hypot(dirHC.x, dirHC.y) || 1;
  const uHC = { x: (dirHC.x / lenHC) * 12, y: (dirHC.y / lenHC) * 12 };

  const p1 = { x: H.x + uAH.x, y: H.y + uAH.y };
  const p2 = { x: H.x + uAH.x + uHC.x, y: H.y + uAH.y + uHC.y };
  const p3 = { x: H.x + uHC.x, y: H.y + uHC.y };

  const rightAngleMarker: ShapeObject = {
    id: `mark_ra_${Date.now()}`,
    name: `Ký hiệu vuông góc tại ${labelFoot}`,
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 21,
    type: 'shape',
    shapeType: 'polygon',
    stroke: { color: '#ef4444', width: 1.5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    transform: { x: H.x, y: H.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: {
      sides: 4,
      vertices: [H, p1, p2, p3],
      vertexLabels: [],
    },
  };

  return { foot: H, footLabel: labelFoot, altitudeSegment, rightAngleMarker };
}

/**
 * 2. Dựng đường trung tuyến từ A đến trung điểm M của BC
 * M = (B + C) / 2
 */
export function constructMedian(
  A: Vector2D,
  B: Vector2D,
  C: Vector2D,
  labelA = 'A',
  labelM = 'M'
): MedianConstructionResult {
  const M: Vector2D = {
    x: Math.round((B.x + C.x) / 2),
    y: Math.round((B.y + C.y) / 2),
  };

  const medianSegment: ShapeObject = {
    id: `med_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    name: `Trung tuyến ${labelA}${labelM}`,
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 18,
    type: 'shape',
    shapeType: 'line',
    stroke: {
      color: '#10b981', // Emerald green
      width: 2.2,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
    },
    transform: { x: A.x, y: A.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x2: M.x, y2: M.y },
  };

  return { midpoint: M, midpointLabel: labelM, medianSegment };
}

/**
 * 3. Dựng đường phân giác trong từ đỉnh A xuống cạnh BC
 * Theo định lý đường phân giác: DB / DC = AB / AC
 * => D = (c * C + b * B) / (b + c) với b = AC, c = AB
 */
export function constructAngleBisector(
  A: Vector2D,
  B: Vector2D,
  C: Vector2D,
  labelA = 'A',
  labelD = 'D'
): BisectorConstructionResult {
  const b = dist(A, C);
  const c = dist(A, B);
  const total = b + c;

  let D: Vector2D;
  if (total > 0.0001) {
    D = {
      x: Math.round((c * C.x + b * B.x) / total),
      y: Math.round((c * C.y + b * B.y) / total),
    };
  } else {
    D = { x: (B.x + C.x) / 2, y: (B.y + C.y) / 2 };
  }

  const bisectorSegment: ShapeObject = {
    id: `bis_${Date.now()}_${Math.random().toString(36).substring(7)}`,
    name: `Phân giác ${labelA}${labelD}`,
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 19,
    type: 'shape',
    shapeType: 'line',
    stroke: {
      color: '#8b5cf6', // Violet
      width: 2.2,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
    },
    transform: { x: A.x, y: A.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x2: D.x, y2: D.y },
  };

  return { intersection: D, bisectorLabel: labelD, bisectorSegment };
}

/**
 * 4. Dựng đường tròn ngoại tiếp tam giác ABC (Circumcircle)
 */
export function constructCircumcircle(A: Vector2D, B: Vector2D, C: Vector2D): CircumcircleResult | null {
  const d = 2 * (A.x * (B.y - C.y) + B.x * (C.y - A.y) + C.x * (A.y - B.y));
  if (Math.abs(d) < 0.0001) return null; // Collinear

  const aSq = A.x * A.x + A.y * A.y;
  const bSq = B.x * B.x + B.y * B.y;
  const cSq = C.x * C.x + C.y * C.y;

  const ox = (aSq * (B.y - C.y) + bSq * (C.y - A.y) + cSq * (A.y - B.y)) / d;
  const oy = (aSq * (C.x - B.x) + bSq * (A.x - C.x) + cSq * (B.x - A.x)) / d;
  const center = { x: Math.round(ox), y: Math.round(oy) };
  const radius = Math.round(Math.hypot(center.x - A.x, center.y - A.y));

  const circleObject: ShapeObject = {
    id: `circum_${Date.now()}`,
    name: 'Đường tròn ngoại tiếp (O, R)',
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 15,
    type: 'shape',
    shapeType: 'circle',
    stroke: {
      color: '#38bdf8',
      width: 2,
      opacity: 0.85,
      dashArray: [4, 4],
      lineCap: 'round',
      lineJoin: 'round',
    },
    fill: { enabled: true, color: '#38bdf8', opacity: 0.04 },
    transform: { x: center.x, y: center.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { radius },
  };

  return { center, radius, circleObject };
}

/**
 * 5. Dựng đường tròn nội tiếp tam giác ABC (Incircle)
 */
export function constructIncircle(A: Vector2D, B: Vector2D, C: Vector2D): IncircleResult | null {
  const a = dist(B, C);
  const b = dist(A, C);
  const c = dist(A, B);
  const p = a + b + c;
  if (p < 0.0001) return null;

  const ix = Math.round((a * A.x + b * B.x + c * C.x) / p);
  const iy = Math.round((a * A.y + b * B.y + c * C.y) / p);
  const center = { x: ix, y: iy };

  // Heron's formula for inradius r = Area / s
  const s = p / 2;
  const areaSq = s * (s - a) * (s - b) * (s - c);
  if (areaSq <= 0) return null;
  const radius = Math.round(Math.sqrt(areaSq) / s);

  const circleObject: ShapeObject = {
    id: `incircle_${Date.now()}`,
    name: 'Đường tròn nội tiếp (I, r)',
    layerId: 'layer_1',
    visible: true,
    locked: false,
    zIndex: 16,
    type: 'shape',
    shapeType: 'circle',
    stroke: {
      color: '#f59e0b',
      width: 2,
      opacity: 0.85,
      lineCap: 'round',
      lineJoin: 'round',
    },
    fill: { enabled: true, color: '#f59e0b', opacity: 0.05 },
    transform: { x: center.x, y: center.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { radius },
  };

  return { center, radius, circleObject };
}

