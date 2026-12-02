// ==============================================================================
// CH EdTech — 3D Slicing & Dissection Studio (Mổ Xẻ & Cắt Khối 3D Chuyên Nghiệp)
// Features: Explode view, 2D Net Unfold, X-Ray Wireframe, Plane Slicing (α),
// Cross-Section Calculation, Split & Separate Solids, Simson Volume Ratios.
// ==============================================================================

import React, { useState } from 'react';
import {
  Scissors,
  Layers,
  Sparkles,
  Maximize2,
  Minimize2,
  X,
  Play,
  Square,
  RefreshCw,
  Eye,
  BookOpen,
} from 'lucide-react';
import { Polyhedron, Point3D, CrossSectionSolver } from '@ch-edtech/geometry-core';

export interface SlicingAndDissectionPanelProps {
  polyhedron: Polyhedron;
  isOpen: boolean;
  onClose: () => void;
  // Dissection states
  explodeFactor: number;
  onExplodeChange: (val: number) => void;
  unfoldFactor: number;
  onUnfoldChange: (val: number) => void;
  isUnfoldPlaying: boolean;
  onToggleUnfoldPlay: () => void;
  xrayMode: boolean;
  onToggleXray: () => void;
  onResetDissection: () => void;
  // Slicing states
  isCuttingActive: boolean;
  onToggleCutting: (active: boolean) => void;
  cuttingMode: 'parallel_base' | 'three_points' | 'tilted_angle';
  onCuttingModeChange: (mode: 'parallel_base' | 'three_points' | 'tilted_angle') => void;
  sliceHeightRatio: number; // [0.1, 0.9]
  onSliceHeightChange: (val: number) => void;
  simsonRatios: [number, number, number]; // [SM/SA, SN/SB, SP/SC]
  onSimsonRatiosChange: (ratios: [number, number, number]) => void;
  tiltAngle: number; // [15, 75] degrees
  onTiltAngleChange: (val: number) => void;
  splitSeparation: number; // [0, 1]
  onSplitSeparationChange: (val: number) => void;
  // Sweep & Split animations
  isSweepPlaying?: boolean;
  onToggleSweepPlay?: () => void;
  isSplitPlaying?: boolean;
  onToggleSplitPlay?: () => void;
  onOpenTextbookProblems?: () => void;
  // Calculated cross-section
  crossSectionVertices: Point3D[];
  crossSectionArea: number;
  onOpenStepSolution: () => void;
}

export const SlicingAndDissectionPanel: React.FC<SlicingAndDissectionPanelProps> = ({
  polyhedron,
  isOpen,
  onClose,
  explodeFactor,
  onExplodeChange,
  unfoldFactor,
  onUnfoldChange,
  isUnfoldPlaying,
  onToggleUnfoldPlay,
  xrayMode,
  onToggleXray,
  onResetDissection,
  isCuttingActive,
  onToggleCutting,
  cuttingMode,
  onCuttingModeChange,
  sliceHeightRatio,
  onSliceHeightChange,
  simsonRatios,
  onSimsonRatiosChange,
  tiltAngle,
  onTiltAngleChange,
  splitSeparation,
  onSplitSeparationChange,
  isSweepPlaying = false,
  onToggleSweepPlay,
  isSplitPlaying = false,
  onToggleSplitPlay,
  onOpenTextbookProblems,
  crossSectionVertices,
  crossSectionArea,
  onOpenStepSolution,
}) => {
  const [activeTab, setActiveTab] = useState<'slice' | 'dissect'>('slice');
  const [isMinimized, setIsMinimized] = useState(false);

  if (!isOpen) return null;

  const totalVolume = polyhedron.calculateVolume();
  const shapeName = CrossSectionSolver.getCrossSectionName(crossSectionVertices.length);

  // Compute Simson ratio or Height ratio volume
  let upperRatio = 0.5;
  if (cuttingMode === 'parallel_base') {
    const k = 1 - sliceHeightRatio;
    upperRatio = Math.pow(k, 3);
  } else if (cuttingMode === 'three_points') {
    upperRatio = simsonRatios[0] * simsonRatios[1] * simsonRatios[2];
  } else {
    upperRatio = 0.5;
  }
  const upperVolume = Math.round(totalVolume * upperRatio * 100) / 100;
  const lowerVolume = Math.round((totalVolume - upperVolume) * 100) / 100;

  return (
    <div className="absolute right-4 top-16 z-30 w-96 max-w-[calc(100vw-2rem)] bg-white/95 dark:bg-slate-900/95 backdrop-blur-md rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden transition-all duration-200">
      {/* 1. Header */}
      <div className="px-4 py-2.5 bg-gradient-to-r from-amber-500/10 via-primary-500/10 to-indigo-500/10 dark:from-amber-950/40 dark:via-primary-950/40 dark:to-indigo-950/40 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-amber-500 flex items-center justify-center text-white shadow-sm">
            <Scissors className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 flex items-center space-x-1.5">
              <span>Mổ Xẻ & Cắt Khối 3D</span>
              <span className="text-[10px] px-1.5 py-0.2 bg-amber-100 dark:bg-amber-950/80 text-amber-700 dark:text-amber-300 rounded font-semibold border border-amber-300 dark:border-amber-800">
                PRO SGK
              </span>
            </h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">
              {polyhedron.label} • V = {totalVolume} đvtt
            </p>
          </div>
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => setIsMinimized(!isMinimized)}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title={isMinimized ? 'Mở rộng' : 'Thu nhỏ'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
            title="Đóng bảng mổ xẻ"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* 2. Sub-Tabs */}
          <div className="grid grid-cols-2 p-1.5 bg-slate-100 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 gap-1 text-xs">
            <button
              onClick={() => setActiveTab('slice')}
              className={`py-1.5 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition-all ${
                activeTab === 'slice'
                  ? 'bg-white dark:bg-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Scissors className="w-3.5 h-3.5" />
              <span>Cắt Mặt Phẳng (α)</span>
            </button>

            <button
              onClick={() => setActiveTab('dissect')}
              className={`py-1.5 rounded-lg font-bold flex items-center justify-center space-x-1.5 transition-all ${
                activeTab === 'dissect'
                  ? 'bg-white dark:bg-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Mổ Xẻ & Khai Triển</span>
            </button>
          </div>

          {/* 3. Tab Content */}
          <div className="p-4 space-y-4 max-h-[70vh] overflow-y-auto font-sans text-xs">
            {/* ================================================================ */}
            {/* TAB 1: PLANE SLICING & CROSS-SECTION */}
            {/* ================================================================ */}
            {activeTab === 'slice' && (
              <div className="space-y-3.5">
                {/* Master Cutting Toggle */}
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/40">
                  <div className="flex items-center space-x-2">
                    <Sparkles className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse" />
                    <div>
                      <div className="font-bold text-slate-800 dark:text-slate-100">Kích hoạt Mặt Phẳng Cắt (α)</div>
                      <div className="text-[10px] text-slate-500 dark:text-slate-400">
                        {isCuttingActive ? 'Đang chiếu mặt phẳng cắt 3D' : 'Bật để cắt và tìm thiết diện'}
                      </div>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isCuttingActive}
                      onChange={(e) => onToggleCutting(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-amber-500"></div>
                  </label>
                </div>

                {isCuttingActive && (
                  <>
                    {/* Cutting Modes */}
                    <div className="space-y-1.5">
                      <label className="font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                        Vị trí & Chế độ Mặt Phẳng Cắt:
                      </label>
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { id: 'parallel_base', label: 'Song song đáy (//)' },
                          { id: 'three_points', label: 'Qua 3 điểm (MNP)' },
                          { id: 'tilted_angle', label: 'Nghiêng góc (θ)' },
                        ].map((m) => (
                          <button
                            key={m.id}
                            onClick={() => onCuttingModeChange(m.id as any)}
                            className={`px-2 py-1.5 rounded-lg text-center font-medium transition-all ${
                              cuttingMode === m.id
                                ? 'bg-amber-500 text-white font-bold shadow-xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                            }`}
                          >
                            {m.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Mode-Specific Sliders */}
                    {cuttingMode === 'parallel_base' && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                            <span>Cao độ mặt cắt (từ đáy lên đỉnh):</span>
                            {onToggleSweepPlay && (
                              <button
                                type="button"
                                onClick={onToggleSweepPlay}
                                className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center space-x-1 transition-all ${
                                  isSweepPlaying
                                    ? 'bg-rose-500 text-white animate-pulse'
                                    : 'bg-amber-100 hover:bg-amber-200 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                                }`}
                                title={isSweepPlaying ? 'Dừng quét' : 'Tự động quét mặt phẳng qua khối'}
                              >
                                {isSweepPlaying ? <Square className="w-2.5 h-2.5 fill-current" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                                <span>{isSweepPlaying ? 'Dừng Quét' : 'Quét Tự Động'}</span>
                              </button>
                            )}
                          </span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                            y = {Math.round(sliceHeightRatio * 100)}% H
                          </span>
                        </div>
                        <input
                          type="range"
                          min="0.1"
                          max="0.9"
                          step="0.01"
                          value={sliceHeightRatio}
                          onChange={(e) => onSliceHeightChange(parseFloat(e.target.value))}
                          className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                        />
                        <p className="text-[10px] text-slate-500 dark:text-slate-400">
                          Tạo hình chóp cụt phía dưới và khối chóp đồng dạng phía trên với tỉ số k = {(1 - sliceHeightRatio).toFixed(2)}.
                        </p>
                      </div>
                    )}

                    {cuttingMode === 'three_points' && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2.5">
                        <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px]">
                          Tỉ số điểm cắt trên cạnh bên (Định lý Simson):
                        </div>
                        <div className="space-y-2">
                          <div className="flex items-center space-x-2 text-[11px]">
                            <span className="w-16 font-mono text-slate-500">SM/SA:</span>
                            <input
                              type="range"
                              min="0.2"
                              max="0.85"
                              step="0.05"
                              value={simsonRatios[0]}
                              onChange={(e) =>
                                onSimsonRatiosChange([parseFloat(e.target.value), simsonRatios[1], simsonRatios[2]])
                              }
                              className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                            />
                            <span className="w-10 text-right font-mono font-bold text-amber-500">
                              {simsonRatios[0].toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2 text-[11px]">
                            <span className="w-16 font-mono text-slate-500">SN/SB:</span>
                            <input
                              type="range"
                              min="0.2"
                              max="0.85"
                              step="0.05"
                              value={simsonRatios[1]}
                              onChange={(e) =>
                                onSimsonRatiosChange([simsonRatios[0], parseFloat(e.target.value), simsonRatios[2]])
                              }
                              className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                            />
                            <span className="w-10 text-right font-mono font-bold text-amber-500">
                              {simsonRatios[1].toFixed(2)}
                            </span>
                          </div>

                          <div className="flex items-center space-x-2 text-[11px]">
                            <span className="w-16 font-mono text-slate-500">SP/SC:</span>
                            <input
                              type="range"
                              min="0.2"
                              max="0.85"
                              step="0.05"
                              value={simsonRatios[2]}
                              onChange={(e) =>
                                onSimsonRatiosChange([simsonRatios[0], simsonRatios[1], parseFloat(e.target.value)])
                              }
                              className="flex-1 accent-amber-500 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
                            />
                            <span className="w-10 text-right font-mono font-bold text-amber-500">
                              {simsonRatios[2].toFixed(2)}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {cuttingMode === 'tilted_angle' && (
                      <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="font-semibold text-slate-700 dark:text-slate-300">
                            Góc nghiêng mặt phẳng cắt (θ):
                          </span>
                          <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                            θ = {tiltAngle}°
                          </span>
                        </div>
                        <input
                          type="range"
                          min="15"
                          max="75"
                          step="1"
                          value={tiltAngle}
                          onChange={(e) => onTiltAngleChange(parseInt(e.target.value))}
                          className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                        />
                      </div>
                    )}

                    {/* Split & Separate Solids Slider */}
                    <div className="p-3 rounded-xl bg-gradient-to-r from-indigo-50/70 to-purple-50/70 dark:from-indigo-950/40 dark:to-purple-950/40 border border-indigo-200/80 dark:border-indigo-900/50 space-y-2">
                      <div className="flex justify-between items-center text-[11px]">
                        <span className="font-bold text-indigo-900 dark:text-indigo-200 flex items-center space-x-1.5">
                          <Scissors className="w-3.5 h-3.5 text-indigo-600" />
                          <span>Mổ Xẻ Tách Rời 2 Nửa Khối:</span>
                          {onToggleSplitPlay && (
                            <button
                              type="button"
                              onClick={onToggleSplitPlay}
                              className={`px-1.5 py-0.5 rounded text-[10px] font-bold flex items-center space-x-1 transition-all ${
                                isSplitPlaying
                                  ? 'bg-rose-500 text-white animate-pulse'
                                  : 'bg-indigo-100 hover:bg-indigo-200 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                              }`}
                              title={isSplitPlaying ? 'Dừng tách rời' : 'Tự động tách rời và ghép lại'}
                            >
                              {isSplitPlaying ? <Square className="w-2.5 h-2.5 fill-current" /> : <Play className="w-2.5 h-2.5 fill-current" />}
                              <span>{isSplitPlaying ? 'Dừng Tách' : 'Tách Tự Động'}</span>
                            </button>
                          )}
                        </span>
                        <span className="font-mono font-bold text-indigo-600 dark:text-indigo-300">
                          {Math.round(splitSeparation * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="1"
                        step="0.02"
                        value={splitSeparation}
                        onChange={(e) => onSplitSeparationChange(parseFloat(e.target.value))}
                        className="w-full accent-indigo-600 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                      />
                      <p className="text-[10px] text-slate-500 dark:text-slate-400">
                        Kéo thanh trượt để nâng khối trên rời khỏi khối dưới, hiển thị rõ ràng mặt cắt bên trong.
                      </p>
                    </div>

                    {/* Live Computed Cross Section Card */}
                    <div className="p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                      <div className="text-[11px] font-bold text-amber-800 dark:text-amber-300 flex items-center justify-between">
                        <span>KẾT QUẢ THIẾT DIỆN (LIVE):</span>
                        <span className="font-bold text-primary-600">{shapeName}</span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-center">
                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-500">Diện tích thiết diện:</div>
                          <div className="text-sm font-bold font-mono text-amber-600 dark:text-amber-400">
                            {crossSectionArea || 0}
                          </div>
                        </div>

                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
                          <div className="text-[10px] text-slate-500">Tỉ số thể tích V₁/V:</div>
                          <div className="text-sm font-bold font-mono text-indigo-600 dark:text-indigo-400">
                            {Math.round(upperRatio * 1000) / 1000}
                          </div>
                        </div>
                      </div>

                      <div className="text-[11px] text-slate-600 dark:text-slate-300 flex justify-between px-1">
                        <span>V (Khối trên) = <strong className="text-slate-800 dark:text-slate-100">{upperVolume}</strong></span>
                        <span>V (Khối dưới) = <strong className="text-slate-800 dark:text-slate-100">{lowerVolume}</strong></span>
                      </div>
                    </div>

                    {/* Textbook Slicing Problems Library 1-Click Button */}
                    {onOpenTextbookProblems && (
                      <button
                        onClick={onOpenTextbookProblems}
                        className="w-full py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-sm transition-all"
                      >
                        <BookOpen className="w-4 h-4" />
                        <span>📚 Bài Toán Thiết Diện SGK (1-Click)</span>
                      </button>
                    )}

                    {/* Educational Solution Button */}
                    <button
                      onClick={onOpenStepSolution}
                      className="w-full py-2 rounded-xl bg-gradient-to-r from-indigo-600 to-primary-600 hover:from-indigo-700 hover:to-primary-700 text-white font-bold text-xs flex items-center justify-center space-x-1.5 shadow-md transition-all hover:shadow-lg"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>Xem Lời Giải Thiết Diện Chuẩn SGK</span>
                    </button>
                  </>
                )}
              </div>
            )}

            {/* ================================================================ */}
            {/* TAB 2: DISSECTION & UNOLDING (MỔ XẺ & TRẢI HÌNH) */}
            {/* ================================================================ */}
            {activeTab === 'dissect' && (
              <div className="space-y-4">
                {/* 1. Explode Slider */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1">
                      <Layers className="w-3.5 h-3.5 text-amber-500" />
                      <span>Phân rã các mặt (Exploded View):</span>
                    </span>
                    <span className="font-mono font-bold text-amber-500">
                      {Math.round(explodeFactor * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={explodeFactor}
                    onChange={(e) => onExplodeChange(parseFloat(e.target.value))}
                    className="w-full accent-amber-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                  <p className="text-[10px] text-slate-500 dark:text-slate-400">
                    Đẩy các mặt ra xa theo phương pháp tuyến để nhìn thấy cấu trúc các cạnh và mặt bên trong.
                  </p>
                </div>

                {/* 2. Unfold 2D Net Slider */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-[11px]">
                    <span className="font-bold text-slate-700 dark:text-slate-200 flex items-center space-x-1">
                      <Maximize2 className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Khai triển mặt phẳng (Trải phẳng 2D):</span>
                    </span>
                    <span className="font-mono font-bold text-emerald-500">
                      {Math.round(unfoldFactor * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={unfoldFactor}
                    onChange={(e) => onUnfoldChange(parseFloat(e.target.value))}
                    className="w-full accent-emerald-500 cursor-pointer h-2 bg-slate-200 dark:bg-slate-700 rounded-lg"
                  />
                  <div className="flex items-center justify-between pt-1">
                    <button
                      onClick={onToggleUnfoldPlay}
                      className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs flex items-center space-x-1 shadow-sm"
                    >
                      {isUnfoldPlaying ? <Square className="w-3.5 h-3.5 fill-current" /> : <Play className="w-3.5 h-3.5 fill-current" />}
                      <span>{isUnfoldPlaying ? 'Tạm Dừng' : 'Phát Hoạt Hình'}</span>
                    </button>
                    <span className="text-[10px] text-slate-400">
                      Gập/mở liên tục quanh đáy
                    </span>
                  </div>
                </div>

                {/* 3. X-Ray Wireframe Mode */}
                <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center space-x-2">
                    <Eye className="w-4 h-4 text-sky-500" />
                    <div>
                      <div className="font-bold text-slate-700 dark:text-slate-200">Chế độ Nhìn Xuyên Thấu (X-Ray)</div>
                      <div className="text-[10px] text-slate-500">Hiển thị đường cao SO, đường chéo và tâm O</div>
                    </div>
                  </div>
                  <button
                    onClick={onToggleXray}
                    className={`px-2.5 py-1 rounded-lg font-bold text-xs transition-all ${
                      xrayMode
                        ? 'bg-sky-500 text-white shadow-xs'
                        : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {xrayMode ? 'BẬT' : 'TẮT'}
                  </button>
                </div>

                {/* Reset Button */}
                <button
                  onClick={onResetDissection}
                  className="w-full py-2 rounded-xl bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors border border-slate-200 dark:border-slate-700"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  <span>Khôi Phục Trạng Thái Ban Đầu</span>
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
