// ==============================================================================
// CH EdTech — Fast Geometry Stamps & Textbook Diagram Generator
// Instant 1-Click Mathematical Diagrams for 2D Geometry, 3D Wireframes & Graphs
// ==============================================================================

import { AnyDrawingObject, ShapeObject, TextObject } from './types';

const LAYER_ID = 'layer_1';

function createLine(
  id: string,
  name: string,
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  dashed: boolean,
  color = '#0284c7',
  width = 2,
  ts = Date.now()
): ShapeObject {
  return {
    id: `${id}_${ts}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    layerId: LAYER_ID,
    visible: true,
    locked: false,
    zIndex: 2,
    type: 'shape',
    shapeType: 'line',
    stroke: {
      color,
      width: dashed ? Math.max(1.5, width - 0.5) : width,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: dashed ? [8, 6] : undefined,
    },
    strokePattern: dashed ? 'dashed' : 'solid',
    fill: { color: 'transparent', opacity: 0, enabled: false },
    transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { x1: p1.x, y1: p1.y, x2: p2.x, y2: p2.y, dashed },
  };
}

function createText(
  id: string,
  text: string,
  pos: { x: number; y: number },
  color = '#0f172a',
  fontSize = 15,
  fontWeight = 'bold',
  ts = Date.now()
): TextObject {
  return {
    id: `${id}_${ts}_${Math.random().toString(36).substring(2, 6)}`,
    name: `Nhãn ${text}`,
    layerId: LAYER_ID,
    visible: true,
    locked: false,
    zIndex: 10,
    type: 'text',
    text,
    fontSize,
    fontFamily: 'Inter, sans-serif',
    fontWeight,
    fillColor: color,
    stroke: { color: 'transparent', width: 0, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    transform: { x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0 },
    width: 28,
    height: 24,
  };
}

function createPointMarker(
  id: string,
  pos: { x: number; y: number },
  color = '#0284c7',
  r = 3.5,
  ts = Date.now()
): ShapeObject {
  return {
    id: `${id}_${ts}_${Math.random().toString(36).substring(2, 6)}`,
    name: 'Điểm',
    layerId: LAYER_ID,
    visible: true,
    locked: false,
    zIndex: 12,
    type: 'shape',
    shapeType: 'circle',
    stroke: { color: '#ffffff', width: 1.5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    fill: { color, opacity: 1, enabled: true },
    transform: { x: pos.x, y: pos.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { radius: r },
  };
}

function createCircleShape(
  id: string,
  name: string,
  center: { x: number; y: number },
  radius: number,
  dashed = false,
  color = '#0284c7',
  width = 2,
  fillColor = 'transparent',
  fillOpacity = 0,
  ts = Date.now()
): ShapeObject {
  return {
    id: `${id}_${ts}_${Math.random().toString(36).substring(2, 6)}`,
    name,
    layerId: LAYER_ID,
    visible: true,
    locked: false,
    zIndex: 3,
    type: 'shape',
    shapeType: 'circle',
    stroke: {
      color,
      width,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
      dashArray: dashed ? [6, 4] : undefined,
    },
    strokePattern: dashed ? 'dashed' : 'solid',
    fill: { color: fillColor, opacity: fillOpacity, enabled: fillOpacity > 0 },
    transform: { x: center.x, y: center.y, scaleX: 1, scaleY: 1, rotation: 0 },
    params: { radius },
  };
}

// ==============================================================================
// 1. 2D GEOMETRY STAMPS
// ==============================================================================

/**
 * Hệ trục tọa độ Oxy hoàn chỉnh với vạch chia đơn vị và mũi tên
 */
export function createCoordinateAxesOxyStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];
  const axisLen = 180;
  const tickStep = 45;

  // Trục Ox (ngang)
  objs.push(createLine('axis_ox', 'Trục hoành Ox', { x: cx - axisLen, y: cy }, { x: cx + axisLen, y: cy }, false, '#475569', 2, ts));
  // Mũi tên trục Ox
  objs.push(createLine('arrow_ox_top', 'Mũi tên Ox', { x: cx + axisLen, y: cy }, { x: cx + axisLen - 10, y: cy - 6 }, false, '#475569', 2, ts));
  objs.push(createLine('arrow_ox_bot', 'Mũi tên Ox', { x: cx + axisLen, y: cy }, { x: cx + axisLen - 10, y: cy + 6 }, false, '#475569', 2, ts));
  objs.push(createText('lbl_x', 'x', { x: cx + axisLen + 8, y: cy - 10 }, '#0f172a', 15, 'bold', ts));

  // Trục Oy (dọc)
  objs.push(createLine('axis_oy', 'Trục tung Oy', { x: cx, y: cy + axisLen }, { x: cx, y: cy - axisLen }, false, '#475569', 2, ts));
  // Mũi tên trục Oy
  objs.push(createLine('arrow_oy_l', 'Mũi tên Oy', { x: cx, y: cy - axisLen }, { x: cx - 6, y: cy - axisLen + 10 }, false, '#475569', 2, ts));
  objs.push(createLine('arrow_oy_r', 'Mũi tên Oy', { x: cx, y: cy - axisLen }, { x: cx + 6, y: cy - axisLen + 10 }, false, '#475569', 2, ts));
  objs.push(createText('lbl_y', 'y', { x: cx + 10, y: cy - axisLen - 12 }, '#0f172a', 15, 'bold', ts));

  // Gốc tọa độ O
  objs.push(createText('lbl_O', 'O', { x: cx - 18, y: cy + 4 }, '#64748b', 14, 'bold', ts));

  // Vạch chia đơn vị trên Ox
  [-2, -1, 1, 2].forEach((n) => {
    const x = cx + n * tickStep;
    objs.push(createLine(`tick_x_${n}`, `Vạch Ox ${n}`, { x, y: cy - 4 }, { x, y: cy + 4 }, false, '#94a3b8', 1.5, ts));
    objs.push(createText(`lbl_x_${n}`, `${n}`, { x: x - 4, y: cy + 8 }, '#64748b', 12, 'normal', ts));
  });

  // Vạch chia đơn vị trên Oy
  [-2, -1, 1, 2].forEach((n) => {
    const y = cy - n * tickStep;
    objs.push(createLine(`tick_y_${n}`, `Vạch Oy ${n}`, { x: cx - 4, y }, { x: cx + 4, y }, false, '#94a3b8', 1.5, ts));
    objs.push(createText(`lbl_y_${n}`, `${n}`, { x: cx - 18, y: y - 8 }, '#64748b', 12, 'normal', ts));
  });

  return objs;
}

/**
 * Tam giác vuông ABC vuông tại A có ký hiệu góc vuông 90°
 */
export function createRightTriangleStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const pA = { x: cx - 100, y: cy + 70 };
  const pB = { x: cx + 120, y: cy + 70 };
  const pC = { x: cx - 100, y: cy - 90 };

  const objs: AnyDrawingObject[] = [];
  objs.push(createLine('line_AB', 'Cạnh đáy AB', pA, pB, false, '#0284c7', 2, ts));
  objs.push(createLine('line_BC', 'Cạnh huyền BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('line_CA', 'Cạnh góc vuông CA', pC, pA, false, '#0284c7', 2, ts));

  // Ký hiệu góc vuông tại A
  const s = 14;
  objs.push(createLine('sq_a1', 'Góc vuông A1', { x: pA.x + s, y: pA.y }, { x: pA.x + s, y: pA.y - s }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_a2', 'Góc vuông A2', { x: pA.x + s, y: pA.y - s }, { x: pA.x, y: pA.y - s }, false, '#10b981', 1.5, ts));

  // Nhãn
  objs.push(createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x - 22, y: pC.y - 18 }, '#0f172a', 16, 'bold', ts));

  return objs;
}

/**
 * Tam giác đều ABC có ký hiệu bằng nhau trên 3 cạnh
 */
export function createEquilateralTriangleStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const a = 120;
  const h = (a * Math.sqrt(3)) / 2;
  const pA = { x: cx, y: cy - (2 * h) / 3 };
  const pB = { x: cx - a, y: cy + h / 3 };
  const pC = { x: cx + a, y: cy + h / 3 };

  const objs: AnyDrawingObject[] = [];
  objs.push(createLine('line_AB', 'Cạnh AB', pA, pB, false, '#0284c7', 2, ts));
  objs.push(createLine('line_BC', 'Cạnh BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('line_CA', 'Cạnh CA', pC, pA, false, '#0284c7', 2, ts));

  objs.push(createText('lbl_A', 'A', { x: pA.x - 6, y: pA.y - 24 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x - 24, y: pB.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }, '#0f172a', 16, 'bold', ts));

  return objs;
}

/**
 * Hình thang vuông ABCD vuông tại A và D
 */
export function createRightTrapezoidStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const pA = { x: cx - 110, y: cy - 70 };
  const pB = { x: cx + 50, y: cy - 70 };
  const pC = { x: cx + 130, y: cy + 70 };
  const pD = { x: cx - 110, y: cy + 70 };

  const objs: AnyDrawingObject[] = [];
  objs.push(createLine('line_AB', 'Đáy nhỏ AB', pA, pB, false, '#0284c7', 2, ts));
  objs.push(createLine('line_BC', 'Cạnh bên BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('line_CD', 'Đáy lớn CD', pC, pD, false, '#0284c7', 2, ts));
  objs.push(createLine('line_DA', 'Cạnh bên vuông góc DA', pD, pA, false, '#0284c7', 2, ts));

  // Góc vuông tại A và D
  const s = 14;
  objs.push(createLine('sq_a1', 'Góc vuông A1', { x: pA.x + s, y: pA.y }, { x: pA.x + s, y: pA.y + s }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_a2', 'Góc vuông A2', { x: pA.x + s, y: pA.y + s }, { x: pA.x, y: pA.y + s }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_d1', 'Góc vuông D1', { x: pD.x + s, y: pD.y }, { x: pD.x + s, y: pD.y - s }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_d2', 'Góc vuông D2', { x: pD.x + s, y: pD.y - s }, { x: pD.x, y: pD.y - s }, false, '#10b981', 1.5, ts));

  objs.push(createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y - 18 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 18 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_D', 'D', { x: pD.x - 22, y: pD.y + 4 }, '#0f172a', 16, 'bold', ts));

  return objs;
}

/**
 * Hình bình hành ABCD
 */
export function createParallelogramStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const pA = { x: cx - 120, y: cy + 60 };
  const pB = { x: cx + 60, y: cy + 60 };
  const pC = { x: cx + 120, y: cy - 60 };
  const pD = { x: cx - 60, y: cy - 60 };

  const objs: AnyDrawingObject[] = [];
  objs.push(createLine('line_AB', 'Cạnh AB', pA, pB, false, '#0284c7', 2, ts));
  objs.push(createLine('line_BC', 'Cạnh BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('line_CD', 'Cạnh CD', pC, pD, false, '#0284c7', 2, ts));
  objs.push(createLine('line_DA', 'Cạnh DA', pD, pA, false, '#0284c7', 2, ts));

  objs.push(createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y - 18 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_D', 'D', { x: pD.x - 22, y: pD.y - 18 }, '#0f172a', 16, 'bold', ts));

  return objs;
}

/**
 * Đường tròn tâm O bán kính R với điểm M trên đường tròn
 */
export function createCircleWithRadiusStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const r = 90;
  const pO = { x: cx, y: cy };
  const pM = { x: cx + r * Math.cos(-Math.PI / 6), y: cy + r * Math.sin(-Math.PI / 6) };

  const circleObj: ShapeObject = {
    id: `circle_${ts}`,
    name: 'Đường tròn (O, R)',
    layerId: LAYER_ID,
    visible: true,
    locked: false,
    zIndex: 2,
    type: 'shape',
    shapeType: 'circle',
    stroke: { color: '#0284c7', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
    fill: { color: '#38bdf8', opacity: 0.08, enabled: true },
    transform: { x: cx - r, y: cy - r, scaleX: 1, scaleY: 1, rotation: 0 },
    boundingBox: { minX: cx - r, minY: cy - r, maxX: cx + r, maxY: cy + r, width: r * 2, height: r * 2, centerX: cx, centerY: cy },
    params: { radius: r },
  };

  const objs: AnyDrawingObject[] = [circleObj];
  objs.push(createLine('line_OM', 'Bán kính OM = R', pO, pM, false, '#f59e0b', 2, ts));
  objs.push(createText('lbl_O', 'O', { x: pO.x - 18, y: pO.y - 6 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_M', 'M', { x: pM.x + 6, y: pM.y - 10 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_R', 'R', { x: (pO.x + pM.x) / 2 - 4, y: (pO.y + pM.y) / 2 - 16 }, '#f59e0b', 13, 'bold', ts));

  return objs;
}

// ==============================================================================
// 2. 3D WIREFRAME SGK STAMPS
// ==============================================================================

/**
 * Khối hộp chữ nhật ABCD.A'B'C'D' chuẩn SGK (đường nét khuất đứt chuẩn xác)
 */
export function createCuboidWireframeStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const w = 150;
  const h = 130;
  const dx = 50;
  const dy = 40;

  // Front face vertices
  const pA = { x: cx - w / 2, y: cy + h / 2 };
  const pB = { x: cx + w / 2, y: cy + h / 2 };
  const pC = { x: cx + w / 2, y: cy - h / 2 };
  const pD = { x: cx - w / 2, y: cy - h / 2 };

  // Back face vertices (offset by dx, -dy)
  const pA1 = { x: pA.x + dx, y: pA.y - dy };
  const pB1 = { x: pB.x + dx, y: pB.y - dy };
  const pC1 = { x: pC.x + dx, y: pC.y - dy };
  const pD1 = { x: pD.x + dx, y: pD.y - dy };

  const objs: AnyDrawingObject[] = [];

  // Front face (all solid)
  objs.push(createLine('box_AB', 'AB', pA, pB, false, '#0284c7', 2, ts));
  objs.push(createLine('box_BC', 'BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('box_CD', 'CD', pC, pD, false, '#0284c7', 2, ts));
  objs.push(createLine('box_DA', 'DA', pD, pA, false, '#0284c7', 2, ts));

  // Top & Right visible connecting edges
  objs.push(createLine('box_DD1', "DD'", pD, pD1, false, '#0284c7', 2, ts));
  objs.push(createLine('box_CC1', "CC'", pC, pC1, false, '#0284c7', 2, ts));
  objs.push(createLine('box_BB1', "BB'", pB, pB1, false, '#0284c7', 2, ts));

  // Back top & right edges (solid)
  objs.push(createLine('box_D1C1', "D'C'", pD1, pC1, false, '#0284c7', 2, ts));
  objs.push(createLine('box_C1B1', "C'B'", pC1, pB1, false, '#0284c7', 2, ts));

  // Hidden edges (dashed)
  objs.push(createLine('box_AA1', "AA'", pA, pA1, true, '#94a3b8', 1.5, ts));
  objs.push(createLine('box_A1D1', "A'D'", pA1, pD1, true, '#94a3b8', 1.5, ts));
  objs.push(createLine('box_A1B1', "A'B'", pA1, pB1, true, '#94a3b8', 1.5, ts));

  // Labels
  objs.push(createText('lbl_A', 'A', { x: pA.x - 20, y: pA.y + 4 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y + 4 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y - 18 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_D', 'D', { x: pD.x - 20, y: pD.y - 18 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_A1', "A'", { x: pA1.x - 12, y: pA1.y - 18 }, '#64748b', 14, 'bold', ts));
  objs.push(createText('lbl_B1', "B'", { x: pB1.x + 8, y: pB1.y - 8 }, '#64748b', 14, 'bold', ts));
  objs.push(createText('lbl_C1', "C'", { x: pC1.x + 6, y: pC1.y - 20 }, '#64748b', 14, 'bold', ts));
  objs.push(createText('lbl_D1', "D'", { x: pD1.x - 8, y: pD1.y - 24 }, '#64748b', 14, 'bold', ts));

  return objs;
}

/**
 * Hình Nón (Cone) chuẩn SGK với đáy elip, trục SO và 2 đường sinh
 */
export function createConeWireframeStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const rx = 110;
  const ry = 35;
  const h = 170;

  const pS = { x: cx, y: cy - h / 2 };
  const pO = { x: cx, y: cy + h / 2 };
  const pA = { x: cx - rx, y: pO.y };
  const pB = { x: cx + rx, y: pO.y };

  const objs: AnyDrawingObject[] = [];

  // Đường sinh SA, SB
  objs.push(createLine('cone_SA', 'Đường sinh SA', pS, pA, false, '#0284c7', 2, ts));
  objs.push(createLine('cone_SB', 'Đường sinh SB', pS, pB, false, '#0284c7', 2, ts));

  // Trục SO (đường cao nét đứt)
  objs.push(createLine('cone_SO', 'Đường cao SO', pS, pO, true, '#10b981', 2, ts));
  // Bán kính đáy OA (nét đứt)
  objs.push(createLine('cone_OA', 'Bán kính đáy r = OA', pO, pA, true, '#f59e0b', 2, ts));

  // Đáy elip: nửa dưới nét liền, nửa trên nét đứt
  // Dùng chuỗi đoạn xấp xỉ nửa elip
  const segs = 16;
  for (let i = 0; i < segs; i++) {
    const a1 = (Math.PI * i) / segs;
    const a2 = (Math.PI * (i + 1)) / segs;
    // Nửa dưới (nhìn thấy, a ∈ [0, π])
    const x1 = cx + rx * Math.cos(a1);
    const y1 = pO.y + ry * Math.sin(a1);
    const x2 = cx + rx * Math.cos(a2);
    const y2 = pO.y + ry * Math.sin(a2);
    objs.push(createLine(`cone_bot_${i}`, 'Đáy trước', { x: x1, y: y1 }, { x: x2, y: y2 }, false, '#0284c7', 2, ts));

    // Nửa trên (khuất nét đứt, a ∈ [π, 2π])
    const u1 = (Math.PI * (segs + i)) / segs;
    const u2 = (Math.PI * (segs + i + 1)) / segs;
    const x3 = cx + rx * Math.cos(u1);
    const y3 = pO.y + ry * Math.sin(u1);
    const x4 = cx + rx * Math.cos(u2);
    const y4 = pO.y + ry * Math.sin(u2);
    objs.push(createLine(`cone_top_${i}`, 'Đáy sau (khuất)', { x: x3, y: y3 }, { x: x4, y: y4 }, true, '#94a3b8', 1.5, ts));
  }

  objs.push(createText('lbl_S', 'S', { x: pS.x - 6, y: pS.y - 24 }, '#f59e0b', 16, 'bold', ts));
  objs.push(createText('lbl_O', 'O', { x: pO.x - 6, y: pO.y + 10 }, '#10b981', 15, 'bold', ts));
  objs.push(createText('lbl_A', 'A', { x: pA.x - 22, y: pA.y - 6 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 6 }, '#0f172a', 15, 'bold', ts));

  return objs;
}

/**
 * Hình Trụ (Cylinder) chuẩn SGK với 2 đáy elip và 2 đường sinh
 */
export function createCylinderWireframeStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const rx = 100;
  const ry = 30;
  const h = 160;

  const pO1 = { x: cx, y: cy - h / 2 }; // Đáy trên
  const pO2 = { x: cx, y: cy + h / 2 }; // Đáy dưới

  const objs: AnyDrawingObject[] = [];

  // Trục O₁O₂ nét đứt
  objs.push(createLine('cyl_axis', 'Trục O₁O₂', pO1, pO2, true, '#10b981', 2, ts));

  // 2 đường sinh bên (nhìn thấy)
  objs.push(createLine('cyl_gen_l', 'Đường sinh trái', { x: cx - rx, y: pO1.y }, { x: cx - rx, y: pO2.y }, false, '#0284c7', 2, ts));
  objs.push(createLine('cyl_gen_r', 'Đường sinh phải', { x: cx + rx, y: pO1.y }, { x: cx + rx, y: pO2.y }, false, '#0284c7', 2, ts));

  // Đáy trên (hoàn toàn nhìn thấy - nét liền)
  const segs = 20;
  for (let i = 0; i < segs; i++) {
    const a1 = (2 * Math.PI * i) / segs;
    const a2 = (2 * Math.PI * (i + 1)) / segs;
    const x1 = cx + rx * Math.cos(a1);
    const y1 = pO1.y + ry * Math.sin(a1);
    const x2 = cx + rx * Math.cos(a2);
    const y2 = pO1.y + ry * Math.sin(a2);
    objs.push(createLine(`cyl_top_${i}`, 'Đáy trên', { x: x1, y: y1 }, { x: x2, y: y2 }, false, '#0284c7', 2, ts));
  }

  // Đáy dưới: nửa trước nét liền, nửa sau nét đứt
  for (let i = 0; i < segs / 2; i++) {
    const a1 = (Math.PI * i) / (segs / 2);
    const a2 = (Math.PI * (i + 1)) / (segs / 2);
    // Nửa trước
    objs.push(
      createLine(
        `cyl_bot_f_${i}`,
        'Đáy dưới trước',
        { x: cx + rx * Math.cos(a1), y: pO2.y + ry * Math.sin(a1) },
        { x: cx + rx * Math.cos(a2), y: pO2.y + ry * Math.sin(a2) },
        false,
        '#0284c7',
        2,
        ts
      )
    );
    // Nửa sau (nét đứt)
    const u1 = Math.PI + (Math.PI * i) / (segs / 2);
    const u2 = Math.PI + (Math.PI * (i + 1)) / (segs / 2);
    objs.push(
      createLine(
        `cyl_bot_b_${i}`,
        'Đáy dưới sau',
        { x: cx + rx * Math.cos(u1), y: pO2.y + ry * Math.sin(u1) },
        { x: cx + rx * Math.cos(u2), y: pO2.y + ry * Math.sin(u2) },
        true,
        '#94a3b8',
        1.5,
        ts
      )
    );
  }

  objs.push(createText('lbl_O1', "O'", { x: pO1.x - 8, y: pO1.y - 24 }, '#10b981', 15, 'bold', ts));
  objs.push(createText('lbl_O2', 'O', { x: pO2.x - 6, y: pO2.y + 10 }, '#10b981', 15, 'bold', ts));

  return objs;
}

// ==============================================================================
// 3. MẶT PHẲNG & ĐƯỜNG THẲNG TRONG KHÔNG GIAN (SGK HÌNH HỌC 11 - 12)
// ==============================================================================

/**
 * Mặt phẳng (P), đường thẳng xiên a qua M, hình chiếu a', đường cao MH ⊥ (P),
 * đường thẳng d ⊂ (P) ⊥ a' (Định lý 3 đường vuông góc - Hình 2 SGK Chuẩn)
 */
export function createPlaneP_ProjectedLineStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // 1. Mặt phẳng (P) hình bình hành không gian
  const pTL = { x: cx - 180, y: cy - 70 };
  const pTR = { x: cx + 200, y: cy - 70 };
  const pBR = { x: cx + 140, y: cy + 85 };
  const pBL = { x: cx - 240, y: cy + 85 };

  objs.push(createLine('plane_top', 'Mặt phẳng P trên', pTL, pTR, false, '#334155', 2, ts));
  objs.push(createLine('plane_right', 'Mặt phẳng P phải', pTR, pBR, false, '#334155', 2, ts));
  objs.push(createLine('plane_bot', 'Mặt phẳng P dưới', pBR, pBL, false, '#334155', 2, ts));
  objs.push(createLine('plane_left', 'Mặt phẳng P trái', pBL, pTL, false, '#334155', 2, ts));

  // Cung tròn góc (P) ở góc dưới bên trái
  const rArc = 32;
  const arcSegments = 8;
  const startAng = 0; // hướng theo cạnh đáy
  const endAng = 0.88; // ~50 độ hướng theo cạnh xiên bên trái
  for (let i = 0; i < arcSegments; i++) {
    const a1 = startAng + ((endAng - startAng) * i) / arcSegments;
    const a2 = startAng + ((endAng - startAng) * (i + 1)) / arcSegments;
    const x1 = pBL.x + rArc * Math.cos(a1);
    const y1 = pBL.y - rArc * Math.sin(a1);
    const x2 = pBL.x + rArc * Math.cos(a2);
    const y2 = pBL.y - rArc * Math.sin(a2);
    objs.push(createLine(`plane_arc_${i}`, 'Cung (P)', { x: x1, y: y1 }, { x: x2, y: y2 }, false, '#334155', 1.8, ts));
  }
  objs.push(createText('lbl_plane_P', '(P)', { x: pBL.x + 14, y: pBL.y - 24 }, '#0f172a', 14, 'bold', ts));

  // 2. Điểm M, hình chiếu H trên (P), đường thẳng xiên a và giao điểm I
  const pM = { x: cx - 40, y: cy - 90 };
  const pH = { x: cx - 40, y: cy + 25 };
  const pI = { x: cx + 60, y: cy + 25 }; // Giao điểm giữa đường xiên a và hình chiếu a'

  // Đường xiên a
  const pATop = { x: cx - 72, y: cy - 146 };
  // Từ trên đến giao điểm I: Nét liền
  objs.push(createLine('line_a_top', 'Đường thẳng a (phần trên)', pATop, pI, false, '#0f172a', 2, ts));

  // Đoạn xuyên qua mặt phẳng từ I đến mép dưới mặt phẳng: Nét đứt (khuất phía dưới mp P)
  const pExitPlane = { x: cx + 96, y: cy + 85 };
  objs.push(createLine('line_a_hidden', 'Đường thẳng a (khuất dưới mp)', pI, pExitPlane, true, '#64748b', 1.8, ts));

  // Đoạn ló ra khỏi mép dưới mặt phẳng: Nét liền
  const pABot = { x: cx + 120, y: cy + 125 };
  objs.push(createLine('line_a_bot', 'Đường thẳng a (phần dưới)', pExitPlane, pABot, false, '#0f172a', 2, ts));

  // Nhãn a và điểm M
  objs.push(createText('lbl_a', 'a', { x: pATop.x - 18, y: pATop.y - 6 }, '#0f172a', 16, 'bold', ts));
  objs.push(createPointMarker('pt_M', pM, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_M', 'M', { x: pM.x + 6, y: pM.y - 18 }, '#0f172a', 15, 'bold', ts));

  // 3. Đường cao MH ⊥ (P)
  objs.push(createLine('line_MH', 'Đoạn vuông góc MH', pM, pH, false, '#0f172a', 2, ts));
  objs.push(createPointMarker('pt_H', pH, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_H', 'H', { x: pH.x - 20, y: pH.y + 6 }, '#0f172a', 15, 'bold', ts));

  // 4. Hình chiếu a' nằm trên mặt phẳng (P) đi qua H và I
  const pAprimeLeft = { x: cx - 110, y: cy + 25 };
  const pAprimeRight = { x: cx + 100, y: cy + 25 };
  objs.push(createLine('line_a_prime', "Hình chiếu a'", pAprimeLeft, pAprimeRight, false, '#0f172a', 2, ts));
  objs.push(createText('lbl_a_prime', "a'", { x: pAprimeLeft.x + 12, y: pAprimeLeft.y - 24 }, '#0f172a', 16, 'bold', ts));

  // 5. Đường thẳng d nằm trong (P) vuông góc với a' tại K
  const pK = { x: cx + 18, y: cy + 25 };
  const pDStart = { x: cx - 16, y: cy + 72 };
  const pDMid = { x: cx + 38, y: cy - 4 };
  const pDEnd = { x: cx + 64, y: cy - 40 };

  // Đoạn d trước giao điểm K: Nét liền
  objs.push(createLine('line_d_1', 'Đường d (trước)', pDStart, pK, false, '#0f172a', 2, ts));
  // Đoạn d nằm khuất sau đường xiên a: Nét đứt
  objs.push(createLine('line_d_hidden', 'Đường d (sau đường a)', pK, pDMid, true, '#64748b', 1.8, ts));
  // Đoạn d phía sau nhô ra: Nét liền
  objs.push(createLine('line_d_2', 'Đường d (sau)', pDMid, pDEnd, false, '#0f172a', 2, ts));
  objs.push(createText('lbl_d', 'd', { x: pDEnd.x - 22, y: pDEnd.y - 14 }, '#0f172a', 15, 'bold', ts));

  // Ký hiệu góc vuông giữa d và a' tại K (theo phối cảnh nghiêng của mp P)
  const sqK1 = { x: pK.x - 10, y: pK.y + 14 };
  const sqK2 = { x: sqK1.x + 12, y: sqK1.y };
  const sqK3 = { x: pK.x + 12, y: pK.y };
  objs.push(createLine('sq_k1', 'Ký hiệu vuông góc d và a1', sqK1, sqK2, false, '#0f172a', 1.5, ts));
  objs.push(createLine('sq_k2', 'Ký hiệu vuông góc d và a2', sqK2, sqK3, false, '#0f172a', 1.5, ts));

  // Chú thích "Hình 2"
  objs.push(createText('lbl_caption_fig2', 'Hình 2', { x: cx - 22, y: cy + 115 }, '#0f172a', 15, 'normal', ts));

  return objs;
}

/**
 * Đường thẳng d vuông góc với mặt phẳng (P) tại điểm H, cắt 2 đường cắt nhau a, b ⊂ (P)
 */
export function createPerpendicularLinePlaneStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // Mặt phẳng (P)
  const pTL = { x: cx - 160, y: cy - 50 };
  const pTR = { x: cx + 180, y: cy - 50 };
  const pBR = { x: cx + 120, y: cy + 75 };
  const pBL = { x: cx - 220, y: cy + 75 };

  objs.push(createLine('p_top', 'Mặt phẳng (P) trên', pTL, pTR, false, '#334155', 2, ts));
  objs.push(createLine('p_right', 'Mặt phẳng (P) phải', pTR, pBR, false, '#334155', 2, ts));
  objs.push(createLine('p_bot', 'Mặt phẳng (P) dưới', pBR, pBL, false, '#334155', 2, ts));
  objs.push(createLine('p_left', 'Mặt phẳng (P) trái', pBL, pTL, false, '#334155', 2, ts));
  objs.push(createText('lbl_P', '(P)', { x: pBL.x + 18, y: pBL.y - 20 }, '#0f172a', 14, 'bold', ts));

  const pH = { x: cx - 20, y: cy + 15 };
  objs.push(createPointMarker('pt_H', pH, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_H', 'H', { x: pH.x - 18, y: pH.y + 6 }, '#0f172a', 15, 'bold', ts));

  // 2 đường thẳng a và b cắt nhau tại H nằm trong (P)
  const pA1 = { x: cx - 120, y: cy + 35 };
  const pA2 = { x: cx + 80, y: cy - 5 };
  objs.push(createLine('line_a', 'Đường thẳng a ⊂ (P)', pA1, pA2, false, '#0284c7', 1.8, ts));
  objs.push(createText('lbl_a', 'a', { x: pA2.x + 6, y: pA2.y - 6 }, '#0284c7', 14, 'bold', ts));

  const pB1 = { x: cx - 80, y: cy - 25 };
  const pB2 = { x: cx + 40, y: cy + 55 };
  objs.push(createLine('line_b', 'Đường thẳng b ⊂ (P)', pB1, pB2, false, '#10b981', 1.8, ts));
  objs.push(createText('lbl_b', 'b', { x: pB2.x + 6, y: pB2.y - 6 }, '#10b981', 14, 'bold', ts));

  // Đường thẳng d ⊥ (P) tại H: Phần trên nét liền, phần dưới xuyên qua (P) nét đứt, ló ra nét liền
  const pDTop = { x: pH.x, y: cy - 130 };
  const pDBotExit = { x: pH.x, y: cy + 75 };
  const pDBot = { x: pH.x, y: cy + 115 };

  objs.push(createLine('line_d_top', 'Đường thẳng d ⊥ (P) (trên)', pDTop, pH, false, '#ef4444', 2.2, ts));
  objs.push(createLine('line_d_mid', 'Đường d (khuất dưới mp)', pH, pDBotExit, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('line_d_bot', 'Đường d (dưới mp)', pDBotExit, pDBot, false, '#ef4444', 2.2, ts));
  objs.push(createText('lbl_d', 'd', { x: pDTop.x + 8, y: pDTop.y - 6 }, '#ef4444', 16, 'bold', ts));

  // Ký hiệu góc vuông tại H
  const s = 12;
  objs.push(createLine('sq_h1', 'Góc vuông 1', { x: pH.x + s, y: pH.y }, { x: pH.x + s, y: pH.y - s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_h2', 'Góc vuông 2', { x: pH.x + s, y: pH.y - s }, { x: pH.x, y: pH.y - s }, false, '#ef4444', 1.5, ts));

  return objs;
}

/**
 * Hai mặt phẳng song song (P) ∥ (Q) và khoảng cách giữa hai mặt phẳng
 */
export function createTwoParallelPlanesStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // Mặt phẳng (P) phía trên
  const dyP = -65;
  const pP_TL = { x: cx - 150, y: cy + dyP - 45 };
  const pP_TR = { x: cx + 170, y: cy + dyP - 45 };
  const pP_BR = { x: cx + 110, y: cy + dyP + 45 };
  const pP_BL = { x: cx - 210, y: cy + dyP + 45 };

  objs.push(createLine('pP_top', 'Mặt phẳng (P) trên', pP_TL, pP_TR, false, '#334155', 2, ts));
  objs.push(createLine('pP_right', 'Mặt phẳng (P) phải', pP_TR, pP_BR, false, '#334155', 2, ts));
  objs.push(createLine('pP_bot', 'Mặt phẳng (P) dưới', pP_BR, pP_BL, false, '#334155', 2, ts));
  objs.push(createLine('pP_left', 'Mặt phẳng (P) trái', pP_BL, pP_TL, false, '#334155', 2, ts));
  objs.push(createText('lbl_plane_P', '(P)', { x: pP_BL.x + 14, y: pP_BL.y - 18 }, '#0f172a', 14, 'bold', ts));

  // Mặt phẳng (Q) phía dưới
  const dyQ = 65;
  const pQ_TL = { x: cx - 150, y: cy + dyQ - 45 };
  const pQ_TR = { x: cx + 170, y: cy + dyQ - 45 };
  const pQ_BR = { x: cx + 110, y: cy + dyQ + 45 };
  const pQ_BL = { x: cx - 210, y: cy + dyQ + 45 };

  objs.push(createLine('pQ_top', 'Mặt phẳng (Q) trên', pQ_TL, pQ_TR, false, '#334155', 2, ts));
  objs.push(createLine('pQ_right', 'Mặt phẳng (Q) phải', pQ_TR, pQ_BR, false, '#334155', 2, ts));
  objs.push(createLine('pQ_bot', 'Mặt phẳng (Q) dưới', pQ_BR, pQ_BL, false, '#334155', 2, ts));
  objs.push(createLine('pQ_left', 'Mặt phẳng (Q) trái', pQ_BL, pQ_TL, false, '#334155', 2, ts));
  objs.push(createText('lbl_plane_Q', '(Q)', { x: pQ_BL.x + 14, y: pQ_BL.y - 18 }, '#0f172a', 14, 'bold', ts));

  // Đoạn vuông góc chung AB: A ∈ (P), B ∈ (Q)
  const pA = { x: cx - 10, y: cy + dyP };
  const pB = { x: cx - 10, y: cy + dyQ };

  objs.push(createLine('line_AB', 'Khoảng cách d(P, Q) = AB', pA, pB, false, '#ef4444', 2.2, ts));
  objs.push(createPointMarker('pt_A', pA, '#0284c7', 3.5, ts));
  objs.push(createPointMarker('pt_B', pB, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_A', 'A', { x: pA.x + 8, y: pA.y - 10 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 6 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_h', 'h', { x: pA.x - 18, y: cy - 8 }, '#ef4444', 15, 'bold', ts));

  // Góc vuông tại A và B
  const s = 10;
  objs.push(createLine('sq_a1', 'Vuông góc A1', { x: pA.x + s, y: pA.y }, { x: pA.x + s, y: pA.y + s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_a2', 'Vuông góc A2', { x: pA.x + s, y: pA.y + s }, { x: pA.x, y: pA.y + s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_b1', 'Vuông góc B1', { x: pB.x + s, y: pB.y }, { x: pB.x + s, y: pB.y - s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_b2', 'Vuông góc B2', { x: pB.x + s, y: pB.y - s }, { x: pB.x, y: pB.y - s }, false, '#ef4444', 1.5, ts));

  return objs;
}

/**
 * Hai mặt phẳng vuông góc (P) ⊥ (Q) giao tuyến c
 */
export function createTwoPerpendicularPlanesStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // Mặt phẳng (Q) nằm ngang
  const pQ_TL = { x: cx - 180, y: cy + 10 };
  const pQ_TR = { x: cx + 180, y: cy + 10 };
  const pQ_BR = { x: cx + 120, y: cy + 95 };
  const pQ_BL = { x: cx - 240, y: cy + 95 };

  objs.push(createLine('pQ_bot', 'Mặt phẳng (Q) dưới', pQ_BR, pQ_BL, false, '#334155', 2, ts));
  objs.push(createLine('pQ_left', 'Mặt phẳng (Q) trái', pQ_BL, pQ_TL, false, '#334155', 2, ts));
  objs.push(createLine('pQ_right', 'Mặt phẳng (Q) phải', pQ_TR, pQ_BR, false, '#334155', 2, ts));
  objs.push(createText('lbl_Q', '(Q)', { x: pQ_BL.x + 14, y: pQ_BL.y - 18 }, '#0f172a', 14, 'bold', ts));

  // Giao tuyến c (đoạn chung)
  const pC_L = { x: cx - 120, y: cy + 10 };
  const pC_R = { x: cx + 150, y: cy + 10 };
  objs.push(createLine('line_c', 'Giao tuyến c', pC_L, pC_R, false, '#0f172a', 2.2, ts));
  objs.push(createText('lbl_c', 'c', { x: pC_R.x + 8, y: pC_R.y - 8 }, '#0f172a', 15, 'bold', ts));

  // Mặt phẳng (P) dựng đứng vuông góc lên trên từ giao tuyến c
  const h = 130;
  const pP_TL = { x: pC_L.x, y: pC_L.y - h };
  const pP_TR = { x: pC_R.x, y: pC_R.y - h };

  objs.push(createLine('pP_top', 'Mặt phẳng (P) trên', pP_TL, pP_TR, false, '#0284c7', 2, ts));
  objs.push(createLine('pP_left', 'Mặt phẳng (P) trái', pP_TL, pC_L, false, '#0284c7', 2, ts));
  objs.push(createLine('pP_right', 'Mặt phẳng (P) phải', pP_TR, pC_R, false, '#0284c7', 2, ts));
  objs.push(createText('lbl_P', '(P)', { x: pP_TL.x + 10, y: pP_TL.y + 20 }, '#0284c7', 14, 'bold', ts));

  // Đường thẳng a ⊂ (P) vuông góc với c tại H => a ⊥ (Q)
  const pH = { x: cx + 10, y: cy + 10 };
  const pATop = { x: pH.x, y: pH.y - 110 };
  objs.push(createLine('line_a', 'Đường thẳng a ⊂ (P) ⊥ c', pATop, pH, false, '#ef4444', 2.2, ts));
  objs.push(createPointMarker('pt_H', pH, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_a', 'a', { x: pATop.x + 8, y: pATop.y }, '#ef4444', 15, 'bold', ts));
  objs.push(createText('lbl_H', 'H', { x: pH.x - 18, y: pH.y + 12 }, '#0f172a', 15, 'bold', ts));

  // Ký hiệu góc vuông tại H
  const s = 12;
  objs.push(createLine('sq_h1', 'Vuông góc H1', { x: pH.x - s, y: pH.y }, { x: pH.x - s, y: pH.y - s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_h2', 'Vuông góc H2', { x: pH.x - s, y: pH.y - s }, { x: pH.x, y: pH.y - s }, false, '#ef4444', 1.5, ts));

  return objs;
}

/**
 * Hệ trục tọa độ không gian Oxyz (Hình học lớp 12)
 * Gồm 3 trục Ox, Oy, Oz, các vectơ đơn vị i, j, k, và điểm M(x0, y0, z0)
 */
export function createCoordinateAxesOxyzStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];
  const pO = { x: cx, y: cy };

  // 1. Trục Oz thẳng đứng lên trên
  const lenZ = 160;
  const pZ = { x: cx, y: cy - lenZ };
  objs.push(createLine('axis_oz', 'Trục Oz', pO, pZ, false, '#0f172a', 2.2, ts));
  // Mũi tên Oz
  objs.push(createLine('arr_oz_l', 'Mũi tên Oz trái', pZ, { x: pZ.x - 6, y: pZ.y + 10 }, false, '#0f172a', 2, ts));
  objs.push(createLine('arr_oz_r', 'Mũi tên Oz phải', pZ, { x: pZ.x + 6, y: pZ.y + 10 }, false, '#0f172a', 2, ts));
  objs.push(createText('lbl_z', 'z', { x: pZ.x + 10, y: pZ.y - 12 }, '#0f172a', 16, 'bold', ts));

  // 2. Trục Oy chếch sang phải
  const lenY = 170;
  const angY = (15 * Math.PI) / 180; // 15 độ chúc xuống hoặc ngang
  const pY = { x: cx + lenY * Math.cos(angY), y: cy + lenY * Math.sin(angY) };
  objs.push(createLine('axis_oy', 'Trục Oy', pO, pY, false, '#0f172a', 2.2, ts));
  // Mũi tên Oy
  objs.push(createLine('arr_oy_1', 'Mũi tên Oy 1', pY, { x: pY.x - 10, y: pY.y - 6 }, false, '#0f172a', 2, ts));
  objs.push(createLine('arr_oy_2', 'Mũi tên Oy 2', pY, { x: pY.x - 10, y: pY.y + 5 }, false, '#0f172a', 2, ts));
  objs.push(createText('lbl_y', 'y', { x: pY.x + 8, y: pY.y - 8 }, '#0f172a', 16, 'bold', ts));

  // 3. Trục Ox chếch sang trái xuống dưới (hình chiếu xiên 135 độ)
  const lenX = 140;
  const angX = (135 * Math.PI) / 180;
  const pX = { x: cx + lenX * Math.cos(angX), y: cy - lenX * Math.sin(angX) };
  objs.push(createLine('axis_ox', 'Trục Ox', pO, pX, false, '#0f172a', 2.2, ts));
  // Mũi tên Ox
  objs.push(createLine('arr_ox_1', 'Mũi tên Ox 1', pX, { x: pX.x + 8, y: pX.y - 8 }, false, '#0f172a', 2, ts));
  objs.push(createLine('arr_ox_2', 'Mũi tên Ox 2', pX, { x: pX.x + 11, y: pX.y + 4 }, false, '#0f172a', 2, ts));
  objs.push(createText('lbl_x', 'x', { x: pX.x - 20, y: pX.y + 4 }, '#0f172a', 16, 'bold', ts));

  // Gốc tọa độ O
  objs.push(createPointMarker('pt_O', pO, '#0f172a', 3, ts));
  objs.push(createText('lbl_O', 'O', { x: pO.x - 18, y: pO.y + 4 }, '#0f172a', 15, 'bold', ts));

  // Vectơ đơn vị k trên Oz
  const pK_vec = { x: cx, y: cy - 45 };
  objs.push(createLine('vec_k', 'Vectơ k', pO, pK_vec, false, '#ef4444', 2.8, ts));
  objs.push(createText('lbl_k', 'k⃗', { x: pK_vec.x - 18, y: pK_vec.y - 6 }, '#ef4444', 14, 'bold', ts));

  // Vectơ đơn vị j trên Oy
  const pJ_vec = { x: cx + 45 * Math.cos(angY), y: cy + 45 * Math.sin(angY) };
  objs.push(createLine('vec_j', 'Vectơ j', pO, pJ_vec, false, '#10b981', 2.8, ts));
  objs.push(createText('lbl_j', 'j⃗', { x: pJ_vec.x + 4, y: pJ_vec.y - 12 }, '#10b981', 14, 'bold', ts));

  // Vectơ đơn vị i trên Ox
  const pI_vec = { x: cx + 45 * Math.cos(angX), y: cy - 45 * Math.sin(angX) };
  objs.push(createLine('vec_i', 'Vectơ i', pO, pI_vec, false, '#3b82f6', 2.8, ts));
  objs.push(createText('lbl_i', 'i⃗', { x: pI_vec.x - 18, y: pI_vec.y - 8 }, '#3b82f6', 14, 'bold', ts));

  // Điểm M(x0, y0, z0) và các đường dóng hình hộp tọa độ (nét đứt)
  const pMx = { x: cx - 40, y: cy + 40 }; // chiếu lên Ox
  const pMy = { x: cx + 70, y: cy + 18 }; // chiếu lên Oy
  const pMxy = { x: pMx.x + 70, y: pMx.y + 18 }; // chiếu lên mp (Oxy)
  const pMz = { x: cx, y: cy - 70 }; // chiếu lên Oz
  const pM = { x: pMxy.x, y: pMxy.y - 70 }; // Điểm M không gian

  objs.push(createLine('proj_1', 'Dóng Ox -> Oxy', pMx, pMxy, true, '#94a3b8', 1.5, ts));
  objs.push(createLine('proj_2', 'Dóng Oy -> Oxy', pMy, pMxy, true, '#94a3b8', 1.5, ts));
  objs.push(createLine('proj_3', 'Dóng Mxy -> M', pMxy, pM, true, '#94a3b8', 1.5, ts));
  objs.push(createLine('proj_4', 'Dóng Oz -> M', pMz, pM, true, '#94a3b8', 1.5, ts));

  objs.push(createPointMarker('pt_M', pM, '#f59e0b', 4, ts));
  objs.push(createPointMarker('pt_Mxy', pMxy, '#94a3b8', 2.5, ts));
  objs.push(createText('lbl_M', "M(x₀, y₀, z₀)", { x: pM.x + 8, y: pM.y - 8 }, '#f59e0b', 14, 'bold', ts));
  objs.push(createText('lbl_Mxy', "M'", { x: pMxy.x + 6, y: pMxy.y + 2 }, '#94a3b8', 13, 'normal', ts));

  return objs;
}

/**
 * Khối cầu (O, R) chuẩn SGK với đường tròn lớn, xích đạo elip và bán kính OM
 */
export function createSphereWireframeStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const r = 100;
  const ry = 30;
  const objs: AnyDrawingObject[] = [];

  // Vòng tròn bao ngoài (nét liền)
  const circleObj = createCircleShape('sphere_main', 'Đường tròn lớn mặt cầu', { x: cx, y: cy }, r, false, '#0284c7', 2, '#38bdf8', 0.05, ts);
  objs.push(circleObj);

  // Vòng xích đạo: nửa trước nét liền, nửa sau nét đứt
  const segs = 20;
  for (let i = 0; i < segs / 2; i++) {
    const a1 = (Math.PI * i) / (segs / 2);
    const a2 = (Math.PI * (i + 1)) / (segs / 2);
    // Nửa dưới/trước (nhìn thấy)
    objs.push(
      createLine(
        `eq_front_${i}`,
        'Xích đạo trước',
        { x: cx + r * Math.cos(a1), y: cy + ry * Math.sin(a1) },
        { x: cx + r * Math.cos(a2), y: cy + ry * Math.sin(a2) },
        false,
        '#0284c7',
        1.8,
        ts
      )
    );
    // Nửa trên/sau (khuất nét đứt)
    const u1 = Math.PI + (Math.PI * i) / (segs / 2);
    const u2 = Math.PI + (Math.PI * (i + 1)) / (segs / 2);
    objs.push(
      createLine(
        `eq_back_${i}`,
        'Xích đạo sau (khuất)',
        { x: cx + r * Math.cos(u1), y: cy + ry * Math.sin(u1) },
        { x: cx + r * Math.cos(u2), y: cy + ry * Math.sin(u2) },
        true,
        '#94a3b8',
        1.5,
        ts
      )
    );
  }

  // Tâm O
  const pO = { x: cx, y: cy };
  objs.push(createPointMarker('pt_O', pO, '#ef4444', 3.5, ts));
  objs.push(createText('lbl_O', 'O', { x: pO.x - 16, y: pO.y - 14 }, '#ef4444', 15, 'bold', ts));

  // Bán kính R từ tâm O ra điểm M trên xích đạo
  const pM = { x: cx + r, y: cy };
  objs.push(createLine('radius_OM', 'Bán kính OM = R', pO, pM, true, '#f59e0b', 2, ts));
  objs.push(createPointMarker('pt_M', pM, '#0284c7', 3.5, ts));
  objs.push(createText('lbl_M', 'M', { x: pM.x + 8, y: pM.y - 6 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_R', 'R', { x: cx + r / 2 - 4, y: cy - 14 }, '#f59e0b', 14, 'bold', ts));

  // Trục thẳng đứng đi qua hai cực Bắc - Nam nét đứt
  objs.push(createLine('axis_NS', 'Trục Bắc Nam', { x: cx, y: cy - r }, { x: cx, y: cy + r }, true, '#94a3b8', 1.5, ts));

  return objs;
}

/**
 * Hình chóp cụt tứ giác ABCD.A'B'C'D' chuẩn SGK
 */
export function createTruncatedPyramidStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // Đáy dưới lớn ABCD
  const pA = { x: cx - 140, y: cy + 40 };
  const pB = { x: cx + 120, y: cy + 40 };
  const pC = { x: cx + 170, y: cy + 110 };
  const pD = { x: cx - 90, y: cy + 110 };

  // Đáy trên nhỏ A'B'C'D'
  const h = 130;
  const scale = 0.5;
  const pA1 = { x: cx - 140 * scale, y: cy + 40 * scale - h };
  const pB1 = { x: cx + 120 * scale, y: cy + 40 * scale - h };
  const pC1 = { x: cx + 170 * scale, y: cy + 110 * scale - h };
  const pD1 = { x: cx - 90 * scale, y: cy + 110 * scale - h };

  // Đáy dưới: AB, AD nét đứt (khuất); BC, CD nét liền
  objs.push(createLine('tpyr_AB', 'AB', pA, pB, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('tpyr_AD', 'AD', pA, pD, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('tpyr_BC', 'BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_CD', 'CD', pC, pD, false, '#0284c7', 2, ts));

  // Đáy trên: hoàn toàn nhìn thấy - nét liền
  objs.push(createLine('tpyr_A1B1', "A'B'", pA1, pB1, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_B1C1', "B'C'", pB1, pC1, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_C1D1', "C'D'", pC1, pD1, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_D1A1', "D'A'", pD1, pA1, false, '#0284c7', 2, ts));

  // Các cạnh bên: AA' nét đứt; BB', CC', DD' nét liền
  objs.push(createLine('tpyr_AA1', "AA'", pA, pA1, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('tpyr_BB1', "BB'", pB, pB1, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_CC1', "CC'", pC, pC1, false, '#0284c7', 2, ts));
  objs.push(createLine('tpyr_DD1', "DD'", pD, pD1, false, '#0284c7', 2, ts));

  // Nhãn các đỉnh
  objs.push(createText('lbl_A', 'A', { x: pA.x - 20, y: pA.y - 8 }, '#64748b', 14, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 8 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_D', 'D', { x: pD.x - 20, y: pD.y + 4 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_A1', "A'", { x: pA1.x - 18, y: pA1.y - 18 }, '#0284c7', 14, 'bold', ts));
  objs.push(createText('lbl_B1', "B'", { x: pB1.x + 8, y: pB1.y - 18 }, '#0284c7', 14, 'bold', ts));
  objs.push(createText('lbl_C1', "C'", { x: pC1.x + 8, y: pC1.y - 6 }, '#0284c7', 14, 'bold', ts));
  objs.push(createText('lbl_D1', "D'", { x: pD1.x - 18, y: pD1.y - 6 }, '#0284c7', 14, 'bold', ts));

  return objs;
}

/**
 * Hình lăng trụ xiên ABC.A'B'C'
 */
export function createObliquePrismStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  // Đáy dưới ABC
  const pA = { x: cx - 120, y: cy + 40 };
  const pB = { x: cx + 40, y: cy + 40 };
  const pC = { x: cx - 30, y: cy + 95 };

  // Đáy trên A'B'C' bị xiên chéo sang phải lên trên: vector dịch chuyển (dx = 60, dy = -140)
  const dx = 60;
  const dy = -140;
  const pA1 = { x: pA.x + dx, y: pA.y + dy };
  const pB1 = { x: pB.x + dx, y: pB.y + dy };
  const pC1 = { x: pC.x + dx, y: pC.y + dy };

  // Đáy dưới: AB nét đứt, BC và CA nét liền
  objs.push(createLine('obl_AB', 'AB', pA, pB, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('obl_BC', 'BC', pB, pC, false, '#0284c7', 2, ts));
  objs.push(createLine('obl_CA', 'CA', pC, pA, false, '#0284c7', 2, ts));

  // Đáy trên: nét liền
  objs.push(createLine('obl_A1B1', "A'B'", pA1, pB1, false, '#0284c7', 2, ts));
  objs.push(createLine('obl_B1C1', "B'C'", pB1, pC1, false, '#0284c7', 2, ts));
  objs.push(createLine('obl_C1A1', "C'A'", pC1, pA1, false, '#0284c7', 2, ts));

  // Cạnh bên xiên: AA' nét đứt, BB' và CC' nét liền
  objs.push(createLine('obl_AA1', "AA'", pA, pA1, true, '#94a3b8', 1.8, ts));
  objs.push(createLine('obl_BB1', "BB'", pB, pB1, false, '#0284c7', 2, ts));
  objs.push(createLine('obl_CC1', "CC'", pC, pC1, false, '#0284c7', 2, ts));

  // Nhãn
  objs.push(createText('lbl_A', 'A', { x: pA.x - 20, y: pA.y - 8 }, '#64748b', 14, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x + 8, y: pB.y - 6 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x - 8, y: pC.y + 8 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_A1', "A'", { x: pA1.x - 18, y: pA1.y - 18 }, '#0284c7', 14, 'bold', ts));
  objs.push(createText('lbl_B1', "B'", { x: pB1.x + 8, y: pB1.y - 18 }, '#0284c7', 14, 'bold', ts));
  objs.push(createText('lbl_C1', "C'", { x: pC1.x + 8, y: pC1.y - 4 }, '#0284c7', 14, 'bold', ts));

  return objs;
}

// ==============================================================================
// 4. HÌNH HỌC PHẲNG CHUYÊN SÂU (SGK HÌNH HỌC 7, 8, 9, 10)
// ==============================================================================

/**
 * Hai tiếp tuyến cắt nhau từ điểm M đến đường tròn (O) tại A và B (Lớp 9)
 */
export function createTangentCircleStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];
  const r = 85;
  const pO = { x: cx - 60, y: cy };
  const pM = { x: cx + 150, y: cy };

  // Đường tròn (O, R)
  objs.push(createCircleShape('tangent_circle', 'Đường tròn (O)', pO, r, false, '#0284c7', 2, '#38bdf8', 0.08, ts));

  // Tọa độ 2 tiếp điểm A và B: d = OM = 210, cos(alpha) = r/d = 85/210
  const d = pM.x - pO.x;
  const alpha = Math.acos(r / d);
  const pA = { x: pO.x + r * Math.cos(alpha), y: pO.y - r * Math.sin(alpha) };
  const pB = { x: pO.x + r * Math.cos(alpha), y: pO.y + r * Math.sin(alpha) };

  // Tiếp tuyến MA, MB
  objs.push(createLine('tangent_MA', 'Tiếp tuyến MA', pM, pA, false, '#ef4444', 2, ts));
  objs.push(createLine('tangent_MB', 'Tiếp tuyến MB', pM, pB, false, '#ef4444', 2, ts));

  // Bán kính OA, OB
  objs.push(createLine('radius_OA', 'Bán kính OA', pO, pA, false, '#10b981', 1.8, ts));
  objs.push(createLine('radius_OB', 'Bán kính OB', pO, pB, false, '#10b981', 1.8, ts));

  // Đoạn nối OM (trục đối xứng)
  objs.push(createLine('line_OM', 'Đoạn OM', pO, pM, true, '#64748b', 1.6, ts));

  // Ký hiệu vuông góc tại A: OA ⊥ MA
  const s = 12;
  const uA = { x: (pM.x - pA.x) / 180, y: (pM.y - pA.y) / 180 };
  const vA = { x: (pO.x - pA.x) / r, y: (pO.y - pA.y) / r };
  objs.push(createLine('sq_a1', 'Vuông góc A1', { x: pA.x + s * uA.x, y: pA.y + s * uA.y }, { x: pA.x + s * (uA.x + vA.x), y: pA.y + s * (uA.y + vA.y) }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_a2', 'Vuông góc A2', { x: pA.x + s * (uA.x + vA.x), y: pA.y + s * (uA.y + vA.y) }, { x: pA.x + s * vA.x, y: pA.y + s * vA.y }, false, '#10b981', 1.5, ts));

  // Ký hiệu vuông góc tại B: OB ⊥ MB
  const uB = { x: (pM.x - pB.x) / 180, y: (pM.y - pB.y) / 180 };
  const vB = { x: (pO.x - pB.x) / r, y: (pO.y - pB.y) / r };
  objs.push(createLine('sq_b1', 'Vuông góc B1', { x: pB.x + s * uB.x, y: pB.y + s * uB.y }, { x: pB.x + s * (uB.x + vB.x), y: pB.y + s * (uB.y + vB.y) }, false, '#10b981', 1.5, ts));
  objs.push(createLine('sq_b2', 'Vuông góc B2', { x: pB.x + s * (uB.x + vB.x), y: pB.y + s * (uB.y + vB.y) }, { x: pB.x + s * vB.x, y: pB.y + s * vB.y }, false, '#10b981', 1.5, ts));

  // Các điểm & nhãn
  objs.push(createPointMarker('pt_O', pO, '#0284c7', 3.5, ts));
  objs.push(createPointMarker('pt_M', pM, '#ef4444', 3.5, ts));
  objs.push(createPointMarker('pt_A', pA, '#10b981', 3.5, ts));
  objs.push(createPointMarker('pt_B', pB, '#10b981', 3.5, ts));

  objs.push(createText('lbl_O', 'O', { x: pO.x - 22, y: pO.y - 8 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_M', 'M', { x: pM.x + 8, y: pM.y - 8 }, '#ef4444', 15, 'bold', ts));
  objs.push(createText('lbl_A', 'A', { x: pA.x - 6, y: pA.y - 24 }, '#0f172a', 15, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x - 6, y: pB.y + 8 }, '#0f172a', 15, 'bold', ts));

  return objs;
}

/**
 * Tứ giác nội tiếp đường tròn ABCD (Lớp 9)
 */
export function createInscribedQuadrilateralStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];
  const r = 110;
  const pO = { x: cx, y: cy };

  // Đường tròn ngoại tiếp (O)
  objs.push(createCircleShape('inscr_circle', 'Đường tròn ngoại tiếp (O)', pO, r, false, '#0284c7', 2, '#38bdf8', 0.05, ts));

  // 4 đỉnh trên đường tròn
  const aA = -0.75 * Math.PI; // trên bên trái
  const aB = -0.2 * Math.PI; // trên bên phải
  const aC = 0.3 * Math.PI; // dưới bên phải
  const aD = 0.85 * Math.PI; // dưới bên trái

  const pA = { x: pO.x + r * Math.cos(aA), y: pO.y + r * Math.sin(aA) };
  const pB = { x: pO.x + r * Math.cos(aB), y: pO.y + r * Math.sin(aB) };
  const pC = { x: pO.x + r * Math.cos(aC), y: pO.y + r * Math.sin(aC) };
  const pD = { x: pO.x + r * Math.cos(aD), y: pO.y + r * Math.sin(aD) };

  // 4 cạnh tứ giác
  objs.push(createLine('quad_AB', 'Cạnh AB', pA, pB, false, '#0f172a', 2, ts));
  objs.push(createLine('quad_BC', 'Cạnh BC', pB, pC, false, '#0f172a', 2, ts));
  objs.push(createLine('quad_CD', 'Cạnh CD', pC, pD, false, '#0f172a', 2, ts));
  objs.push(createLine('quad_DA', 'Cạnh DA', pD, pA, false, '#0f172a', 2, ts));

  // 2 đường chéo AC và BD
  objs.push(createLine('diag_AC', 'Đường chéo AC', pA, pC, true, '#8b5cf6', 1.6, ts));
  objs.push(createLine('diag_BD', 'Đường chéo BD', pB, pD, true, '#8b5cf6', 1.6, ts));

  // Điểm & nhãn
  [
    { name: 'A', pt: pA, dx: -20, dy: -18 },
    { name: 'B', pt: pB, dx: 8, dy: -18 },
    { name: 'C', pt: pC, dx: 8, dy: 6 },
    { name: 'D', pt: pD, dx: -20, dy: 6 },
  ].forEach((item) => {
    objs.push(createPointMarker(`pt_${item.name}`, item.pt, '#0284c7', 3.5, ts));
    objs.push(createText(`lbl_${item.name}`, item.name, { x: item.pt.x + item.dx, y: item.pt.y + item.dy }, '#0f172a', 15, 'bold', ts));
  });

  objs.push(createPointMarker('pt_O', pO, '#ef4444', 3, ts));
  objs.push(createText('lbl_O', 'O', { x: pO.x - 16, y: pO.y - 12 }, '#ef4444', 14, 'bold', ts));

  return objs;
}

/**
 * Tam giác ABC với 3 đường đặc biệt: Đường cao AH, Trung tuyến AM, Phân giác AD
 */
export function createTriangleSpecialLinesStamp(cx = 560, cy = 380): AnyDrawingObject[] {
  const ts = Date.now();
  const objs: AnyDrawingObject[] = [];

  const pA = { x: cx - 30, y: cy - 100 };
  const pB = { x: cx - 150, y: cy + 80 };
  const pC = { x: cx + 150, y: cy + 80 };

  // 3 cạnh tam giác ABC
  objs.push(createLine('tri_AB', 'Cạnh AB', pA, pB, false, '#0f172a', 2, ts));
  objs.push(createLine('tri_BC', 'Cạnh BC', pB, pC, false, '#0f172a', 2, ts));
  objs.push(createLine('tri_CA', 'Cạnh CA', pC, pA, false, '#0f172a', 2, ts));

  // 1. Đường cao AH (vuông góc BC tại H)
  const pH = { x: pA.x, y: pB.y };
  objs.push(createLine('line_AH', 'Đường cao AH', pA, pH, false, '#ef4444', 2, ts));
  // Ký hiệu góc vuông tại H
  const s = 12;
  objs.push(createLine('sq_h1', 'Vuông góc H1', { x: pH.x + s, y: pH.y }, { x: pH.x + s, y: pH.y - s }, false, '#ef4444', 1.5, ts));
  objs.push(createLine('sq_h2', 'Vuông góc H2', { x: pH.x + s, y: pH.y - s }, { x: pH.x, y: pH.y - s }, false, '#ef4444', 1.5, ts));

  // 2. Đường trung tuyến AM (M là trung điểm BC)
  const pM = { x: (pB.x + pC.x) / 2, y: pB.y };
  objs.push(createLine('line_AM', 'Đường trung tuyến AM', pA, pM, false, '#10b981', 1.8, ts));

  // 3. Đường phân giác trong AD
  // Tọa độ D theo công thức phân giác: D = (b*B + c*C)/(b + c)
  const cLen = Math.hypot(pA.x - pB.x, pA.y - pB.y);
  const bLen = Math.hypot(pA.x - pC.x, pA.y - pC.y);
  const pD = { x: (bLen * pB.x + cLen * pC.x) / (bLen + cLen), y: pB.y };
  objs.push(createLine('line_AD', 'Đường phân giác trong AD', pA, pD, false, '#8b5cf6', 1.8, ts));

  // Điểm & nhãn
  objs.push(createPointMarker('pt_A', pA, '#0284c7', 3.5, ts));
  objs.push(createPointMarker('pt_B', pB, '#0284c7', 3.5, ts));
  objs.push(createPointMarker('pt_C', pC, '#0284c7', 3.5, ts));
  objs.push(createPointMarker('pt_H', pH, '#ef4444', 3.5, ts));
  objs.push(createPointMarker('pt_M', pM, '#10b981', 3.5, ts));
  objs.push(createPointMarker('pt_D', pD, '#8b5cf6', 3.5, ts));

  objs.push(createText('lbl_A', 'A', { x: pA.x - 6, y: pA.y - 24 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_B', 'B', { x: pB.x - 22, y: pB.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_C', 'C', { x: pC.x + 8, y: pC.y + 4 }, '#0f172a', 16, 'bold', ts));
  objs.push(createText('lbl_H', 'H', { x: pH.x - 6, y: pH.y + 12 }, '#ef4444', 14, 'bold', ts));
  objs.push(createText('lbl_D', 'D', { x: pD.x - 4, y: pD.y + 12 }, '#8b5cf6', 14, 'bold', ts));
  objs.push(createText('lbl_M', 'M', { x: pM.x - 4, y: pM.y + 12 }, '#10b981', 14, 'bold', ts));

  return objs;
}

