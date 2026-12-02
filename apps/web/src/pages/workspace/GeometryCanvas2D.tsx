import React, { useRef, useState, useEffect, useCallback } from 'react';
import {
  Point2D,
  Circle2D,
  Arc2D,
  DependencyGraph,
} from '@ch-edtech/geometry-core';
import { useThemeStore } from '../../store/themeStore';
import { GeometryCommand } from '../../lib/api';
import { SmartSnapEngine, SnapResult, SnapEntities } from '../../core/snap/SmartSnapEngine';

export type Tool2D =
  | 'select'
  | 'point'
  | 'segment'
  | 'line'
  | 'ray'
  | 'midpoint'
  | 'intersection'
  | 'perp_bisector'
  | 'perpendicular'
  | 'parallel'
  | 'angle_bisector'
  | 'tangent'
  | 'circle_center_point'
  | 'circle_radius'
  | 'circle_3pts'
  | 'arc_3pts'
  | 'semicircle'
  | 'polygon'
  | 'regular_polygon'
  | 'measure_distance'
  | 'measure_angle'
  | 'measure_area'
  | 'eraser';

export interface PointElement2D {
  id: string;
  label: string;
  x: number;
  y: number;
  color?: string;
  type: 'free' | 'midpoint' | 'intersection' | 'dependent';
  parents?: string[];
}

export interface SegmentElement2D {
  id: string;
  label: string;
  p1Id: string;
  p2Id: string;
  color?: string;
  dashed?: boolean;
}

export interface LineElement2D {
  id: string;
  label: string;
  p1Id: string;
  p2Id: string;
  kind: 'line' | 'ray' | 'perp_bisector' | 'perpendicular' | 'parallel' | 'angle_bisector';
  color?: string;
}

export interface CircleElement2D {
  id: string;
  label: string;
  centerId: string;
  radius: number;
  pointOnCircleId?: string;
  kind: 'center_point' | 'center_radius' | 'three_points' | 'incircle';
  parentIds?: string[];
  color?: string;
}

export interface ArcElement2D {
  id: string;
  label: string;
  centerId: string;
  radius: number;
  startAngle: number;
  endAngle: number;
  anticlockwise?: boolean;
  parentIds?: string[];
  color?: string;
}

export interface PolygonElement2D {
  id: string;
  label: string;
  vertexIds: string[];
  color?: string;
  fillOpacity?: number;
}

export interface MeasurementElement2D {
  id: string;
  type: 'distance' | 'angle' | 'area';
  label: string;
  value: number;
  unit: string;
  x: number;
  y: number;
}

interface GeometryCanvas2DProps {
  tool: Tool2D;
  onSelectElement?: (id: string | null, type?: string) => void;
  selectedId?: string | null;
  onStatusChange?: (status: string) => void;
  externalCommands?: GeometryCommand[];
  onEntitiesChange?: (entities: {
    points: PointElement2D[];
    segments: SegmentElement2D[];
    circles: CircleElement2D[];
  }) => void;
}

export const GeometryCanvas2D: React.FC<GeometryCanvas2DProps> = ({
  tool,
  onSelectElement,
  selectedId,
  onStatusChange,
  externalCommands,
  onEntitiesChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  // Viewport transforms (pan & zoom)
  const [origin, setOrigin] = useState<{ x: number; y: number }>({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 400,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 300,
  });
  const [scale, setScale] = useState<number>(45); // 45 pixels per 1 math unit
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const lastStatusRef = useRef<string>('');

  // Smart Snap Engine references
  const activeSnapRef = useRef<SnapResult | null>(null);
  const [hoveredSnap, setHoveredSnap] = useState<SnapResult | null>(null);

  // Directed Acyclic Graph (DAG) for reactive updates
  const graphRef = useRef<DependencyGraph>(new DependencyGraph());

  // Geometric state initialized with a rich interactive geometry configuration
  const [points, setPoints] = useState<PointElement2D[]>([
    { id: 'p_A', label: 'A', x: -3, y: -2, color: '#38bdf8', type: 'free' },
    { id: 'p_B', label: 'B', x: 3, y: -2, color: '#38bdf8', type: 'free' },
    { id: 'p_C', label: 'C', x: 0, y: 3, color: '#38bdf8', type: 'free' },
    { id: 'p_O_circum', label: 'O', x: 0, y: 0.17, color: '#f59e0b', type: 'intersection', parents: ['p_A', 'p_B', 'p_C'] },
  ]);

  const [segments, setSegments] = useState<SegmentElement2D[]>([
    { id: 'seg_AB', label: 'AB', p1Id: 'p_A', p2Id: 'p_B', color: '#0284c7' },
    { id: 'seg_BC', label: 'BC', p1Id: 'p_B', p2Id: 'p_C', color: '#0284c7' },
    { id: 'seg_CA', label: 'CA', p1Id: 'p_C', p2Id: 'p_A', color: '#0284c7' },
  ]);

  const [lines, setLines] = useState<LineElement2D[]>([]);

  // Circumcircle of triangle ABC initialized
  const [circles, setCircles] = useState<CircleElement2D[]>([
    {
      id: 'c_circum',
      label: '(C_ngoại tiếp)',
      centerId: 'p_O_circum',
      radius: 3.25,
      kind: 'three_points',
      parentIds: ['p_A', 'p_B', 'p_C'],
      color: '#f59e0b',
    },
  ]);

  const [arcs, setArcs] = useState<ArcElement2D[]>([
    {
      id: 'arc_BC',
      label: 'Cung BC',
      centerId: 'p_O_circum',
      radius: 3.25,
      startAngle: -0.4,
      endAngle: 1.57,
      anticlockwise: false,
      parentIds: ['p_B', 'p_C'],
      color: '#ec4899',
    },
  ]);

  const [polygons, setPolygons] = useState<PolygonElement2D[]>([
    { id: 'poly_ABC', label: 'ΔABC', vertexIds: ['p_A', 'p_B', 'p_C'], color: '#38bdf8', fillOpacity: 0.12 },
  ]);

  const [measurements, setMeasurements] = useState<MeasurementElement2D[]>([]);

  // Interaction multi-click sequence state
  const [clickedPoints, setClickedPoints] = useState<string[]>([]);
  const draggingPointIdRef = useRef<string | null>(null);

  // Initialize canvas center
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setOrigin({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });
  }, []);

  // Sync entities with parent inspector safely via ref to prevent infinite re-render loop
  const onEntitiesChangeRef = useRef(onEntitiesChange);
  useEffect(() => {
    onEntitiesChangeRef.current = onEntitiesChange;
  });

  useEffect(() => {
    onEntitiesChangeRef.current?.({ points, segments, circles });
  }, [points, segments, circles]);

  // Coordinate conversions: Math (world) <-> Screen (pixels)
  const toScreen = useCallback(
    (wx: number, wy: number) => {
      return {
        sx: origin.x + wx * scale,
        sy: origin.y - wy * scale, // y-axis points up in mathematics
      };
    },
    [origin, scale]
  );

  const toWorld = useCallback(
    (sx: number, sy: number) => {
      return {
        wx: (sx - origin.x) / scale,
        wy: -(sy - origin.y) / scale,
      };
    },
    [origin, scale]
  );

  // Initialize DependencyGraph nodes
  useEffect(() => {
    const g = graphRef.current;
    g.clear();

    // Register root points
    g.addNode({ id: 'p_A', type: 'point', initialData: new Point2D('p_A', 'A', -3, -2) });
    g.addNode({ id: 'p_B', type: 'point', initialData: new Point2D('p_B', 'B', 3, -2) });
    g.addNode({ id: 'p_C', type: 'point', initialData: new Point2D('p_C', 'C', 0, 3) });

    // Register circumcenter
    g.addNode({
      id: 'p_O_circum',
      type: 'point',
      parents: ['p_A', 'p_B', 'p_C'],
      compute: (parents) => {
        const pA = parents['p_A'];
        const pB = parents['p_B'];
        const pC = parents['p_C'];
        if (!pA || !pB || !pC) return new Point2D('p_O_circum', 'O', 0, 0);
        try {
          const circum = Circle2D.fromThreePoints(pA, pB, pC);
          return new Point2D('p_O_circum', 'O', circum.center.x, circum.center.y);
        } catch {
          return new Point2D('p_O_circum', 'O', (pA.x + pB.x + pC.x) / 3, (pA.y + pB.y + pC.y) / 3);
        }
      },
    });
  }, []);

  // Apply external commands from AI Math Assistant
  useEffect(() => {
    if (!externalCommands || externalCommands.length === 0) return;

    externalCommands.forEach((cmd) => {
      if (cmd.action === 'CREATE_POINT') {
        const newPt: PointElement2D = {
          id: cmd.id,
          label: cmd.label,
          x: cmd.params.x,
          y: cmd.params.y,
          color: '#38bdf8',
          type: 'free',
        };
        setPoints((prev) => {
          const exists = prev.some((p) => p.id === newPt.id);
          return exists ? prev.map((p) => (p.id === newPt.id ? newPt : p)) : [...prev, newPt];
        });
      } else if (cmd.action === 'CREATE_SEGMENT') {
        const newSeg: SegmentElement2D = {
          id: cmd.id,
          label: cmd.label,
          p1Id: cmd.params.p1Id,
          p2Id: cmd.params.p2Id,
          color: '#0284c7',
        };
        setSegments((prev) => {
          const exists = prev.some((s) => s.id === newSeg.id);
          return exists ? prev : [...prev, newSeg];
        });
      } else if (cmd.action === 'CREATE_CIRCLE') {
        const newCirc: CircleElement2D = {
          id: cmd.id,
          label: cmd.label,
          centerId: cmd.params.centerId,
          radius: cmd.params.radius,
          kind: 'center_radius',
          color: '#f59e0b',
        };
        setCircles((prev) => {
          const exists = prev.some((c) => c.id === newCirc.id);
          return exists ? prev : [...prev, newCirc];
        });
      }
    });
  }, [externalCommands]);

  // Recalculate dependent entities reactively
  const recalculateDependencies = useCallback(
    (currentPoints: PointElement2D[]): PointElement2D[] => {
      const pointMap = new Map<string, PointElement2D>();
      currentPoints.forEach((p) => pointMap.set(p.id, p));

      // Calculate circumcenter of A, B, C if they exist
      const pA = pointMap.get('p_A');
      const pB = pointMap.get('p_B');
      const pC = pointMap.get('p_C');

      let updated = [...currentPoints];
      if (pA && pB && pC) {
        try {
          const ptA = new Point2D(pA.id, pA.label, pA.x, pA.y);
          const ptB = new Point2D(pB.id, pB.label, pB.x, pB.y);
          const ptC = new Point2D(pC.id, pC.label, pC.x, pC.y);
          const circum = Circle2D.fromThreePoints(ptA, ptB, ptC);

          const existingCircumIdx = updated.findIndex((p) => p.id === 'p_O_circum');
          const newCircumPt: PointElement2D = {
            id: 'p_O_circum',
            label: 'O',
            x: Math.round(circum.center.x * 100) / 100,
            y: Math.round(circum.center.y * 100) / 100,
            color: '#f59e0b',
            type: 'intersection',
            parents: ['p_A', 'p_B', 'p_C'],
          };

          if (existingCircumIdx >= 0) {
            updated[existingCircumIdx] = newCircumPt;
          } else {
            updated.push(newCircumPt);
          }

          // Update circumcircle radius
          setCircles((prev) =>
            prev.map((c) =>
              c.id === 'c_circum'
                ? {
                    ...c,
                    radius: Math.round(circum.radius * 100) / 100,
                  }
                : c
            )
          );
        } catch {
          // Points are collinear
        }
      }

      return updated;
    },
    []
  );

  // Status prompt instructions based on active tool
  useEffect(() => {
    if (!onStatusChange) return;
    let s = '';
    switch (tool) {
      case 'select':
        s = 'Chế độ Chọn & Kéo: Nhấp và kéo điểm để biến hình động, quan sát các đường tròn & giao điểm cập nhật tức thì.';
        break;
      case 'point':
        s = 'Chế độ Điểm: Nhấp vào vị trí bất kỳ trên mặt phẳng tọa độ để đặt điểm mới.';
        break;
      case 'segment':
        s =
          clickedPoints.length === 0
            ? 'Đoạn thẳng: Nhấp chọn điểm đầu tiên.'
            : 'Đoạn thẳng: Nhấp chọn điểm thứ hai để nối.';
        break;
      case 'line':
        s = 'Đường thẳng vô hạn: Chọn 2 điểm để tạo đường thẳng kéo dài hai phía.';
        break;
      case 'ray':
        s =
          clickedPoints.length === 0
            ? 'Tia: Chọn điểm gốc của tia.'
            : 'Tia: Chọn điểm định hướng tia kéo dài.';
        break;
      case 'circle_center_point':
        s =
          clickedPoints.length === 0
            ? 'Đường tròn (Tâm & Điểm): Chọn điểm làm tâm đường tròn.'
            : 'Đường tròn (Tâm & Điểm): Chọn điểm nằm trên chu vi đường tròn.';
        break;
      case 'circle_3pts':
        s = `Đường tròn qua 3 điểm (Ngoại tiếp): Đã chọn ${clickedPoints.length}/3 điểm.`;
        break;
      case 'arc_3pts':
        s = `Cung tròn qua 3 điểm: Đã chọn ${clickedPoints.length}/3 điểm (Điểm đầu -> Điểm giữa -> Điểm cuối).`;
        break;
      case 'semicircle':
        s =
          clickedPoints.length === 0
            ? 'Nửa đường tròn: Chọn điểm đầu đường kính.'
            : 'Nửa đường tròn: Chọn điểm cuối đường kính.';
        break;
      case 'midpoint':
        s =
          clickedPoints.length === 0
            ? 'Trung điểm: Chọn điểm thứ nhất.'
            : 'Trung điểm: Chọn điểm thứ hai.';
        break;
      case 'intersection':
        s =
          clickedPoints.length === 0
            ? 'Giao điểm: Chọn đối tượng thứ nhất (điểm hoặc đường).'
            : 'Giao điểm: Chọn đối tượng thứ hai để sinh giao điểm tự động.';
        break;
      case 'perp_bisector':
        s = 'Đường trung trực: Chọn 2 điểm để dựng đường thẳng vuông góc tại trung điểm.';
        break;
      case 'perpendicular':
        s =
          clickedPoints.length === 0
            ? 'Đường vuông góc: Chọn điểm đi qua.'
            : 'Đường vuông góc: Chọn điểm thứ 2 để xác định phương vuông góc.';
        break;
      case 'parallel':
        s =
          clickedPoints.length === 0
            ? 'Đường song song: Chọn điểm đi qua.'
            : 'Đường song song: Chọn điểm thứ 2 để xác định phương song song.';
        break;
      case 'angle_bisector':
        s = `Đường phân giác góc: Đã chọn ${clickedPoints.length}/3 điểm (Điểm A -> Đỉnh B -> Điểm C).`;
        break;
      case 'polygon':
        s = `Đa giác: Đã chọn ${clickedPoints.length} đỉnh. Nhấp lại đỉnh đầu tiên để khép kín đa giác.`;
        break;
      case 'measure_distance':
        s =
          clickedPoints.length === 0
            ? 'Đo khoảng cách: Chọn điểm thứ nhất.'
            : 'Đo khoảng cách: Chọn điểm thứ hai để hiển thị chiều dài.';
        break;
      case 'measure_angle':
        s = `Đo góc: Đã chọn ${clickedPoints.length}/3 điểm (A -> Đỉnh B -> C) để đo số đo góc.`;
        break;
      case 'measure_area':
        s = 'Đo diện tích: Nhấp vào đa giác đã vẽ để tính diện tích hình phẳng.';
        break;
      case 'eraser':
        s = 'Tẩy / Xóa: Nhấp vào bất kỳ điểm hoặc đối tượng nào để xóa khỏi bảng.';
        break;
      default:
        s = '';
    }

    if (lastStatusRef.current !== s) {
      lastStatusRef.current = s;
      onStatusChange(s);
    }
  }, [tool, clickedPoints, onStatusChange]);

  // Main Render Canvas Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Handle high-DPI retina display
    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.scale(dpr, dpr);

    // 1. Background Theme Adaptation
    ctx.fillStyle = isDark ? '#090d16' : '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // 2. Coordinate Grid
    ctx.lineWidth = 1;
    ctx.strokeStyle = isDark ? '#1e293b' : '#e2e8f0';
    const minW = toWorld(0, height);
    const maxW = toWorld(width, 0);

    const startX = Math.floor(minW.wx);
    const endX = Math.ceil(maxW.wx);
    const startY = Math.floor(minW.wy);
    const endY = Math.ceil(maxW.wy);

    // Minor grid
    ctx.beginPath();
    for (let x = startX; x <= endX; x++) {
      const { sx } = toScreen(x, 0);
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
    }
    for (let y = startY; y <= endY; y++) {
      const { sy } = toScreen(0, y);
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
    }
    ctx.stroke();

    // Axes
    ctx.beginPath();
    ctx.strokeStyle = isDark ? '#475569' : '#94a3b8';
    ctx.lineWidth = 1.5;
    // X Axis
    ctx.moveTo(0, origin.y);
    ctx.lineTo(width, origin.y);
    // Y Axis
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, height);
    ctx.stroke();

    // Axis Labels
    ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
    ctx.font = '10px monospace';
    for (let x = startX; x <= endX; x++) {
      if (x === 0) continue;
      const { sx, sy } = toScreen(x, 0);
      if (sx > 10 && sx < width - 10) {
        ctx.fillText(`${x}`, sx - 4, sy + 14);
      }
    }
    for (let y = startY; y <= endY; y++) {
      if (y === 0) continue;
      const { sx, sy } = toScreen(0, y);
      if (sy > 10 && sy < height - 10) {
        ctx.fillText(`${y}`, sx + 6, sy + 4);
      }
    }

    ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('x', width - 15, origin.y - 8);
    ctx.fillText('y', origin.x + 8, 15);
    ctx.fillText('O', origin.x - 12, origin.y + 14);

    const pointMap = new Map<string, PointElement2D>();
    points.forEach((p) => pointMap.set(p.id, p));

    // 3. Render Polygons (Fills & Borders)
    polygons.forEach((poly) => {
      const pts = poly.vertexIds.map((id) => pointMap.get(id)).filter(Boolean) as PointElement2D[];
      if (pts.length < 3) return;

      ctx.beginPath();
      const first = toScreen(pts[0].x, pts[0].y);
      ctx.moveTo(first.sx, first.sy);
      for (let i = 1; i < pts.length; i++) {
        const scr = toScreen(pts[i].x, pts[i].y);
        ctx.lineTo(scr.sx, scr.sy);
      }
      ctx.closePath();

      ctx.fillStyle = isDark ? `${poly.color || '#38bdf8'}26` : `${poly.color || '#0284c7'}1f`;
      ctx.fill();
      ctx.strokeStyle = poly.color || (isDark ? '#38bdf8' : '#0284c7');
      ctx.lineWidth = 1.8;
      ctx.stroke();
    });

    // 4. Render Circles
    circles.forEach((circ) => {
      const center = pointMap.get(circ.centerId);
      if (!center) return;
      const { sx, sy } = toScreen(center.x, center.y);
      const rPix = circ.radius * scale;

      ctx.beginPath();
      ctx.arc(sx, sy, rPix, 0, 2 * Math.PI);
      ctx.strokeStyle = circ.color || '#f59e0b';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Translucent circle area
      ctx.fillStyle = `${circ.color || '#f59e0b'}14`;
      ctx.fill();

      // Label
      ctx.fillStyle = circ.color || '#f59e0b';
      ctx.font = '11px sans-serif';
      ctx.fillText(circ.label, sx + rPix * 0.7, sy - rPix * 0.7);
    });

    // 5. Render Circular Arcs
    arcs.forEach((arc) => {
      const center = pointMap.get(arc.centerId);
      if (!center) return;
      const { sx, sy } = toScreen(center.x, center.y);
      const rPix = arc.radius * scale;

      ctx.beginPath();
      // Mathematical y points up, canvas y points down -> invert angles for canvas rendering
      ctx.arc(sx, sy, rPix, -arc.endAngle, -arc.startAngle, arc.anticlockwise);
      ctx.strokeStyle = arc.color || '#ec4899';
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Label
      ctx.fillStyle = arc.color || '#ec4899';
      ctx.font = '10px sans-serif';
      const midAngle = (arc.startAngle + arc.endAngle) / 2;
      ctx.fillText(arc.label, sx + Math.cos(midAngle) * (rPix + 14), sy - Math.sin(midAngle) * (rPix + 14));
    });

    // 6. Render Infinite Lines & Bisectors
    lines.forEach((line) => {
      const p1 = pointMap.get(line.p1Id);
      const p2 = pointMap.get(line.p2Id);
      if (!p1 || !p2) return;

      const pt1 = toScreen(p1.x, p1.y);
      const pt2 = toScreen(p2.x, p2.y);

      const dx = pt2.sx - pt1.sx;
      const dy = pt2.sy - pt1.sy;
      const len = Math.hypot(dx, dy);
      if (len < 1e-4) return;

      // Extend beyond canvas edges for infinite line
      const extend = Math.max(width, height) * 2;
      const ux = dx / len;
      const uy = dy / len;

      ctx.beginPath();
      ctx.moveTo(pt1.sx - ux * extend, pt1.sy - uy * extend);
      ctx.lineTo(pt2.sx + ux * extend, pt2.sy + uy * extend);
      ctx.strokeStyle = line.color || (isDark ? '#94a3b8' : '#64748b');
      ctx.lineWidth = 1.5;
      ctx.setLineDash(line.kind === 'perp_bisector' ? [4, 4] : []);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 7. Render Segments
    segments.forEach((seg) => {
      const p1 = pointMap.get(seg.p1Id);
      const p2 = pointMap.get(seg.p2Id);
      if (!p1 || !p2) return;

      const pt1 = toScreen(p1.x, p1.y);
      const pt2 = toScreen(p2.x, p2.y);

      ctx.beginPath();
      ctx.moveTo(pt1.sx, pt1.sy);
      ctx.lineTo(pt2.sx, pt2.sy);
      ctx.strokeStyle = seg.color || (isDark ? '#38bdf8' : '#0284c7');
      ctx.lineWidth = 2.2;
      if (seg.dashed) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    });

    // 8. Render Measurements (Distances, Angles, Areas)
    measurements.forEach((m) => {
      const { sx, sy } = toScreen(m.x, m.y);
      ctx.fillStyle = isDark ? '#1e293b' : '#ffffff';
      ctx.strokeStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.lineWidth = 1;

      // Measurement pill box
      const text = `${m.label}: ${m.value.toFixed(2)}${m.unit}`;
      ctx.font = 'bold 11px monospace';
      const textWidth = ctx.measureText(text).width;
      const px = sx - textWidth / 2 - 6;
      const py = sy - 10;

      ctx.fillRect(px, py, textWidth + 12, 20);
      ctx.strokeRect(px, py, textWidth + 12, 20);

      ctx.fillStyle = isDark ? '#38bdf8' : '#0284c7';
      ctx.fillText(text, px + 6, py + 14);
    });

    // 9. Render Points & Multi-click Selected Indicators
    points.forEach((p) => {
      const { sx, sy } = toScreen(p.x, p.y);
      const isSelected = selectedId === p.id;
      const isClicked = clickedPoints.includes(p.id);

      ctx.beginPath();
      ctx.arc(sx, sy, isSelected || isClicked ? 6 : 4.5, 0, 2 * Math.PI);
      ctx.fillStyle = isSelected
        ? '#f59e0b'
        : isClicked
        ? '#10b981'
        : p.color || (isDark ? '#38bdf8' : '#0284c7');
      ctx.fill();
      ctx.strokeStyle = isDark ? '#ffffff' : '#0f172a';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Point Label
      ctx.font = 'bold 12px sans-serif';
      ctx.fillStyle = isDark ? '#f8fafc' : '#0f172a';
      ctx.fillText(p.label, sx + 8, sy - 6);
    });

    // 10. Render Smart Snap Highlight
    if (hoveredSnap) {
      const snapScreen = toScreen(hoveredSnap.x, hoveredSnap.y);
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.arc(snapScreen.sx, snapScreen.sy, 8, 0, Math.PI * 2);
      ctx.stroke();

      // Tooltip tag
      ctx.fillStyle = isDark ? '#020617' : '#ffffff';
      ctx.strokeStyle = '#f59e0b';
      ctx.setLineDash([]);
      ctx.lineWidth = 1;
      const tagText = `⌖ ${hoveredSnap.label}`;
      ctx.font = 'bold 9px monospace';
      const textWidth = ctx.measureText(tagText).width;
      ctx.fillRect(snapScreen.sx + 10, snapScreen.sy - 18, textWidth + 8, 16);
      ctx.strokeRect(snapScreen.sx + 10, snapScreen.sy - 18, textWidth + 8, 16);

      ctx.fillStyle = '#f59e0b';
      ctx.fillText(tagText, snapScreen.sx + 14, snapScreen.sy - 6);
      ctx.restore();
    }
  }, [points, segments, lines, circles, arcs, polygons, measurements, origin, scale, selectedId, clickedPoints, hoveredSnap, toScreen, toWorld, isDark]);

  // Mouse Handlers (Select, Drag, Draw)
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Pan with Middle Click or Right Click
    if (e.button === 1 || e.button === 2) {
      isPanningRef.current = true;
      panStartRef.current = { x: sx - origin.x, y: sy - origin.y };
      return;
    }

    // Check hit point
    const hitPoint = points.find((p) => {
      const scr = toScreen(p.x, p.y);
      const dist = Math.hypot(scr.sx - sx, scr.sy - sy);
      return dist <= 12;
    });

    if (tool === 'select') {
      if (hitPoint) {
        draggingPointIdRef.current = hitPoint.id;
        if (onSelectElement) onSelectElement(hitPoint.id, 'point');
      } else {
        // Check hit circle
        const hitCircle = circles.find((c) => {
          const centerPt = points.find((p) => p.id === c.centerId);
          if (!centerPt) return false;
          const centerScr = toScreen(centerPt.x, centerPt.y);
          const distToCenter = Math.hypot(centerScr.sx - sx, centerScr.sy - sy);
          const radiusPix = c.radius * scale;
          return Math.abs(distToCenter - radiusPix) <= 10;
        });

        // Check hit segment
        const hitSegment = !hitCircle
          ? segments.find((s) => {
              const p1 = points.find((p) => p.id === s.p1Id);
              const p2 = points.find((p) => p.id === s.p2Id);
              if (!p1 || !p2) return false;
              const s1 = toScreen(p1.x, p1.y);
              const s2 = toScreen(p2.x, p2.y);
              const dx = s2.sx - s1.sx;
              const dy = s2.sy - s1.sy;
              const lenSq = dx * dx + dy * dy;
              if (lenSq < 1e-4) return false;
              const t = Math.max(0, Math.min(1, ((sx - s1.sx) * dx + (sy - s1.sy) * dy) / lenSq));
              const projX = s1.sx + t * dx;
              const projY = s1.sy + t * dy;
              return Math.hypot(sx - projX, sy - projY) <= 8;
            })
          : null;

        if (hitCircle) {
          if (onSelectElement) onSelectElement(hitCircle.id, 'circle');
        } else if (hitSegment) {
          if (onSelectElement) onSelectElement(hitSegment.id, 'segment');
        } else {
          // Pan canvas when clicking empty space in select tool
          isPanningRef.current = true;
          panStartRef.current = { x: sx - origin.x, y: sy - origin.y };
          if (onSelectElement) onSelectElement(null);
        }
      }
      return;
    }

    if (tool === 'eraser') {
      if (hitPoint) {
        setPoints((prev) => prev.filter((p) => p.id !== hitPoint.id));
        setSegments((prev) => prev.filter((s) => s.p1Id !== hitPoint.id && s.p2Id !== hitPoint.id));
        setCircles((prev) => prev.filter((c) => c.centerId !== hitPoint.id));
        setArcs((prev) => prev.filter((a) => a.centerId !== hitPoint.id));
        setLines((prev) => prev.filter((l) => l.p1Id !== hitPoint.id && l.p2Id !== hitPoint.id));
        setPolygons((prev) => prev.filter((poly) => !poly.vertexIds.includes(hitPoint.id)));
      }
      return;
    }

    if (tool === 'point') {
      const world = toWorld(sx, sy);
      // Smart Snap or snap to nearest 0.5 unit
      const snapX = activeSnapRef.current ? activeSnapRef.current.x : Math.round(world.wx * 2) / 2;
      const snapY = activeSnapRef.current ? activeSnapRef.current.y : Math.round(world.wy * 2) / 2;

      // Assign letter name
      const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const existingLabels = new Set(points.map((p) => p.label));
      let assigned = 'P';
      for (const letter of alphabet) {
        if (!existingLabels.has(letter)) {
          assigned = letter;
          break;
        }
      }

      const newPoint: PointElement2D = {
        id: `p_${Date.now()}`,
        label: assigned,
        x: snapX,
        y: snapY,
        color: '#38bdf8',
        type: 'free',
      };

      setPoints((prev) => recalculateDependencies([...prev, newPoint]));
      return;
    }

    // Tools requiring point selection sequence
    if (hitPoint) {
      const nextSequence = [...clickedPoints, hitPoint.id];

      // Segment tool (needs 2 points)
      if (tool === 'segment' && nextSequence.length === 2) {
        setSegments((prev) => [
          ...prev,
          {
            id: `seg_${Date.now()}`,
            label: `${pointLabel(nextSequence[0])}${pointLabel(nextSequence[1])}`,
            p1Id: nextSequence[0],
            p2Id: nextSequence[1],
            color: '#0284c7',
          },
        ]);
        setClickedPoints([]);
        return;
      }

      // Line tool (needs 2 points)
      if (tool === 'line' && nextSequence.length === 2) {
        setLines((prev) => [
          ...prev,
          {
            id: `line_${Date.now()}`,
            label: `d_${nextSequence[0]}`,
            p1Id: nextSequence[0],
            p2Id: nextSequence[1],
            kind: 'line',
            color: '#64748b',
          },
        ]);
        setClickedPoints([]);
        return;
      }

      // Ray tool (needs 2 points)
      if (tool === 'ray' && nextSequence.length === 2) {
        setLines((prev) => [
          ...prev,
          {
            id: `ray_${Date.now()}`,
            label: `Tia ${pointLabel(nextSequence[0])}${pointLabel(nextSequence[1])}`,
            p1Id: nextSequence[0],
            p2Id: nextSequence[1],
            kind: 'ray',
            color: '#8b5cf6',
          },
        ]);
        setClickedPoints([]);
        return;
      }

      // Midpoint tool (needs 2 points)
      if (tool === 'midpoint' && nextSequence.length === 2) {
        const p1 = points.find((p) => p.id === nextSequence[0]);
        const p2 = points.find((p) => p.id === nextSequence[1]);
        if (p1 && p2) {
          const midX = Math.round(((p1.x + p2.x) / 2) * 100) / 100;
          const midY = Math.round(((p1.y + p2.y) / 2) * 100) / 100;
          const newMid: PointElement2D = {
            id: `p_mid_${Date.now()}`,
            label: `M`,
            x: midX,
            y: midY,
            color: '#10b981',
            type: 'midpoint',
            parents: [p1.id, p2.id],
          };
          setPoints((prev) => [...prev, newMid]);
        }
        setClickedPoints([]);
        return;
      }

      // Perpendicular Bisector tool
      if (tool === 'perp_bisector' && nextSequence.length === 2) {
        setLines((prev) => [
          ...prev,
          {
            id: `bisect_${Date.now()}`,
            label: `d_trung_truc`,
            p1Id: nextSequence[0],
            p2Id: nextSequence[1],
            kind: 'perp_bisector',
            color: '#ec4899',
          },
        ]);
        setClickedPoints([]);
        return;
      }

      // Angle Bisector tool (3 points: A, vertex B, C)
      if (tool === 'angle_bisector' && nextSequence.length === 3) {
        setLines((prev) => [
          ...prev,
          {
            id: `ang_bisect_${Date.now()}`,
            label: `d_phân_giác`,
            p1Id: nextSequence[1], // vertex
            p2Id: nextSequence[0],
            kind: 'angle_bisector',
            color: '#10b981',
          },
        ]);
        setClickedPoints([]);
        return;
      }

      // Circle from Center & Point
      if (tool === 'circle_center_point' && nextSequence.length === 2) {
        const center = points.find((p) => p.id === nextSequence[0]);
        const pt = points.find((p) => p.id === nextSequence[1]);
        if (center && pt) {
          const r = Math.hypot(pt.x - center.x, pt.y - center.y);
          setCircles((prev) => [
            ...prev,
            {
              id: `circle_${Date.now()}`,
              label: `(C_${center.label})`,
              centerId: center.id,
              radius: Math.round(r * 100) / 100,
              pointOnCircleId: pt.id,
              kind: 'center_point',
              color: '#f59e0b',
            },
          ]);
        }
        setClickedPoints([]);
        return;
      }

      // Circle through 3 Points (Circumcircle)
      if (tool === 'circle_3pts' && nextSequence.length === 3) {
        const p1 = points.find((p) => p.id === nextSequence[0]);
        const p2 = points.find((p) => p.id === nextSequence[1]);
        const p3 = points.find((p) => p.id === nextSequence[2]);
        if (p1 && p2 && p3) {
          try {
            const pt1 = new Point2D(p1.id, p1.label, p1.x, p1.y);
            const pt2 = new Point2D(p2.id, p2.label, p2.x, p2.y);
            const pt3 = new Point2D(p3.id, p3.label, p3.x, p3.y);
            const circum = Circle2D.fromThreePoints(pt1, pt2, pt3);

            const centerPoint: PointElement2D = {
              id: `p_center_${Date.now()}`,
              label: `O`,
              x: Math.round(circum.center.x * 100) / 100,
              y: Math.round(circum.center.y * 100) / 100,
              color: '#f59e0b',
              type: 'intersection',
              parents: [p1.id, p2.id, p3.id],
            };

            setPoints((prev) => [...prev, centerPoint]);
            setCircles((prev) => [
              ...prev,
              {
                id: `circle_${Date.now()}`,
                label: `(C_3điểm)`,
                centerId: centerPoint.id,
                radius: Math.round(circum.radius * 100) / 100,
                kind: 'three_points',
                parentIds: [p1.id, p2.id, p3.id],
                color: '#f59e0b',
              },
            ]);
          } catch {
            alert('3 điểm thẳng hàng; không tồn tại đường tròn duy nhất!');
          }
        }
        setClickedPoints([]);
        return;
      }

      // Arc through 3 Points
      if (tool === 'arc_3pts' && nextSequence.length === 3) {
        const p1 = points.find((p) => p.id === nextSequence[0]);
        const p2 = points.find((p) => p.id === nextSequence[1]);
        const p3 = points.find((p) => p.id === nextSequence[2]);
        if (p1 && p2 && p3) {
          try {
            const pt1 = new Point2D(p1.id, p1.label, p1.x, p1.y);
            const pt2 = new Point2D(p2.id, p2.label, p2.x, p2.y);
            const pt3 = new Point2D(p3.id, p3.label, p3.x, p3.y);
            const arc = Arc2D.fromThreePoints(pt1, pt2, pt3);

            setArcs((prev) => [
              ...prev,
              {
                id: `arc_${Date.now()}`,
                label: `Cung ${p1.label}${p3.label}`,
                centerId: arc.center.id,
                radius: arc.radius,
                startAngle: arc.startAngle,
                endAngle: arc.endAngle,
                anticlockwise: arc.anticlockwise,
                parentIds: [p1.id, p2.id, p3.id],
                color: '#ec4899',
              },
            ]);
          } catch {
            alert('3 điểm thẳng hàng; không thể tạo cung tròn!');
          }
        }
        setClickedPoints([]);
        return;
      }

      // Semicircle on diameter
      if (tool === 'semicircle' && nextSequence.length === 2) {
        const p1 = points.find((p) => p.id === nextSequence[0]);
        const p2 = points.find((p) => p.id === nextSequence[1]);
        if (p1 && p2) {
          const pt1 = new Point2D(p1.id, p1.label, p1.x, p1.y);
          const pt2 = new Point2D(p2.id, p2.label, p2.x, p2.y);
          const semi = Arc2D.semicircle(pt1, pt2);

          const midPoint: PointElement2D = {
            id: `p_mid_${Date.now()}`,
            label: `O`,
            x: Math.round(semi.center.x * 100) / 100,
            y: Math.round(semi.center.y * 100) / 100,
            color: '#f59e0b',
            type: 'midpoint',
            parents: [p1.id, p2.id],
          };

          setPoints((prev) => [...prev, midPoint]);
          setArcs((prev) => [
            ...prev,
            {
              id: `semi_${Date.now()}`,
              label: `Nửa đường tròn ${p1.label}${p2.label}`,
              centerId: midPoint.id,
              radius: semi.radius,
              startAngle: semi.startAngle,
              endAngle: semi.endAngle,
              anticlockwise: false,
              parentIds: [p1.id, p2.id],
              color: '#ec4899',
            },
          ]);
        }
        setClickedPoints([]);
        return;
      }

      // Measurement: Distance between 2 points
      if (tool === 'measure_distance' && nextSequence.length === 2) {
        const p1 = points.find((p) => p.id === nextSequence[0]);
        const p2 = points.find((p) => p.id === nextSequence[1]);
        if (p1 && p2) {
          const dist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
          setMeasurements((prev) => [
            ...prev,
            {
              id: `dist_${Date.now()}`,
              type: 'distance',
              label: `${p1.label}${p2.label}`,
              value: dist,
              unit: ' cm',
              x: (p1.x + p2.x) / 2,
              y: (p1.y + p2.y) / 2 + 0.3,
            },
          ]);
        }
        setClickedPoints([]);
        return;
      }

      // Measurement: Angle ABC (vertex B)
      if (tool === 'measure_angle' && nextSequence.length === 3) {
        const pA = points.find((p) => p.id === nextSequence[0]);
        const pB = points.find((p) => p.id === nextSequence[1]);
        const pC = points.find((p) => p.id === nextSequence[2]);
        if (pA && pB && pC) {
          const vBA = { x: pA.x - pB.x, y: pA.y - pB.y };
          const vBC = { x: pC.x - pB.x, y: pC.y - pB.y };
          const dot = vBA.x * vBC.x + vBA.y * vBC.y;
          const magBA = Math.hypot(vBA.x, vBA.y);
          const magBC = Math.hypot(vBC.x, vBC.y);
          const cosTheta = Math.max(-1, Math.min(1, dot / (magBA * magBC)));
          const angleDeg = (Math.acos(cosTheta) * 180) / Math.PI;

          setMeasurements((prev) => [
            ...prev,
            {
              id: `ang_${Date.now()}`,
              type: 'angle',
              label: `∠${pA.label}${pB.label}${pC.label}`,
              value: angleDeg,
              unit: '°',
              x: pB.x,
              y: pB.y + 0.4,
            },
          ]);
        }
        setClickedPoints([]);
        return;
      }

      // Polygon tool: Closing the polygon when clicking first point again
      if (tool === 'polygon') {
        if (clickedPoints.length >= 2 && clickedPoints[0] === hitPoint.id) {
          // Closed polygon
          setPolygons((prev) => [
            ...prev,
            {
              id: `poly_${Date.now()}`,
              label: `Đa giác`,
              vertexIds: [...clickedPoints],
              color: '#38bdf8',
              fillOpacity: 0.15,
            },
          ]);
          setClickedPoints([]);
          return;
        }
      }

      setClickedPoints(nextSequence);
    }
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    // Pan canvas
    if (isPanningRef.current) {
      setOrigin({
        x: sx - panStartRef.current.x,
        y: sy - panStartRef.current.y,
      });
      return;
    }

    // Drag point in select tool
    if (draggingPointIdRef.current) {
      const world = toWorld(sx, sy);
      setPoints((prev) => {
        const next = prev.map((p) =>
          p.id === draggingPointIdRef.current
            ? { ...p, x: Math.round(world.wx * 100) / 100, y: Math.round(world.wy * 100) / 100 }
            : p
        );
        return recalculateDependencies(next);
      });
      return;
    }

    // Smart Snap calculation when hovering
    const world = toWorld(sx, sy);
    const snapEntities: SnapEntities = {
      points: points.map((p) => ({ id: p.id, label: p.label, x: p.x, y: p.y })),
      segments: segments
        .map((s) => {
          const p1 = points.find((p) => p.id === s.p1Id);
          const p2 = points.find((p) => p.id === s.p2Id);
          return p1 && p2
            ? { id: s.id, label: s.label, p1: { x: p1.x, y: p1.y }, p2: { x: p2.x, y: p2.y } }
            : null;
        })
        .filter(Boolean) as any[],
      circles: circles
        .map((c) => {
          const center = points.find((p) => p.id === c.centerId);
          return center
            ? { id: c.id, label: c.label, center: { x: center.x, y: center.y }, radius: c.radius }
            : null;
        })
        .filter(Boolean) as any[],
    };

    const snapResult = SmartSnapEngine.snap(
      { x: world.wx, y: world.wy },
      scale,
      snapEntities
    );
    activeSnapRef.current = snapResult;
    setHoveredSnap(snapResult);
  };

  const handleMouseUp = () => {
    isPanningRef.current = false;
    draggingPointIdRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setScale((prev) => Math.max(15, Math.min(200, prev * zoomFactor)));
  };

  const pointLabel = (id: string) => points.find((p) => p.id === id)?.label || '';

  return (
    <div className={`relative w-full h-full select-none overflow-hidden ${isDark ? 'bg-slate-950' : 'bg-slate-50'}`}>
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${
          tool === 'select'
            ? 'cursor-default'
            : tool === 'point'
            ? 'cursor-crosshair'
            : 'cursor-pointer'
        }`}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
      />

      {/* Floating Canvas Controls (Reset view, Zoom) */}
      <div className={`absolute bottom-4 right-4 flex items-center space-x-1.5 backdrop-blur-md border p-1 rounded-xl shadow-lg text-xs transition-colors ${
        isDark
          ? 'bg-slate-900/90 border-slate-800 text-slate-300'
          : 'bg-white/90 border-slate-200 text-slate-700'
      }`}>
        <button
          onClick={() => {
            const canvas = canvasRef.current;
            if (canvas) setOrigin({ x: canvas.clientWidth / 2, y: canvas.clientHeight / 2 });
            setScale(45);
          }}
          className={`px-2.5 py-1 rounded transition-colors ${
            isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
          }`}
          title="Đưa về tâm O(0,0)"
        >
          O(0, 0)
        </button>
        <button
          onClick={() => setScale((s) => Math.min(200, s * 1.2))}
          className={`px-2 py-1 rounded font-bold transition-colors ${
            isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
          }`}
          title="Phóng to"
        >
          +
        </button>
        <button
          onClick={() => setScale((s) => Math.max(15, s * 0.8))}
          className={`px-2 py-1 rounded font-bold transition-colors ${
            isDark ? 'bg-slate-800 hover:bg-slate-700 text-slate-200' : 'bg-slate-100 hover:bg-slate-200 text-slate-800'
          }`}
          title="Thu nhỏ"
        >
          -
        </button>
      </div>
    </div>
  );
};
