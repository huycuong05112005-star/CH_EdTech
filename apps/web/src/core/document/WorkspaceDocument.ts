/**
 * CH EdTech – Unified Mathematical Document Model (.chmath format)
 * Schema definition, migration engine, and multi-format serialization.
 */

import { WorkspaceMode } from '../../pages/workspace/WorkspaceModes';
import {
  PointElement2D,
  SegmentElement2D,
  CircleElement2D,
  ArcElement2D,
  PolygonElement2D,
} from '../../pages/workspace/GeometryCanvas2D';

export interface DocumentMetadata {
  id: string;
  title: string;
  description?: string;
  author?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ViewportConfig {
  mode: WorkspaceMode;
  origin: { x: number; y: number };
  scale: number;
  showGrid: boolean;
  showAxes: boolean;
  theme: 'dark' | 'light';
}

export interface ConstructionStepItem {
  id: string;
  stepNumber: number;
  title: string;
  description: string;
  targetElementIds: string[];
}

export interface UnifiedDocumentData {
  schemaVersion: '2.0';
  metadata: DocumentMetadata;
  viewport: ViewportConfig;
  geometry2D: {
    points: PointElement2D[];
    segments: SegmentElement2D[];
    circles: CircleElement2D[];
    arcs: ArcElement2D[];
    polygons: PolygonElement2D[];
  };
  algebra: {
    parameters: Record<string, number>;
    functions: Array<{
      id: string;
      name: string;
      expression: string;
      color: string;
      visible: boolean;
    }>;
  };
  constructionHistory: ConstructionStepItem[];
}

export class WorkspaceDocumentManager {
  /**
   * Tạo một tài liệu toán học mới với cấu hình chuẩn SGK
   */
  public static createDefault(title = 'Bản dựng Toán học mới'): UnifiedDocumentData {
    return {
      schemaVersion: '2.0',
      metadata: {
        id: `doc_${Date.now()}`,
        title,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      viewport: {
        mode: 'geometry-2d',
        origin: { x: 640, y: 380 },
        scale: 45,
        showGrid: true,
        showAxes: true,
        theme: 'dark',
      },
      geometry2D: {
        points: [
          { id: 'p_A', label: 'A', x: -3, y: -2, color: '#38bdf8', type: 'free' },
          { id: 'p_B', label: 'B', x: 3, y: -2, color: '#38bdf8', type: 'free' },
          { id: 'p_C', label: 'C', x: 0, y: 3, color: '#38bdf8', type: 'free' },
          { id: 'p_O_circum', label: 'O', x: 0, y: 0.17, color: '#f59e0b', type: 'intersection' },
        ],
        segments: [
          { id: 'seg_AB', label: 'AB', p1Id: 'p_A', p2Id: 'p_B', color: '#0284c7' },
          { id: 'seg_BC', label: 'BC', p1Id: 'p_B', p2Id: 'p_C', color: '#0284c7' },
          { id: 'seg_CA', label: 'CA', p1Id: 'p_C', p2Id: 'p_A', color: '#0284c7' },
        ],
        circles: [
          {
            id: 'c_circum',
            label: '(C_ngoại tiếp)',
            centerId: 'p_O_circum',
            radius: 3.25,
            kind: 'three_points',
            color: '#f59e0b',
          },
        ],
        arcs: [],
        polygons: [
          { id: 'poly_ABC', label: 'ΔABC', vertexIds: ['p_A', 'p_B', 'p_C'], color: '#38bdf8' },
        ],
      },
      algebra: {
        parameters: { a: 1, b: -2, c: -1, m: 2 },
        functions: [
          { id: 'f1', name: 'f(x)', expression: 'a * x^2 + b * x + c', color: '#3b82f6', visible: true },
        ],
      },
      constructionHistory: [
        {
          id: 'step_1',
          stepNumber: 1,
          title: 'Khởi tạo tam giác ABC',
          description: 'Dựng 3 đỉnh tự do A(-3,-2), B(3,-2), C(0,3) và nối các cạnh.',
          targetElementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA'],
        },
        {
          id: 'step_2',
          stepNumber: 2,
          title: 'Dựng đường tròn ngoại tiếp',
          description: 'Xác định tâm O và bán kính R qua 3 đỉnh A, B, C.',
          targetElementIds: ['p_O_circum', 'c_circum'],
        },
      ],
    };
  }

  /**
   * Xuất tài liệu ra chuỗi JSON định dạng .chmath
   */
  public static serialize(doc: UnifiedDocumentData): string {
    return JSON.stringify(doc, null, 2);
  }

  /**
   * Đọc và khôi phục tài liệu từ chuỗi JSON với migration kiểm tra phiên bản
   */
  public static deserialize(jsonStr: string): UnifiedDocumentData {
    const parsed = JSON.parse(jsonStr);
    if (!parsed.schemaVersion) {
      // V1 schema migration to V2
      return {
        ...this.createDefault(parsed.title || 'Tài liệu chuyển đổi'),
        metadata: {
          id: parsed.id || `doc_${Date.now()}`,
          title: parsed.title || 'Tài liệu V1',
          createdAt: parsed.createdAt || new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        },
      };
    }
    return parsed as UnifiedDocumentData;
  }
}

