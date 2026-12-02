// ==============================================================================
// CH EdTech — Instant SGK Wireframe Templates
// Generates complete, mathematically accurate textbook wireframes with 1 click
// ==============================================================================

import { AnyDrawingObject, ShapeObject, TextObject } from './types';

export function createPyramidSABCDTemplate(cx = 560, cy = 400): AnyDrawingObject[] {
  const ts = Date.now();
  const layerId = 'layer_1';

  // Base coordinates
  const pA = { x: cx - 140, y: cy + 60 };
  const pB = { x: cx + 160, y: cy + 60 };
  const pC = { x: cx + 90, y: cy + 150 };
  const pD = { x: cx - 210, y: cy + 150 };
  const pS = { x: cx, y: cy - 160 };
  const pO = { x: cx, y: cy + 105 }; // Intersection of AC and BD

  const basePolygon: ShapeObject = {
    id: `base_poly_${ts}`,
    name: 'Mặt đáy ABCD',
    layerId,
    visible: true,
    locked: false,
    zIndex: 1,
    type: 'shape',
    shapeType: 'polygon',
    stroke: { color: '#0284c7', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    fill: { color: '#38bdf8', opacity: 0.15, enabled: true },
    transform: { x: cx, y: cy, scaleX: 1, scaleY: 1, rotation: 0 },
    params: {
      sides: 4,
      vertices: [pA, pB, pC, pD],
      vertexLabels: ['A', 'B', 'C', 'D'],
    },
  };

  const createLine = (id: string, name: string, p1: { x: number; y: number }, p2: { x: number; y: number }, dashed: boolean, color = '#0284c7', zIndex = 2): ShapeObject => ({
    id: `${id}_${ts}`,
    name,
    layerId,
    visible: true,
    locked: false,
    zIndex,
    type: 'shape',
    shapeType: 'line',
    stroke: { color, width: dashed ? 1.5 : 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    strokePattern: dashed ? 'dashed' : 'solid',
    fill: { color: 'transparent', opacity: 0, enabled: false },
    transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, dashed },
  });

  const createText = (id: string, text: string, pos: { x: number; y: number }, color = '#0f172a'): TextObject => ({
    id: `${id}_${ts}`,
    name: `Nhãn ${text}`,
    layerId,
    visible: true,
    locked: false,
    zIndex: 10,
    type: 'text',
    text,
    fontSize: 16,
    fontFamily: 'Inter, sans-serif',
    fontWeight: 'bold',
    fillColor: color,
    stroke: { color: 'transparent', width: 0, opacity: 0, lineCap: 'round', lineJoin: 'round' },
    transform: { x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0 },
    width: 24,
    height: 24,
  });

  return [
    basePolygon,
    // Base edges
    createLine('line_AB', 'Cạnh AB (nhìn thấy)', pA, pB, false),
    createLine('line_BC', 'Cạnh BC (nhìn thấy)', pB, pC, false),
    createLine('line_CD', 'Cạnh CD (nhìn thấy)', pC, pD, false),
    createLine('line_DA', 'Cạnh DA (nét đứt khuất)', pD, pA, true, '#94a3b8'),
    // Diagonals
    createLine('line_AC', 'Đường chéo AC (nét đứt)', pA, pC, true, '#94a3b8'),
    createLine('line_BD', 'Đường chéo BD (nét đứt)', pB, pD, true, '#94a3b8'),
    // Altitude SO
    createLine('line_SO', 'Đường cao SO ⊥ (ABCD)', pS, pO, true, '#10b981', 3),
    // Lateral edges
    createLine('line_SA', 'Cạnh bên SA (nét đứt khuất)', pS, pA, true, '#94a3b8'),
    createLine('line_SB', 'Cạnh bên SB (nhìn thấy)', pS, pB, false),
    createLine('line_SC', 'Cạnh bên SC (nhìn thấy)', pS, pC, false),
    createLine('line_SD', 'Cạnh bên SD (nhìn thấy)', pS, pD, false),
    // Labels
    createText('lbl_S', 'S', { x: pS.x - 6, y: pS.y - 25 }, '#f59e0b'),
    createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y - 12 }),
    createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 12 }),
    createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }),
    createText('lbl_D', 'D', { x: pD.x - 24, y: pD.y + 4 }),
    createText('lbl_O', 'O', { x: pO.x - 4, y: pO.y + 12 }, '#10b981'),
  ];
}

export function createPyramidSA_PerpendicularTemplate(cx = 560, cy = 400): AnyDrawingObject[] {
  const ts = Date.now();
  const layerId = 'layer_1';

  // Base coordinates
  const pA = { x: cx - 120, y: cy + 40 };
  const pB = { x: cx + 160, y: cy + 40 };
  const pC = { x: cx + 90, y: cy + 140 };
  const pD = { x: cx - 190, y: cy + 140 };
  const pS = { x: pA.x, y: cy - 170 }; // SA perpendicular to (ABCD)

  const createLine = (id: string, name: string, p1: { x: number; y: number }, p2: { x: number; y: number }, dashed: boolean, color = '#0284c7'): ShapeObject => ({
    id: `${id}_${ts}`,
    name,
    layerId,
    visible: true,
    locked: false,
    zIndex: 2,
    type: 'shape',
    shapeType: 'line',
    stroke: { color, width: dashed ? 1.5 : 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    strokePattern: dashed ? 'dashed' : 'solid',
    fill: { color: 'transparent', opacity: 0, enabled: false },
    transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, dashed },
  });

  const createText = (id: string, text: string, pos: { x: number; y: number }, color = '#0f172a'): TextObject => ({
    id: `${id}_${ts}`,
    name: `Nhãn ${text}`,
    layerId,
    visible: true,
    locked: false,
    zIndex: 10,
    type: 'text',
    text,
    fontSize: 16,
    fontFamily: 'Inter, sans-serif',
    fontWeight: 'bold',
    fillColor: color,
    stroke: { color: 'transparent', width: 0, opacity: 0, lineCap: 'round', lineJoin: 'round' },
    transform: { x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0 },
    width: 24,
    height: 24,
  });

  return [
    createLine('line_AB', 'Cạnh AB (nét đứt)', pA, pB, true, '#94a3b8'),
    createLine('line_BC', 'Cạnh BC (nhìn thấy)', pB, pC, false),
    createLine('line_CD', 'Cạnh CD (nhìn thấy)', pC, pD, false),
    createLine('line_DA', 'Cạnh DA (nét đứt)', pD, pA, true, '#94a3b8'),
    createLine('line_AC', 'Đường chéo AC (nét đứt)', pA, pC, true, '#94a3b8'),
    createLine('line_SA', 'Đường cao SA ⊥ (ABCD)', pS, pA, true, '#10b981'),
    createLine('line_SB', 'Cạnh bên SB', pS, pB, false),
    createLine('line_SC', 'Cạnh bên SC', pS, pC, false),
    createLine('line_SD', 'Cạnh bên SD', pS, pD, false),
    createText('lbl_S', 'S', { x: pS.x - 6, y: pS.y - 25 }, '#f59e0b'),
    createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y - 12 }),
    createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 12 }),
    createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }),
    createText('lbl_D', 'D', { x: pD.x - 24, y: pD.y + 4 }),
  ];
}

export function createTetrahedronTemplate(cx = 560, cy = 400): AnyDrawingObject[] {
  const ts = Date.now();
  const layerId = 'layer_1';

  const pA = { x: cx - 180, y: cy + 120 };
  const pB = { x: cx + 150, y: cy + 120 };
  const pC = { x: cx - 30, y: cy + 50 }; // Hidden vertex
  const pS = { x: cx - 20, y: cy - 160 };

  const createLine = (id: string, name: string, p1: { x: number; y: number }, p2: { x: number; y: number }, dashed: boolean): ShapeObject => ({
    id: `${id}_${ts}`,
    name,
    layerId,
    visible: true,
    locked: false,
    zIndex: 2,
    type: 'shape',
    shapeType: 'line',
    stroke: { color: dashed ? '#94a3b8' : '#0284c7', width: dashed ? 1.5 : 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    strokePattern: dashed ? 'dashed' : 'solid',
    fill: { color: 'transparent', opacity: 0, enabled: false },
    transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, dashed },
  });

  const createText = (id: string, text: string, pos: { x: number; y: number }): TextObject => ({
    id: `${id}_${ts}`,
    name: `Nhãn ${text}`,
    layerId,
    visible: true,
    locked: false,
    zIndex: 10,
    type: 'text',
    text,
    fontSize: 16,
    fontFamily: 'Inter, sans-serif',
    fontWeight: 'bold',
    fillColor: '#0f172a',
    stroke: { color: 'transparent', width: 0, opacity: 0, lineCap: 'round', lineJoin: 'round' },
    transform: { x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0 },
    width: 24,
    height: 24,
  });

  return [
    createLine('line_AB', 'Cạnh AB', pA, pB, false),
    createLine('line_BC', 'Cạnh BC (nét đứt)', pB, pC, true),
    createLine('line_CA', 'Cạnh CA (nét đứt)', pC, pA, true),
    createLine('line_SA', 'Cạnh bên SA', pS, pA, false),
    createLine('line_SB', 'Cạnh bên SB', pS, pB, false),
    createLine('line_SC', 'Cạnh bên SC (nét đứt)', pS, pC, true),
    createText('lbl_S', 'S', { x: pS.x - 6, y: pS.y - 25 }),
    createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y + 4 }),
    createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y + 4 }),
    createText('lbl_C', 'C', { x: pC.x - 4, y: pC.y - 20 }),
  ];
}
