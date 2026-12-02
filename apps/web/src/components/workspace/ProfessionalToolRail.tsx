// ==============================================================================
// CH EdTech — Professional Left Tool Rail System (CAD-Grade Workspace Controls)
// Inspired by hocthatgioi.vn: Flexible Polygons (Triangle, Quad, Pentagon, Hexagon, Octagon)
// ==============================================================================

import React, { useState } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import {
  MousePointer,
  Hand,
  PenTool,
  Eraser,
  Minus,
  Circle,
  Spline,
  Shapes,
  Sparkles,
  ChevronRight,
  Layers,
} from 'lucide-react';

interface ProfessionalToolRailProps {
  onToggleAi?: () => void;
  isAiOpen?: boolean;
}

export const ProfessionalToolRail: React.FC<ProfessionalToolRailProps> = ({
  onToggleAi,
  isAiOpen,
}) => {
  const {
    activeTool,
    setTool,
    setPolygonSides,
  } = useDrawingStore();

  const [isPolygonFlyoutOpen, setIsPolygonFlyoutOpen] = useState(false);

  const handleSelectPolygon = (sides: number) => {
    setPolygonSides(sides);
    setTool('shape_polygon');
    setIsPolygonFlyoutOpen(false);
  };

  return (
    <div className="absolute left-3 top-3 z-30 flex flex-col items-center py-2 px-1 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl space-y-1 select-none">
      {/* 1. Selection Tool (V) */}
      <button
        onClick={() => setTool('select')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'select'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Trỏ chuột (V): Chọn & Di chuyển đối tượng | Kéo khoảng trống để di chuyển không gian vẽ (Pan) | Kéo đỉnh để nắn hình"
      >
        <MousePointer className="w-4 h-4" />
      </button>

      {/* 1b. Hand / Pan Tool (H) */}
      <button
        onClick={() => setTool('hand')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'hand'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Bàn tay di chuyển không gian (H / Phím Space): Nhấp & kéo bất kỳ đâu để di chuyển vùng nhìn"
      >
        <Hand className="w-4 h-4" />
      </button>

      {/* 2. Freehand Pen Tool (P) */}
      <button
        onClick={() => setTool('pen')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'pen'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Bút vẽ tự do làm mượt Catmull-Rom (P)"
      >
        <PenTool className="w-4 h-4" />
      </button>

      {/* 3. ERASER TOOL (E) */}
      <button
        onClick={() => setTool('eraser')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'eraser'
            ? 'bg-rose-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600'
        }`}
        title="Tẩy nét vẽ / Xóa phần tử (E) - Nhấp hoặc kéo quét để tẩy"
      >
        <Eraser className="w-4 h-4" />
      </button>

      <div className="w-6 h-px bg-slate-200 dark:bg-slate-800 my-1" />

      {/* 4. Line Tool (L) */}
      <button
        onClick={() => setTool('shape_line')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'shape_line'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Đoạn thẳng (L) - Giữ Shift để khóa góc chuẩn 15°/45°/90°"
      >
        <Minus className="w-4 h-4" />
      </button>

      {/* 4b. Polyline / Connected Multi-Segment Tool */}
      <button
        onClick={() => setTool('polyline')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'polyline'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Vẽ đa giác / Nối điểm liên tiếp: Nhấp từng đỉnh, nhấp đúp hoặc Enter để hoàn tất"
      >
        <Spline className="w-4 h-4" />
      </button>

      {/* 5. Circle Tool (C) */}
      <button
        onClick={() => setTool('shape_circle')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'shape_circle'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Hình tròn / Đường tròn (C)"
      >
        <Circle className="w-4 h-4" />
      </button>

      {/* 5b. Mặt Phẳng Không Gian (P) */}
      <button
        onClick={() => setTool('shape_plane')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'shape_plane'
            ? 'bg-sky-500 text-white shadow-sm'
            : 'text-sky-600 dark:text-sky-400 hover:bg-sky-50 dark:hover:bg-sky-950/40'
        }`}
        title="Dựng Mặt Phẳng (P): Kéo trên màn hình để vẽ mặt phẳng nghiêng không gian 3D"
      >
        <Layers className="w-4 h-4" />
      </button>

      {/* 6. Polygon Tool with Expandable Flyout (Triangle, Quad, Pentagon, Hexagon, Octagon) */}
      <div className="relative">
        <button
          onClick={() => {
            setIsPolygonFlyoutOpen((prev) => !prev);
            setTool('shape_polygon');
          }}
          className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
            activeTool === 'shape_polygon' || activeTool === 'shape_triangle' || activeTool === 'shape_rect'
              ? 'bg-primary-600 text-white shadow-sm'
              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Đa giác hình học: Tam giác, Tứ giác, Ngũ giác, Lục giác, Bát giác"
        >
          <Shapes className="w-4 h-4" />
        </button>

        {/* Polygon Flyout Dropdown */}
        {isPolygonFlyoutOpen && (
          <div className="absolute left-12 top-0 z-50 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-1.5 w-52 space-y-1 animate-in fade-in slide-in-from-left-2">
            <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 px-2 py-1">
              Chọn dạng hình học
            </div>
            <button
              onClick={() => {
                setTool('shape_plane');
                setIsPolygonFlyoutOpen(false);
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-bold text-sky-600 dark:text-sky-400 bg-sky-50 dark:bg-sky-950/40 hover:bg-sky-100 dark:hover:bg-sky-900/40 flex items-center justify-between transition-colors"
            >
              <span>📐 Mặt phẳng (P) (Hình bình hành 3D)</span>
              <ChevronRight className="w-3.5 h-3.5 opacity-50" />
            </button>
            {[
              { sides: 3, label: 'Tam giác (3 đỉnh)' },
              { sides: 4, label: 'Tứ giác (4 đỉnh)' },
              { sides: 5, label: 'Ngũ giác đều (5 đỉnh)' },
              { sides: 6, label: 'Lục giác đều (6 đỉnh)' },
              { sides: 8, label: 'Bát giác đều (8 đỉnh)' },
            ].map((p) => (
              <button
                key={p.sides}
                onClick={() => handleSelectPolygon(p.sides)}
                className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 hover:text-primary-600 dark:hover:text-primary-400 flex items-center justify-between transition-colors"
              >
                <span>{p.label}</span>
                <ChevronRight className="w-3.5 h-3.5 opacity-50" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 7. Bézier Spline Tool (G) */}
      <button
        onClick={() => setTool('bezier_pen')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'bezier_pen'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Đường cong Bézier chính xác (G)"
      >
        <Spline className="w-4 h-4" />
      </button>

      <div className="w-6 h-px bg-slate-200 dark:bg-slate-800 my-1" />

      {/* 8. AI DRAWING ASSISTANT TOGGLE */}
      <button
        onClick={onToggleAi}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          isAiOpen
            ? 'bg-gradient-to-r from-amber-500 to-primary-600 text-white shadow-sm'
            : 'text-amber-500 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40'
        }`}
        title="Mở Trợ Lý Vẽ AI (Mô tả hình học & dựng tự động)"
      >
        <Sparkles className="w-4 h-4" />
      </button>
    </div>
  );
};
