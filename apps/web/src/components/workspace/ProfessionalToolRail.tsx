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
  Highlighter,
  SlidersHorizontal,
  X,
  Wand2,
  Type,
} from 'lucide-react';
import { PenPreset } from '../../core/whiteboard/notebookEngine';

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
    stroke,
    setStroke,
    penPreset,
    setPenPreset,
    strokePattern,
    setStrokePattern,
    autoShape,
    setAutoShape,
  } = useDrawingStore();

  const [isPolygonFlyoutOpen, setIsPolygonFlyoutOpen] = useState(false);
  const [showPenPopover, setShowPenPopover] = useState(false);

  const penColors = ['#38bdf8', '#2563eb', '#ffffff', '#0f172a', '#10b981', '#fbbf24', '#f43f5e', '#a855f7'];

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
        onClick={() => {
          if (activeTool === 'pen') setShowPenPopover((v) => !v);
          else {
            if (penPreset === 'highlighter') setPenPreset('ballpoint');
            setTool('pen');
          }
        }}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'pen'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Bút vẽ tự do linh hoạt (P) - Nhấp lại để đổi đầu bút"
      >
        <PenTool className="w-4 h-4" />
      </button>

      {/* 2b. Highlighter Pen */}
      <button
        onClick={() => {
          setPenPreset('highlighter');
          setTool('highlighter');
        }}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'highlighter'
            ? 'bg-amber-500 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Bút dạ quang đánh dấu"
      >
        <Highlighter className="w-4 h-4" />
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

      {/* 3b. TEXT TOOL */}
      <button
        onClick={() => setTool('text')}
        className={`w-9 h-9 rounded-lg flex items-center justify-center transition-all ${
          activeTool === 'text'
            ? 'bg-primary-600 text-white shadow-sm'
            : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
        }`}
        title="Viết chữ / Công thức (T) - Nhấp đúp chữ để sửa, dùng Trỏ chuột (V) kéo khoanh để di chuyển"
      >
        <Type className="w-4 h-4" />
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

      {/* 8. Flexible Pen Customizer Trigger */}
      <div className="relative">
        <button
          onClick={() => setShowPenPopover((v) => !v)}
          className={`w-9 h-9 rounded-lg flex flex-col items-center justify-center gap-0.5 border transition-all ${
            showPenPopover
              ? 'bg-slate-100 dark:bg-slate-800 border-primary-500 text-primary-600 dark:text-white'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Tuỳ chỉnh đầu bút, cỡ nét, độ mờ, màu & nét đứt"
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span
            className="w-4 h-1.5 rounded-full border border-slate-400/50"
            style={{ backgroundColor: stroke.color }}
          />
        </button>

        {showPenPopover && (
          <div className="absolute left-12 bottom-0 z-50 w-64 bg-slate-900/95 backdrop-blur-md border border-slate-700 rounded-2xl shadow-2xl p-3 space-y-3 text-xs text-slate-200">
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <span className="font-bold text-white">Bút Vẽ & Dựng Hình Linh Hoạt</span>
              <button onClick={() => setShowPenPopover(false)} className="text-slate-400 hover:text-white">
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Kiểu đầu bút</div>
              <div className="grid grid-cols-2 gap-1">
                {[
                  { id: 'ballpoint' as PenPreset, label: 'Bút bi đều' },
                  { id: 'fountain' as PenPreset, label: 'Bút mực thanh đậm' },
                  { id: 'chalk' as PenPreset, label: 'Phấn bảng' },
                  { id: 'highlighter' as PenPreset, label: 'Dạ quang' },
                ].map((nib) => (
                  <button
                    key={nib.id}
                    onClick={() => {
                      setPenPreset(nib.id);
                      setTool(nib.id === 'highlighter' ? 'highlighter' : 'pen');
                    }}
                    className={`px-2 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors ${
                      penPreset === nib.id
                        ? 'bg-sky-600 text-white border-sky-500'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                    }`}
                  >
                    {nib.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-400">Cỡ nét</span>
                <span className="font-mono font-bold text-sky-400">{stroke.width} px</span>
              </div>
              <input
                type="range"
                min={1}
                max={18}
                step={0.5}
                value={stroke.width}
                onChange={(e) => setStroke({ width: parseFloat(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="flex justify-between text-[11px] mb-1">
                <span className="text-slate-400">Độ đậm mực</span>
                <span className="font-mono font-bold text-sky-400">{Math.round((stroke.opacity ?? 1) * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.3}
                max={1}
                step={0.05}
                value={stroke.opacity ?? 1}
                onChange={(e) => setStroke({ opacity: parseFloat(e.target.value) })}
                className="w-full accent-sky-500"
              />
            </div>

            <div>
              <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Màu nét & Bảng màu tự chọn</div>
              <div className="flex flex-wrap items-center gap-1.5">
                {penColors.map((hex) => (
                  <button
                    key={hex}
                    onClick={() => setStroke({ color: hex })}
                    className={`w-5 h-5 rounded-full border-2 ${
                      stroke.color === hex ? 'border-sky-400 scale-110' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: hex }}
                  />
                ))}
                <input
                  type="color"
                  value={stroke.color}
                  onChange={(e) => setStroke({ color: e.target.value })}
                  className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                  title="Chọn bất kỳ màu nào"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-800">
              <button
                onClick={() => setStrokePattern(strokePattern === 'dashed' ? 'solid' : 'dashed')}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border ${
                  strokePattern === 'dashed'
                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/70'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                {strokePattern === 'dashed' ? '- - Nét đứt' : '— Nét liền'}
              </button>
              <button
                onClick={() => setAutoShape(!autoShape)}
                className={`px-2 py-1.5 rounded-lg text-[11px] font-bold border flex items-center justify-center gap-1 ${
                  autoShape
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/70'
                    : 'bg-slate-800 text-slate-400 border-slate-700'
                }`}
              >
                <Wand2 className="w-3 h-3" />
                <span>Nắn nét</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 9. AI DRAWING ASSISTANT TOGGLE */}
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
