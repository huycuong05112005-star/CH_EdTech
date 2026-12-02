// ==============================================================================
// CH EdTech — Precision CAD Interactive Hero Viewport
// High-density, professional CAD & Vector Viewport for the Landing Page.
// Clean, minimal, responsive, and hardware-accelerated.
// ==============================================================================

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { smoothStrokePoints } from '../../core/drawing/algorithms';
import { PathPoint } from '../../core/drawing/types';
import { RotateCcw, Maximize2 } from 'lucide-react';

type CADMode = 'pyramid' | 'plane-p' | 'spline' | 'freehand';

interface BezierHandle {
  x: number;
  y: number;
}

export const InteractiveHeroPlayground: React.FC = () => {
  const navigate = useNavigate();
  const [mode, setMode] = useState<CADMode>('pyramid');
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Freehand State
  const [strokes, setStrokes] = useState<PathPoint[][]>([]);
  const [currentStroke, setCurrentStroke] = useState<PathPoint[] | null>(null);

  // Bézier Spline State
  const [p0, setP0] = useState<BezierHandle>({ x: 90, y: 190 });
  const [cp1, setCp1] = useState<BezierHandle>({ x: 170, y: 60 });
  const [cp2, setCp2] = useState<BezierHandle>({ x: 370, y: 60 });
  const [p1, setP1] = useState<BezierHandle>({ x: 450, y: 190 });
  const [draggingHandle, setDraggingHandle] = useState<'p0' | 'cp1' | 'cp2' | 'p1' | null>(null);

  // 3D Orbit State
  const [angleX, setAngleX] = useState<number>(0.35);
  const [angleY, setAngleY] = useState<number>(0.65);
  const [isOrbiting, setIsOrbiting] = useState<boolean>(false);
  const lastMousePos = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Initial demo stroke
  useEffect(() => {
    const demo: PathPoint[] = [];
    const cx = 270;
    const cy = 130;
    for (let t = 0; t <= Math.PI * 2; t += 0.15) {
      const scale = 120;
      const denom = 1 + Math.sin(t) * Math.sin(t);
      const x = cx + (scale * Math.cos(t)) / denom;
      const y = cy + (scale * Math.sin(t) * Math.cos(t)) / denom;
      demo.push({ x, y, pressure: 0.8 });
    }
    setStrokes([demo]);
  }, []);

  // 3D Projection Calculation
  const project3D = (
    v: [number, number, number],
    width: number,
    height: number,
    scale: number,
    offsetY = 12
  ): { x: number; y: number; z: number } => {
    let [x, y, z] = v;
    const cosY = Math.cos(angleY);
    const sinY = Math.sin(angleY);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    const cosX = Math.cos(angleX);
    const sinX = Math.sin(angleX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const dist = 3.6;
    const fov = dist / (dist + z2);
    return {
      x: width / 2 + x1 * scale * fov,
      y: height / 2 + offsetY - y2 * scale * fov,
      z: z2,
    };
  };

  // Render Loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const rect = canvas.getBoundingClientRect();
    if (canvas.width !== rect.width * dpr || canvas.height !== rect.height * dpr) {
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);
    const width = rect.width;
    const height = rect.height;

    // Background: Precision dark CAD slate
    ctx.fillStyle = '#0a0e17';
    ctx.fillRect(0, 0, width, height);

    // Millimeter Grid
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.28)';
    const gridSize = 24;
    for (let x = 0; x < width; x += gridSize) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }
    for (let y = 0; y < height; y += gridSize) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }

    // Origin Axes
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(79, 70, 229, 0.2)';
    ctx.beginPath();
    ctx.moveTo(width / 2, 0);
    ctx.lineTo(width / 2, height);
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();

    if (mode === 'pyramid') {
      // S.ABCD Pyramid
      const rawVertices: [number, number, number][] = [
        [0, 1.35, 0],   // 0: S
        [-1, -0.65, -1], // 1: A
        [1, -0.65, -1],  // 2: B
        [1, -0.65, 1],   // 3: C
        [-1, -0.65, 1],  // 4: D
        [0, -0.65, 0],   // 5: O
      ];

      const pts = rawVertices.map((v) => project3D(v, width, height, 115, 15));

      // Base shading
      ctx.fillStyle = 'rgba(56, 189, 248, 0.08)';
      ctx.beginPath();
      ctx.moveTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.closePath();
      ctx.fill();

      // Slant Faces shading (Back Face SAC)
      ctx.fillStyle = 'rgba(99, 102, 241, 0.06)';
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[2].x, pts[2].y);
      ctx.closePath();
      ctx.fill();

      // Solid Edges
      const edges = [
        [1, 2], [2, 3], [3, 4], [4, 1],
        [0, 1], [0, 2], [0, 3], [0, 4]
      ];

      ctx.lineWidth = 2;
      ctx.strokeStyle = '#38bdf8';
      for (const [i, j] of edges) {
        ctx.beginPath();
        ctx.moveTo(pts[i].x, pts[i].y);
        ctx.lineTo(pts[j].x, pts[j].y);
        ctx.stroke();
      }

      // Hidden Diagonals (dashed)
      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pts[1].x, pts[1].y);
      ctx.lineTo(pts[3].x, pts[3].y);
      ctx.moveTo(pts[2].x, pts[2].y);
      ctx.lineTo(pts[4].x, pts[4].y);
      ctx.stroke();

      // Perpendicular Height SO
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      ctx.lineTo(pts[5].x, pts[5].y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Labels & Vertices
      const labels = ['S', 'A', 'B', 'C', 'D', 'O'];
      for (let i = 0; i < pts.length; i++) {
        ctx.fillStyle = i === 0 ? '#f59e0b' : i === 5 ? '#10b981' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(pts[i].x, pts[i].y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#cbd5e1';
        ctx.font = '600 11px system-ui, sans-serif';
        ctx.fillText(labels[i], pts[i].x + 7, pts[i].y - 5);
      }
    } else if (mode === 'plane-p') {
      // Plane (P) and slanted line a (SGK 11 Hình 2)
      const planeVerts: [number, number, number][] = [
        [-1.6, 0, -0.9],
        [1.6, 0, -0.9],
        [1.1, 0, 0.9],
        [-2.1, 0, 0.9],
      ];

      const M_pt: [number, number, number] = [-0.6, 1.2, -0.1];
      const H_pt: [number, number, number] = [-0.6, 0, -0.1];
      const I_pt: [number, number, number] = [0.4, 0, 0.1];
      const A_top: [number, number, number] = [-1.1, 1.8, -0.2];
      const A_bottom: [number, number, number] = [1.2, -1.0, 0.3];

      const planePts = planeVerts.map((v) => project3D(v, width, height, 110, 8));
      const pM = project3D(M_pt, width, height, 110, 8);
      const pH = project3D(H_pt, width, height, 110, 8);
      const pI = project3D(I_pt, width, height, 110, 8);
      const pAtop = project3D(A_top, width, height, 110, 8);
      const pAbottom = project3D(A_bottom, width, height, 110, 8);

      const d1 = project3D([-0.2, 0, 0.7], width, height, 110, 8);
      const d2 = project3D([0.8, 0, -0.4], width, height, 110, 8);

      // Plane fill
      ctx.fillStyle = 'rgba(14, 165, 233, 0.12)';
      ctx.beginPath();
      ctx.moveTo(planePts[0].x, planePts[0].y);
      ctx.lineTo(planePts[1].x, planePts[1].y);
      ctx.lineTo(planePts[2].x, planePts[2].y);
      ctx.lineTo(planePts[3].x, planePts[3].y);
      ctx.closePath();
      ctx.fill();

      // Border
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#38bdf8';
      ctx.stroke();

      // Corner label
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 12px system-ui';
      ctx.fillText('(P)', planePts[3].x + 14, planePts[3].y - 8);

      // Projection a'
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#a855f7';
      ctx.beginPath();
      ctx.moveTo(pH.x - 35, pH.y);
      ctx.lineTo(pI.x + 30, pI.y);
      ctx.stroke();
      ctx.fillStyle = '#c084fc';
      ctx.font = 'italic 11px serif';
      ctx.fillText("a'", pH.x - 42, pH.y - 4);

      // Line d in plane
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(d1.x, d1.y);
      ctx.lineTo(d2.x, d2.y);
      ctx.stroke();
      ctx.fillStyle = '#cbd5e1';
      ctx.fillText('d', d2.x + 6, d2.y);

      // MH ⊥ (P)
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#10b981';
      ctx.beginPath();
      ctx.moveTo(pM.x, pM.y);
      ctx.lineTo(pH.x, pH.y);
      ctx.stroke();

      // Right angle marker
      ctx.strokeStyle = '#10b981';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(pH.x, pH.y - 6);
      ctx.lineTo(pH.x + 6, pH.y - 6);
      ctx.lineTo(pH.x + 6, pH.y);
      ctx.stroke();

      // Slanted line a (top solid)
      ctx.lineWidth = 2;
      ctx.strokeStyle = '#f59e0b';
      ctx.beginPath();
      ctx.moveTo(pAtop.x, pAtop.y);
      ctx.lineTo(pI.x, pI.y);
      ctx.stroke();
      ctx.fillStyle = '#fbbf24';
      ctx.fillText('a', pAtop.x - 12, pAtop.y);

      // Line a (piercing dashed)
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(pI.x, pI.y);
      ctx.lineTo(pAbottom.x, pAbottom.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Points
      const keyPts = [
        { pt: pM, label: 'M', color: '#f59e0b' },
        { pt: pH, label: 'H', color: '#10b981' },
      ];
      for (const p of keyPts) {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.pt.x, p.pt.y, 4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.font = 'bold 11px system-ui';
        ctx.fillText(p.label, p.pt.x + 6, p.pt.y - 5);
      }
    } else if (mode === 'spline') {
      // Tangents
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.4)';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);

      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(cp1.x, cp1.y);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(cp2.x, cp2.y);
      ctx.stroke();
      ctx.setLineDash([]);

      // Curve
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.bezierCurveTo(cp1.x, cp1.y, cp2.x, cp2.y, p1.x, p1.y);
      ctx.stroke();

      const drawKnot = (pt: BezierHandle, color: string, label: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.5;
        ctx.stroke();

        ctx.fillStyle = '#94a3b8';
        ctx.font = '10px monospace';
        ctx.fillText(label, pt.x + 8, pt.y - 5);
      };

      drawKnot(p0, '#10b981', 'P0');
      drawKnot(cp1, '#f59e0b', 'C1');
      drawKnot(cp2, '#f59e0b', 'C2');
      drawKnot(p1, '#ef4444', 'P1');
    } else if (mode === 'freehand') {
      const all = [...strokes, ...(currentStroke ? [currentStroke] : [])];
      for (const stroke of all) {
        if (stroke.length < 2) continue;
        const smoothed = smoothStrokePoints(stroke, 0.5);

        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';

        ctx.beginPath();
        ctx.moveTo(smoothed[0].x, smoothed[0].y);
        for (let i = 1; i < smoothed.length; i++) {
          ctx.lineTo(smoothed[i].x, smoothed[i].y);
        }
        ctx.stroke();
      }
    }

    ctx.restore();
  }, [mode, strokes, currentStroke, p0, cp1, cp2, p1, angleX, angleY]);

  useEffect(() => {
    render();
  }, [render]);

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'freehand') {
      setCurrentStroke([{ x, y, pressure: 0.8 }]);
    } else if (mode === 'spline') {
      const handles: { key: 'p0' | 'cp1' | 'cp2' | 'p1'; pt: BezierHandle }[] = [
        { key: 'p0', pt: p0 },
        { key: 'cp1', pt: cp1 },
        { key: 'cp2', pt: cp2 },
        { key: 'p1', pt: p1 },
      ];
      for (const h of handles) {
        if (Math.hypot(h.pt.x - x, h.pt.y - y) <= 14) {
          setDraggingHandle(h.key);
          break;
        }
      }
    } else if (mode === 'pyramid' || mode === 'plane-p') {
      setIsOrbiting(true);
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    if (mode === 'freehand' && currentStroke) {
      setCurrentStroke((prev) => (prev ? [...prev, { x, y, pressure: 0.8 }] : null));
    } else if (mode === 'spline' && draggingHandle) {
      const bx = Math.max(20, Math.min(rect.width - 20, x));
      const by = Math.max(20, Math.min(rect.height - 20, y));
      if (draggingHandle === 'p0') setP0({ x: bx, y: by });
      else if (draggingHandle === 'cp1') setCp1({ x: bx, y: by });
      else if (draggingHandle === 'cp2') setCp2({ x: bx, y: by });
      else if (draggingHandle === 'p1') setP1({ x: bx, y: by });
    } else if ((mode === 'pyramid' || mode === 'plane-p') && isOrbiting) {
      const dx = e.clientX - lastMousePos.current.x;
      const dy = e.clientY - lastMousePos.current.y;
      setAngleY((prev) => prev + dx * 0.012);
      setAngleX((prev) => Math.max(-1.1, Math.min(1.1, prev + dy * 0.012)));
      lastMousePos.current = { x: e.clientX, y: e.clientY };
    }
  };

  const handlePointerUp = () => {
    if (mode === 'freehand' && currentStroke) {
      setStrokes((prev) => [...prev, currentStroke]);
      setCurrentStroke(null);
    }
    setDraggingHandle(null);
    setIsOrbiting(false);
  };

  return (
    <div className="w-full max-w-4xl mx-auto rounded-xl bg-slate-900 border border-slate-800 shadow-xl overflow-hidden text-slate-200">
      {/* Top Precision Toolbar */}
      <div className="px-4 py-2 bg-slate-950 border-b border-slate-800/80 flex items-center justify-between text-xs">
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 rounded-full bg-emerald-400" />
          <span className="font-mono text-slate-400 font-medium text-[11px]">
            CAD Viewport &bull; Live Projection
          </span>
        </div>

        {/* Mode Selector */}
        <div className="flex items-center space-x-1 bg-slate-900 p-0.5 rounded-lg border border-slate-800">
          <button
            onClick={() => setMode('pyramid')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              mode === 'pyramid' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Chóp S.ABCD
          </button>
          <button
            onClick={() => setMode('plane-p')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              mode === 'plane-p' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Mặt Phẳng (P)
          </button>
          <button
            onClick={() => setMode('spline')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              mode === 'spline' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Bézier Spline
          </button>
          <button
            onClick={() => setMode('freehand')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors ${
              mode === 'freehand' ? 'bg-primary-600 text-white shadow-xs' : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            Vẽ Nét Mượt
          </button>
        </div>

        {mode === 'freehand' && (
          <button
            onClick={() => {
              setStrokes([]);
              setCurrentStroke(null);
            }}
            className="p-1 text-slate-400 hover:text-white"
            title="Xóa nét vẽ"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Canvas Viewport */}
      <div className="relative w-full h-[300px] select-none touch-none">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerLeave={handlePointerUp}
          className="w-full h-full block cursor-crosshair"
        />

        {/* Telemetry Hint Overlay */}
        <div className="absolute bottom-2.5 left-3 text-[10px] font-mono text-slate-400 pointer-events-none flex items-center space-x-2">
          <span>
            {mode === 'pyramid' && 'Nhấp giữ chuột xoay 360° | Khối chóp chuẩn SGK'}
            {mode === 'plane-p' && 'Hình 2 SGK 11: Đường thẳng xiên a và hình chiếu a\' ⊥ MH'}
            {mode === 'spline' && 'Kéo các mấu tiếp tuyến C1, C2 để biến dạng đường cong'}
            {mode === 'freehand' && 'Vẽ nét tự do, thuật toán Catmull-Rom tự làm mịn'}
          </span>
        </div>

        <button
          onClick={() => navigate('/workspace?mode=geometry-3d')}
          className="absolute bottom-2.5 right-3 px-2.5 py-1 rounded-md bg-slate-800/90 hover:bg-slate-700 text-slate-300 text-[11px] font-medium flex items-center space-x-1 border border-slate-700 transition-colors"
        >
          <Maximize2 className="w-3 h-3" />
          <span>Mở toàn màn hình</span>
        </button>
      </div>
    </div>
  );
};
