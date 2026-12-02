import React from 'react';
import {
  ChevronRight,
  ChevronLeft,
  Trash2,
  Layers,
  Sparkles,
  Info,
} from 'lucide-react';
import { PointElement2D, SegmentElement2D, CircleElement2D } from '../../pages/workspace/GeometryCanvas2D';

interface ContextualInspectorProps {
  isOpen: boolean;
  onToggle: () => void;
  selectedId: string | null;
  points: PointElement2D[];
  segments: SegmentElement2D[];
  circles: CircleElement2D[];
  onUpdatePoint?: (id: string, updates: Partial<PointElement2D>) => void;
  onUpdateCircle?: (id: string, updates: Partial<CircleElement2D>) => void;
  onDeleteElement?: (id: string) => void;
  onQuickAction?: (action: string, entityId: string) => void;
}

export const ContextualInspector: React.FC<ContextualInspectorProps> = ({
  isOpen,
  onToggle,
  selectedId,
  points,
  segments,
  circles,
  onUpdatePoint,
  onUpdateCircle,
  onDeleteElement,
  onQuickAction,
}) => {
  const selectedPoint = points.find((p) => p.id === selectedId);
  const selectedSegment = segments.find((s) => s.id === selectedId);
  const selectedCircle = circles.find((c) => c.id === selectedId);

  if (!isOpen) {
    return (
      <button
        onClick={onToggle}
        className="absolute right-0 top-1/2 -translate-y-1/2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-1.5 rounded-l-xl shadow-lg text-slate-600 dark:text-slate-400 hover:text-primary-600 dark:hover:text-primary-400 z-20 transition-all"
        title="Mở bảng thuộc tính (Inspector)"
      >
        <ChevronLeft className="w-4 h-4" />
      </button>
    );
  }

  return (
    <aside className="w-72 bg-white/95 dark:bg-slate-900/95 border-l border-slate-200 dark:border-slate-800 flex flex-col h-full z-20 select-none shadow-xl backdrop-blur-md transition-colors text-xs">
      {/* Header */}
      <div className="h-11 px-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 font-medium">
        <div className="flex items-center space-x-2 text-slate-700 dark:text-slate-200 font-semibold">
          <Layers className="w-4 h-4 text-primary-500" />
          <span>Thuộc Tính (Inspector)</span>
        </div>
        <button
          onClick={onToggle}
          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
          title="Thu gọn bảng"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Body: Contextual content based on selection */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4">
        {/* CASE 1: POINT SELECTED */}
        {selectedPoint && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full inline-block shadow-sm"
                  style={{ backgroundColor: selectedPoint.color || '#38bdf8' }}
                />
                Điểm {selectedPoint.label}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                {selectedPoint.type}
              </span>
            </div>

            {/* Coordinates Edit */}
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <label className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                Tọa độ Descartes (x, y)
              </label>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div>
                  <span className="text-[10px] text-slate-400">X:</span>
                  <input
                    type="number"
                    step="0.1"
                    value={selectedPoint.x}
                    onChange={(e) =>
                      onUpdatePoint?.(selectedPoint.id, { x: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono"
                  />
                </div>
                <div>
                  <span className="text-[10px] text-slate-400">Y:</span>
                  <input
                    type="number"
                    step="0.1"
                    value={selectedPoint.y}
                    onChange={(e) =>
                      onUpdatePoint?.(selectedPoint.id, { y: parseFloat(e.target.value) || 0 })
                    }
                    className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded px-2 py-1 text-xs text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Color Palette */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-semibold text-slate-500">Màu sắc hiển thị</label>
              <div className="flex items-center space-x-2">
                {['#38bdf8', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#ef4444'].map((c) => (
                  <button
                    key={c}
                    onClick={() => onUpdatePoint?.(selectedPoint.id, { color: c })}
                    className={`w-6 h-6 rounded-full border-2 transition-transform ${
                      selectedPoint.color === c ? 'border-primary-500 scale-110' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: c }}
                  />
                ))}
              </div>
            </div>

            {/* Quick Math Operations */}
            <div className="space-y-1.5 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-500" />
                Thao tác hình học nhanh
              </label>
              <div className="grid grid-cols-1 gap-1.5">
                <button
                  onClick={() => onQuickAction?.('create_circumcircle', selectedPoint.id)}
                  className="px-2.5 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-left transition-colors text-slate-700 dark:text-slate-200 flex items-center justify-between"
                >
                  <span>Dựng tiếp tuyến tại điểm này</span>
                  <span className="text-[10px] text-slate-400 font-mono">1-click</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* CASE 2: CIRCLE SELECTED */}
        {selectedCircle && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white flex items-center gap-1.5">
                <span
                  className="w-3 h-3 rounded-full inline-block shadow-sm"
                  style={{ backgroundColor: selectedCircle.color || '#f59e0b' }}
                />
                Đường tròn {selectedCircle.label}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                {selectedCircle.kind}
              </span>
            </div>

            {/* Radius Slider & Numerical Input */}
            <div className="space-y-2 bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
              <div className="flex justify-between items-center">
                <span className="text-[11px] font-semibold text-slate-500">Bán kính R:</span>
                <span className="font-mono font-bold text-primary-500 text-sm">
                  {selectedCircle.radius.toFixed(2)}
                </span>
              </div>
              <input
                type="range"
                min="0.5"
                max="10"
                step="0.05"
                value={selectedCircle.radius}
                onChange={(e) =>
                  onUpdateCircle?.(selectedCircle.id, { radius: parseFloat(e.target.value) || 1 })
                }
                className="w-full h-1.5 bg-slate-200 dark:bg-slate-800 rounded-lg appearance-none cursor-pointer accent-primary-500"
              />
            </div>

            {/* Geometric Metrics Readout */}
            <div className="space-y-1.5 bg-slate-50 dark:bg-slate-950/70 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Chu vi (2πR):</span>
                <strong className="font-mono text-slate-900 dark:text-white">
                  {(2 * Math.PI * selectedCircle.radius).toFixed(3)}
                </strong>
              </div>
              <div className="flex justify-between">
                <span>Diện tích (πR²):</span>
                <strong className="font-mono text-emerald-500">
                  {(Math.PI * Math.pow(selectedCircle.radius, 2)).toFixed(3)}
                </strong>
              </div>
            </div>
          </div>
        )}

        {/* CASE 3: SEGMENT SELECTED */}
        {selectedSegment && (
          <div className="space-y-3.5">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                Đoạn thẳng {selectedSegment.label}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 font-mono">
                Segment
              </span>
            </div>
            <div className="p-3 bg-slate-50 dark:bg-slate-950/70 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Điểm đầu:</span>
                <strong className="font-mono text-primary-500">{selectedSegment.p1Id}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Điểm cuối:</span>
                <strong className="font-mono text-primary-500">{selectedSegment.p2Id}</strong>
              </div>
            </div>
          </div>
        )}

        {/* CASE 4: NOTHING SELECTED -> DOCUMENT PROPERTIES */}
        {!selectedPoint && !selectedSegment && !selectedCircle && (
          <div className="space-y-4 text-slate-500">
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800/80 text-center space-y-1.5">
              <Info className="w-5 h-5 mx-auto text-primary-500" />
              <p className="font-semibold text-slate-700 dark:text-slate-300">
                Chưa chọn phần tử nào
              </p>
              <p className="text-[11px]">
                Nhấp vào bất kỳ điểm, đoạn thẳng hoặc đường tròn trên bảng để xem và hiệu chỉnh tọa độ.
              </p>
            </div>

            <div className="space-y-2">
              <span className="font-semibold text-[11px] uppercase tracking-wider text-slate-400">
                Thống kê tài liệu hiện tại
              </span>
              <div className="bg-slate-50 dark:bg-slate-950/70 p-3 rounded-xl border border-slate-200 dark:border-slate-800 space-y-1.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                <div className="flex justify-between">
                  <span>Tổng số điểm:</span>
                  <strong className="text-slate-900 dark:text-slate-100">{points.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Tổng số đoạn:</span>
                  <strong className="text-slate-900 dark:text-slate-100">{segments.length}</strong>
                </div>
                <div className="flex justify-between">
                  <span>Tổng số đường tròn:</span>
                  <strong className="text-slate-900 dark:text-slate-100">{circles.length}</strong>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Delete Element Button if selected */}
        {selectedId && (
          <div className="pt-4 border-t border-slate-200 dark:border-slate-800">
            <button
              onClick={() => onDeleteElement?.(selectedId)}
              className="w-full px-3 py-2 rounded-xl bg-rose-50 dark:bg-rose-950/30 hover:bg-rose-100 dark:hover:bg-rose-900/40 text-rose-600 dark:text-rose-400 font-semibold flex items-center justify-center space-x-1.5 border border-rose-200 dark:border-rose-900/40 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Xóa phần tử này</span>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
};
