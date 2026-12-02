// ==============================================================================
// CH EdTech — Quick Mathematical Annotation Bar
// 1-Click Fast Construction Stamps for 2D Geometry & Chalkboard Drawing:
// Right Angles, Angle Arcs, Equal Ticks, Midpoints, Altitudes, Dashed Lines & Auto-Shape.
// ==============================================================================

import React from 'react';
import { ChevronsRight, Sparkles } from 'lucide-react';

export interface QuickMathToolsBarProps {
  onAddRightAngle?: () => void;
  onAddAngleArc?: () => void;
  onAddEqualTicks?: () => void;
  onAddParallelMarks?: () => void;
  onAddAltitude?: () => void;
  onAddMidpoint?: () => void;
  onToggleDashedLine?: () => void;
  isDashedActive?: boolean;
  autoShape?: boolean;
  onToggleAutoShape?: () => void;
}

export const QuickMathToolsBar: React.FC<QuickMathToolsBarProps> = ({
  onAddRightAngle,
  onAddAngleArc,
  onAddEqualTicks,
  onAddParallelMarks,
  onAddAltitude,
  onAddMidpoint,
  onToggleDashedLine,
  isDashedActive = false,
  autoShape = true,
  onToggleAutoShape,
}) => {
  return (
    <div className="h-9 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between gap-2 shrink-0 z-15 transition-colors select-none">
      {/* Quick SGK Annotation Stamps */}
      <div className="flex items-center space-x-1.5 overflow-x-auto no-scrollbar">
        <span className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 mr-1 hidden sm:inline">
          Công Cụ Nhanh SGK:
        </span>

        {/* Right Angle Stamp */}
        <button
          onClick={onAddRightAngle}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Đánh dấu góc vuông (90°)"
        >
          <span className="font-mono text-primary-500 font-bold">⊾</span>
          <span className="hidden md:inline">Góc Vuông</span>
        </button>

        {/* Angle Arc Stamp */}
        <button
          onClick={onAddAngleArc}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Đánh dấu góc nhọn (α, β, φ)"
        >
          <span className="font-mono text-amber-500 font-bold">∠α</span>
          <span className="hidden md:inline">Cung Góc</span>
        </button>

        {/* Equal Length Ticks */}
        <button
          onClick={onAddEqualTicks}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Đánh dấu 2 đoạn thẳng bằng nhau (//)"
        >
          <span className="font-mono text-emerald-500 font-bold">∥</span>
          <span className="hidden md:inline">Bằng Nhau</span>
        </button>

        {/* Parallel Marks */}
        <button
          onClick={onAddParallelMarks}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Đánh dấu 2 đường thẳng song song (>>)"
        >
          <ChevronsRight className="w-3.5 h-3.5 text-sky-500" />
          <span className="hidden md:inline">Song Song</span>
        </button>

        {/* Midpoint Stamp */}
        <button
          onClick={onAddMidpoint}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Dựng trung điểm nhanh"
        >
          <span className="font-mono text-indigo-500 font-bold">•M•</span>
          <span className="hidden md:inline">Trung Điểm</span>
        </button>

        {/* Altitude Stamp */}
        <button
          onClick={onAddAltitude}
          className="px-2 py-1 rounded-lg text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 text-xs font-semibold flex items-center space-x-1 border border-slate-200/80 dark:border-slate-800 transition-colors"
          title="Hạ đường cao vuông góc"
        >
          <span className="font-mono text-rose-500 font-bold">⊥H</span>
          <span className="hidden md:inline">Đường Cao</span>
        </button>

        {/* Dashed Hidden Line Toggle */}
        <button
          onClick={onToggleDashedLine}
          className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-all ${
            isDashedActive
              ? 'bg-primary-100 text-primary-800 dark:bg-primary-950/60 dark:text-primary-300 border border-primary-300 dark:border-primary-700'
              : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
          }`}
          title="Vẽ nét đứt (cạnh khuất hình học)"
        >
          <span className="font-mono font-bold">- -</span>
          <span className="hidden md:inline">Nét Đứt</span>
        </button>

        {/* Auto-Shape Smart Ink Toggle */}
        {onToggleAutoShape && (
          <button
            onClick={onToggleAutoShape}
            className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1 transition-all ${
              autoShape
                ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-700'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-800'
            }`}
            title="Tự động chuẩn hóa nét vẽ tay thành đoạn thẳng/hình tròn/tam giác chuẩn"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span className="hidden md:inline">Auto-Shape</span>
          </button>
        )}
      </div>
    </div>
  );
};
