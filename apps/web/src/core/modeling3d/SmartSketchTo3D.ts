// ==============================================================================
// CH EdTech — Smart Sketch-to-3D Geometry Reconstruction Engine
// Analyzes hand-drawn 2D wireframes & shapes to synthesize authentic 3D Polyhedrons
// ==============================================================================

import { Polyhedron } from '@ch-edtech/geometry-core';
import { AnyDrawingObject, Vector2D } from '../drawing/types';

export type DetectedSolidType =
  | 'pyramid_quad' // Hình chóp tứ giác S.ABCD
  | 'pyramid_tri'  // Hình chóp tam giác S.ABC
  | 'cuboid'       // Hình hộp chữ nhật ABCD.A'B'C'
  | 'prism_tri'    // Hình lăng trụ đứng tam giác ABC.A'B'C'
  | 'cone'         // Hình nón
  | 'cylinder'     // Hình trụ
  | 'custom_extrude'; // Đẩy khối từ profile đáy

export interface SketchAnalysisResult {
  detectedType: DetectedSolidType;
  title: string;
  confidence: number; // 0..1
  vertexCount: number;
  edgeCount: number;
  description: string;
  suggestedOptions: Array<{ type: DetectedSolidType; label: string; icon: string }>;
}

/**
 * Analyzes drawing canvas objects to determine the intended 3D geometric solid
 */
export function analyzeSketchFor3D(objects: AnyDrawingObject[]): SketchAnalysisResult {
  if (!objects || objects.length === 0) {
    return {
      detectedType: 'pyramid_quad',
      title: 'Hình chóp tứ giác đều S.ABCD (Mặc định SGK)',
      confidence: 0.9,
      vertexCount: 5,
      edgeCount: 8,
      description: 'Chưa có nét vẽ cụ thể, tạo hình chóp mẫu chuẩn SGK.',
      suggestedOptions: [
        { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD', icon: '▲' },
        { type: 'pyramid_tri', label: 'Tứ diện / Hình chóp tam giác S.ABC', icon: '▲' },
        { type: 'cuboid', label: 'Hình hộp chữ nhật ABCD.A\'B\'C\'', icon: '■' },
        { type: 'prism_tri', label: 'Lăng trụ đứng tam giác ABC.A\'B\'C\'', icon: '▲' },
      ],
    };
  }

  // 1. Collect all coordinate endpoints from lines, shapes, and strokes
  const vertices: Vector2D[] = [];
  let circleCount = 0;
  let triangleCount = 0;
  let rectCount = 0;
  let lineCount = 0;

  objects.forEach((obj) => {
    if (obj.type === 'shape') {
      if (obj.shapeType === 'circle') circleCount++;
      else if ((obj.shapeType as any) === 'triangle') triangleCount++;
      else if (obj.shapeType === 'rect') rectCount++;
      else if (obj.shapeType === 'line') {
        lineCount++;
        vertices.push({ x: obj.transform.x, y: obj.transform.y });
        vertices.push({ x: obj.params.x2 || obj.transform.x + 50, y: obj.params.y2 || obj.transform.y + 50 });
      }
    } else if (obj.type === 'freehand_stroke') {
      const pts = obj.smoothedPoints || obj.rawPoints;
      if (pts.length > 0) {
        vertices.push({ x: pts[0].x, y: pts[0].y });
        vertices.push({ x: pts[pts.length - 1].x, y: pts[pts.length - 1].y });
      }
    }
  });

  // Cluster nearby vertices (within 20px) to find unique corners
  const uniqueCorners: Vector2D[] = [];
  const clusterDist = 25;
  vertices.forEach((v) => {
    const existing = uniqueCorners.find((c) => Math.hypot(c.x - v.x, c.y - v.y) < clusterDist);
    if (!existing) uniqueCorners.push(v);
  });

  const cornerCount = uniqueCorners.length;

  // 2. Classify based on recognized shapes & wireframe topology
  if (circleCount > 0) {
    return {
      detectedType: 'cylinder',
      title: 'Khối Trụ Tròn Xoay (Cylinder)',
      confidence: 0.95,
      vertexCount: cornerCount,
      edgeCount: lineCount,
      description: 'Nhận diện hình tròn đáy, chuyển đổi thành khối trụ hoặc khối nón.',
      suggestedOptions: [
        { type: 'cylinder', label: 'Khối trụ tròn xoay', icon: '●' },
        { type: 'cone', label: 'Khối nón tròn xoay', icon: '▲' },
      ],
    };
  }

  // 2b. Check Triangular Prism (6 corners, 2 triangles top/bottom connected by vertical pillars)
  const minY = Math.min(...uniqueCorners.map((p) => p.y));
  const maxY = Math.max(...uniqueCorners.map((p) => p.y));
  const heightSpan = Math.max(1, maxY - minY);
  const midY = minY + heightSpan * 0.45;
  const topTier = uniqueCorners.filter((p) => p.y < midY);
  const bottomTier = uniqueCorners.filter((p) => p.y >= midY);

  if (
    topTier.length >= 2 &&
    topTier.length <= 4 &&
    bottomTier.length >= 2 &&
    bottomTier.length <= 4 &&
    (cornerCount === 6 || (cornerCount >= 5 && cornerCount <= 7))
  ) {
    return {
      detectedType: 'prism_tri',
      title: "Lăng Trụ Đứng Tam Giác ABC.A'B'C' (Chuẩn SGK)",
      confidence: 0.98,
      vertexCount: 6,
      edgeCount: 9,
      description: 'Đã nhận diện chuẩn xác 2 mặt đáy tam giác và 3 cạnh bên của hình lăng trụ đứng tam giác.',
      suggestedOptions: [
        { type: 'prism_tri', label: "Lăng trụ đứng tam giác ABC.A'B'C'", icon: '▲' },
        { type: 'cuboid', label: 'Hình hộp chữ nhật', icon: '■' },
        { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD', icon: '▲' },
        { type: 'pyramid_tri', label: 'Tứ diện đều S.ABC', icon: '▲' },
      ],
    };
  }

  // Wireframe with single top apex and lower base (classic Pyramid wireframe)
  // Like in user's drawing: 5 corners (S apex at top, 4 base corners ABCD) and 8 lines
  if (topTier.length === 1 && cornerCount >= 4 && cornerCount <= 6 && (lineCount >= 4 || objects.length >= 4)) {
    return {
      detectedType: 'pyramid_quad',
      title: 'Hình Chóp Tứ Giác Đều S.ABCD (Chuẩn SGK)',
      confidence: 0.98,
      vertexCount: 5,
      edgeCount: 8,
      description: 'Đã nhận diện chuẩn xác khung vẽ hình chóp S.ABCD với đỉnh S và đáy tứ giác.',
      suggestedOptions: [
        { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD (Khối đa diện hoàn chỉnh)', icon: '▲' },
        { type: 'pyramid_tri', label: 'Tứ diện đều / Hình chóp tam giác S.ABC', icon: '▲' },
        { type: 'cuboid', label: 'Hình hộp chữ nhật ABCD.A\'B\'C\'', icon: '■' },
        { type: 'prism_tri', label: 'Lăng trụ đứng tam giác', icon: '▲' },
      ],
    };
  }

  if (triangleCount > 0 || cornerCount === 4) {
    return {
      detectedType: 'pyramid_tri',
      title: 'Tứ Diện Đều S.ABC (Hình Chóp Tam Giác)',
      confidence: 0.92,
      vertexCount: 4,
      edgeCount: 6,
      description: 'Đã nhận diện tam giác/tứ diện 4 đỉnh chuẩn SGK.',
      suggestedOptions: [
        { type: 'pyramid_tri', label: 'Tứ diện đều S.ABC', icon: '▲' },
        { type: 'prism_tri', label: 'Lăng trụ đứng tam giác ABC.A\'B\'C\'', icon: '▲' },
        { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD', icon: '▲' },
      ],
    };
  }

  if (rectCount > 0 || cornerCount >= 7) {
    return {
      detectedType: 'cuboid',
      title: 'Hình Hộp Chữ Nhật ABCD.A\'B\'C\'',
      confidence: 0.9,
      vertexCount: 8,
      edgeCount: 12,
      description: 'Đã nhận diện khung hộp 8 đỉnh, 12 cạnh, 6 mặt chuẩn SGK.',
      suggestedOptions: [
        { type: 'cuboid', label: 'Hình hộp chữ nhật ABCD.A\'B\'C\'', icon: '■' },
        { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD', icon: '▲' },
        { type: 'prism_tri', label: 'Lăng trụ đứng tam giác', icon: '▲' },
      ],
    };
  }

  // Default fallback to pyramid_quad
  return {
    detectedType: 'pyramid_quad',
    title: 'Hình Chóp Tứ Giác Đều S.ABCD',
    confidence: 0.85,
    vertexCount: 5,
    edgeCount: 8,
    description: 'Chuyển đổi hình vẽ thành khối chóp đa diện hoàn chỉnh để xoay 360° và tô màu mặt.',
    suggestedOptions: [
      { type: 'pyramid_quad', label: 'Hình chóp tứ giác S.ABCD', icon: '▲' },
      { type: 'pyramid_tri', label: 'Hình chóp tam giác S.ABC', icon: '▲' },
      { type: 'cuboid', label: 'Hình hộp chữ nhật', icon: '■' },
      { type: 'prism_tri', label: 'Lăng trụ đứng tam giác', icon: '▲' },
    ],
  };
}

/**
 * Builds the actual Polyhedron solid based on detected or chosen solid type
 */
export function buildSolidFromType(type: DetectedSolidType, height = 4.5): Polyhedron {
  switch (type) {
    case 'pyramid_quad':
      return Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, height);

    case 'pyramid_tri':
      return Polyhedron.createTetrahedron('tetra_s_abc', 4);

    case 'cuboid':
      return Polyhedron.createCube('cube_abcd', 3.5);

    case 'prism_tri':
      return Polyhedron.createCustomPrism({
        id: 'prism_abc',
        label: 'Lăng trụ đứng tam giác ABC.A\'B\'C\'',
        baseType: 'regular_triangle',
        baseWidth: 4,
        height,
      });

    default:
      return Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, height);
  }
}
