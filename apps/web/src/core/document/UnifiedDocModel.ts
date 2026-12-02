/**
 * ==============================================================================
 * CH EdTech – Unified Mathematical Document Model (Schema v3.0)
 * ==============================================================================
 * Unifies Infinite Creative Whiteboards and A4/A3 Curriculum Page Documents.
 * Supports:
 * - Freehand vector strokes & Bézier paths
 * - Euclidean dynamic geometry elements & constraints
 * - 3D polyhedra & cross-section topology
 * - CAS formulas, graphs & numerical expressions
 * - Structured pedagogical document blocks (Questions, Solutions, Embeds)
 */

export type DocumentEnvironmentType = 'infinite-board' | 'page-document';
export type PageFormat = 'A4' | 'A3' | 'Letter';

export interface DocumentMetadata {
  id: string;
  title: string;
  description?: string;
  author?: string;
  subject?: 'geometry' | 'algebra' | 'calculus' | 'integrated';
  grade?: 10 | 11 | 12 | 'general';
  createdAt: string;
  updatedAt: string;
}

// ------------------------------------------------------------------------------
// 1. Drawing Objects (Vector strokes, paths, shapes)
// ------------------------------------------------------------------------------
export interface StrokePoint {
  x: number;
  y: number;
  pressure?: number;
  time?: number;
}

export interface FreehandStrokeObject {
  id: string;
  type: 'freehand_stroke';
  layerId: string;
  tool: 'pen' | 'pencil' | 'marker' | 'highlighter' | 'technical_pen';
  points: StrokePoint[];
  color: string;
  width: number;
  opacity: number;
  pattern: 'solid' | 'dashed' | 'dashdot';
  dashArray?: number[];
  selected?: boolean;
}

export interface BezierNode {
  id: string;
  point: { x: number; y: number };
  handleIn?: { x: number; y: number };
  handleOut?: { x: number; y: number };
  type: 'corner' | 'smooth' | 'symmetric';
}

export interface BezierPathObject {
  id: string;
  type: 'bezier_path';
  layerId: string;
  nodes: BezierNode[];
  closed: boolean;
  strokeColor: string;
  strokeWidth: number;
  fillColor?: string;
  opacity: number;
}

// ------------------------------------------------------------------------------
// 2. Precision Geometry Objects (Euclidean 2D)
// ------------------------------------------------------------------------------
export interface GeometryPoint2D {
  id: string;
  type: 'geo_point';
  label: string;
  x: number;
  y: number;
  color: string;
  isFixed?: boolean;
  dependentOn?: string[];
}

export interface GeometrySegment2D {
  id: string;
  type: 'geo_segment';
  p1Id: string;
  p2Id: string;
  label?: string;
  color: string;
  dashed?: boolean;
  thickness: number;
}

export interface GeometryCircle2D {
  id: string;
  type: 'geo_circle';
  centerId: string;
  radiusPointId?: string;
  radiusValue?: number;
  color: string;
}

export interface GeometryPolygon2D {
  id: string;
  type: 'geo_polygon';
  vertexIds: string[];
  label?: string;
  fillColor: string;
  opacity: number;
}

// ------------------------------------------------------------------------------
// 3. 3D Spatial Geometry Objects
// ------------------------------------------------------------------------------
export interface Solid3DObject {
  id: string;
  type: 'solid_3d';
  presetKey: 'pyramid' | 'tetrahedron' | 'cuboid' | 'prism' | 'cone' | 'cylinder' | 'sphere';
  label: string;
  baseSize: number;
  height: number;
  faceColors: Record<string, string>; // faceId -> hex color
  slicePlane?: {
    mode: 'parallel_base' | 'three_points' | 'tilted_angle';
    heightRatio: number;
    simsonRatios?: [number, number, number];
    tiltAngle?: number;
    splitSeparation: number;
  };
  explodeFactor?: number;
  unfoldFactor?: number;
}

// ------------------------------------------------------------------------------
// 4. Mathematical Computing & Graph Objects
// ------------------------------------------------------------------------------
export interface MathematicalFunctionItem {
  id: string;
  name: string;
  expression: string;
  color: string;
  visible: boolean;
  showDerivative?: boolean;
  showTangent?: boolean;
  tangentX?: number;
  integralRange?: [number, number];
}

// ------------------------------------------------------------------------------
// 5. Pedagogical Document Blocks (A4 Page Document System)
// ------------------------------------------------------------------------------
export type DocumentBlockType =
  | 'heading'
  | 'paragraph'
  | 'math_formula'
  | 'question'
  | 'answer_key'
  | 'step_solution'
  | 'figure_embed'
  | 'page_break';

export interface DocumentBlockBase {
  id: string;
  type: DocumentBlockType;
  pageNumber: number;
}

export interface HeadingBlock extends DocumentBlockBase {
  type: 'heading';
  level: 1 | 2 | 3;
  text: string;
  align?: 'left' | 'center' | 'right';
}

export interface ParagraphBlock extends DocumentBlockBase {
  type: 'paragraph';
  content: string; // Markdown or plain text with inline $...$ KaTeX
}

export interface MathFormulaBlock extends DocumentBlockBase {
  type: 'math_formula';
  latex: string;
  displayMode: boolean; // $$...$$ block
  explanation?: string;
}

export interface QuestionBlock extends DocumentBlockBase {
  type: 'question';
  questionNumber: number;
  points: number;
  difficulty: 'recognition' | 'comprehension' | 'application' | 'high_application';
  content: string;
  options?: string[]; // Multiple choice A, B, C, D
  correctOptionIndex?: number;
}

export interface StepSolutionBlock extends DocumentBlockBase {
  type: 'step_solution';
  targetQuestionId: string;
  title: string;
  steps: Array<{
    stepNumber: number;
    heading: string;
    description: string;
    mathLatex?: string;
  }>;
  finalAnswer: string;
}

export interface FigureEmbedBlock extends DocumentBlockBase {
  type: 'figure_embed';
  title: string;
  caption?: string;
  viewMode: 'geometry_2d' | 'geometry_3d' | 'graph_2d';
  embeddedDocId?: string; // Links directly to interactive mathematical object without rasterization!
  height: number;
}

export interface PageBreakBlock extends DocumentBlockBase {
  type: 'page_break';
}

export type DocumentBlock =
  | HeadingBlock
  | ParagraphBlock
  | MathFormulaBlock
  | QuestionBlock
  | StepSolutionBlock
  | FigureEmbedBlock
  | PageBreakBlock;

// ------------------------------------------------------------------------------
// 6. Master Unified Mathematical Document Schema (v3.0)
// ------------------------------------------------------------------------------
export interface UnifiedMathematicalDocument {
  schemaVersion: '3.0';
  metadata: DocumentMetadata;
  environment: DocumentEnvironmentType;

  // Infinite Board Data (Freeform + Geometry + Notes)
  board: {
    viewport: {
      panX: number;
      panY: number;
      zoom: number;
    };
    drawingStrokes: FreehandStrokeObject[];
    bezierPaths: BezierPathObject[];
    points2D: GeometryPoint2D[];
    segments2D: GeometrySegment2D[];
    circles2D: GeometryCircle2D[];
    polygons2D: GeometryPolygon2D[];
    solids3D: Solid3DObject[];
    functions: MathematicalFunctionItem[];
  };

  // Page Document Data (A4/A3 Structured Curriculum Document)
  pageDocument: {
    pageFormat: PageFormat;
    pageCount: number;
    margins: { top: number; right: number; bottom: number; left: number };
    headerTitle?: string;
    footerText?: string;
    blocks: DocumentBlock[];
  };

  // Transaction History
  history: {
    canUndo: boolean;
    canRedo: boolean;
  };
}

export class UnifiedDocumentFactory {
  /**
   * Creates a default Unified Mathematical Document
   */
  public static createDefault(
    title = 'Bản Thảo Toán Học & Tài Liệu Sư Phạm',
    environment: DocumentEnvironmentType = 'infinite-board'
  ): UnifiedMathematicalDocument {
    const docId = `doc_${Date.now()}`;
    return {
      schemaVersion: '3.0',
      metadata: {
        id: docId,
        title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        grade: 11,
        subject: 'geometry',
      },
      environment,
      board: {
        viewport: {
          panX: 0,
          panY: 0,
          zoom: 1.0,
        },
        drawingStrokes: [],
        bezierPaths: [],
        points2D: [
          { id: 'p_A', type: 'geo_point', label: 'A', x: -2, y: -2, color: '#38bdf8' },
          { id: 'p_B', type: 'geo_point', label: 'B', x: 2, y: -2, color: '#38bdf8' },
          { id: 'p_C', type: 'geo_point', label: 'C', x: 2, y: 2, color: '#38bdf8' },
          { id: 'p_D', type: 'geo_point', label: 'D', x: -2, y: 2, color: '#38bdf8' },
          { id: 'p_S', type: 'geo_point', label: 'S', x: 0, y: 4.5, color: '#f59e0b' },
        ],
        segments2D: [
          { id: 'seg_AB', type: 'geo_segment', p1Id: 'p_A', p2Id: 'p_B', color: '#0284c7', thickness: 2 },
          { id: 'seg_BC', type: 'geo_segment', p1Id: 'p_B', p2Id: 'p_C', color: '#0284c7', thickness: 2 },
          { id: 'seg_CD', type: 'geo_segment', p1Id: 'p_C', p2Id: 'p_D', color: '#0284c7', thickness: 2 },
          { id: 'seg_DA', type: 'geo_segment', p1Id: 'p_D', p2Id: 'p_A', color: '#0284c7', thickness: 2, dashed: true },
        ],
        circles2D: [],
        polygons2D: [
          { id: 'poly_base', type: 'geo_polygon', vertexIds: ['p_A', 'p_B', 'p_C', 'p_D'], fillColor: '#10b981', opacity: 0.25 },
        ],
        solids3D: [
          {
            id: 'pyr_main',
            type: 'solid_3d',
            presetKey: 'pyramid',
            label: 'Hình chóp tứ giác đều S.ABCD',
            baseSize: 4,
            height: 4.5,
            faceColors: {
              face_base: '#10b981',
              face_SAB: '#3b82f6',
              face_SBC: '#3b82f6',
              face_SCD: '#3b82f6',
              face_SDA: '#3b82f6',
            },
          },
        ],
        functions: [
          {
            id: 'fn_1',
            name: 'f(x)',
            expression: 'x^2 - 4x + 3',
            color: '#38bdf8',
            visible: true,
          },
        ],
      },
      pageDocument: {
        pageFormat: 'A4',
        pageCount: 1,
        margins: { top: 20, right: 20, bottom: 20, left: 20 },
        headerTitle: 'CH EDTECH — TÀI LIỆU TOÁN HỌC & ĐỀ KIỂM TRA CHUẨN',
        footerText: 'Trang 1 / 1 — Phát triển bởi CH EdTech Workspace',
        blocks: [
          {
            id: 'blk_title',
            type: 'heading',
            level: 1,
            text: 'ĐỀ ÔN TẬP HÌNH HỌC KHÔNG GIAN — CHỦ ĐỀ: THIẾT DIỆN & TỈ SỐ THỂ TÍCH',
            align: 'center',
            pageNumber: 1,
          },
          {
            id: 'blk_intro',
            type: 'paragraph',
            content: 'Thời gian làm bài: 45 phút. Cho hình chóp $S.ABCD$ có đáy $ABCD$ là hình vuông cạnh $a = 4$, chiều cao $SO = 4.5$.',
            pageNumber: 1,
          },
          {
            id: 'blk_q1',
            type: 'question',
            questionNumber: 1,
            points: 2.5,
            difficulty: 'comprehension',
            content: 'Mặt phẳng $(\\alpha)$ song song với đáy và cắt đường cao $SO$ tại trung điểm $I$. Xác định hình dạng và tính diện tích thiết diện của $(\\alpha)$ với hình chóp.',
            options: [
              'A. Tam giác đều cạnh 2',
              'B. Hình vuông cạnh 2, diện tích S = 4',
              'C. Hình chữ nhật diện tích S = 6',
              'D. Hình bình hành diện tích S = 8',
            ],
            correctOptionIndex: 1,
            pageNumber: 1,
          },
          {
            id: 'blk_sol1',
            type: 'step_solution',
            targetQuestionId: 'blk_q1',
            title: 'Lời giải chi tiết chuẩn Sách Giáo Khoa',
            steps: [
              {
                stepNumber: 1,
                heading: 'Xác định giao tuyến',
                description: 'Vì $(\\alpha) \\parallel (ABCD)$ nên giao tuyến của $(\\alpha)$ với các mặt bên $(SAB), (SBC), (SCD), (SDA)$ lần lượt song song với $AB, BC, CD, DA$.',
                mathLatex: 'M_1M_2 \\parallel AB, \\; M_2M_3 \\parallel BC',
              },
              {
                stepNumber: 2,
                heading: 'Tính toán thiết diện',
                description: 'Thiết diện tạo thành là hình vuông $M_1M_2M_3M_4$ đồng dạng với đáy với tỉ số vị tự $k = \\frac{SI}{SO} = \\frac{1}{2}$.',
                mathLatex: 'a\' = \\frac{1}{2} a = 2 \\implies S = a\'^2 = 4',
              },
            ],
            finalAnswer: 'Đáp án đúng là B (S = 4)',
            pageNumber: 1,
          },
        ],
      },
      history: {
        canUndo: false,
        canRedo: false,
      },
    };
  }
}

