// ==============================================================================
// CH EdTech — Integrated Scientific Calculator & Live Geometry Formula Engine
// Combines a high-precision scientific calculator with real-time geometric
// formula solving, step-by-step educational explanations, and textbook lookup.
// ==============================================================================

import React, { useState, useMemo } from 'react';
import { Polyhedron, MathExpression, Point3D, Plane3D, CrossSectionSolver } from '@ch-edtech/geometry-core';
import {
  Calculator,
  BookOpen,
  Sparkles,
  X,
  Minimize2,
  Maximize2,
  Equal,
  Copy,
  Check,
  ChevronRight,
  Layers,
  ArrowRight,
  Scissors,
} from 'lucide-react';

export interface MathCalculatorPanelProps {
  isOpen: boolean;
  onClose: () => void;
  activePolyhedron?: Polyhedron | null;
  onApplyParameter?: (name: string, value: number) => void;
  activeCuttingPlane?: Plane3D | null;
  crossSectionVertices?: Point3D[];
  crossSectionArea?: number;
  cuttingMode?: string;
  simsonRatios?: [number, number, number];
  sliceHeightRatio?: number;
}

export const MathCalculatorPanel: React.FC<MathCalculatorPanelProps> = ({
  isOpen,
  onClose,
  activePolyhedron,
  onApplyParameter,
  activeCuttingPlane,
  crossSectionVertices = [],
  crossSectionArea = 0,
  cuttingMode = 'parallel_base',
  simsonRatios = [0.5, 0.5, 0.5],
  sliceHeightRatio = 0.5,
}) => {
  const [activeTab, setActiveTab] = useState<'calculator' | 'formulas' | 'cheatsheet' | 'slicing'>('formulas');
  const [isMinimized, setIsMinimized] = useState(false);
  const [calcInput, setCalcInput] = useState<string>('');
  const [calcResult, setCalcResult] = useState<string>('');
  const [isDegree, setIsDegree] = useState<boolean>(true);
  const [history, setHistory] = useState<{ expr: string; result: string }[]>([]);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  // Live calculations from the active 3D polyhedron
  const calculations = useMemo(() => {
    if (!activePolyhedron) return null;
    try {
      return activePolyhedron.getDetailedCalculations();
    } catch (e) {
      return null;
    }
  }, [activePolyhedron]);

  // Live educational solution for Cross-Section Slicing
  const sliceSteps = useMemo(() => {
    if (!activePolyhedron || !crossSectionVertices || crossSectionVertices.length < 3) return null;
    try {
      const vTotal = activePolyhedron.calculateVolume();
      let upperRatio = 0.5;
      if (cuttingMode === 'parallel_base') {
        upperRatio = Math.pow(1 - sliceHeightRatio, 3);
      } else if (cuttingMode === 'three_points') {
        upperRatio = simsonRatios[0] * simsonRatios[1] * simsonRatios[2];
      }
      return CrossSectionSolver.getSliceEducationalSteps(
        activePolyhedron.label,
        activeCuttingPlane?.label || '(α)',
        crossSectionVertices,
        crossSectionArea,
        upperRatio,
        vTotal
      );
    } catch (e) {
      return null;
    }
  }, [activePolyhedron, activeCuttingPlane, crossSectionVertices, crossSectionArea, cuttingMode, simsonRatios, sliceHeightRatio]);

  if (!isOpen) return null;

  // Handle calculator evaluation
  const handleEvaluate = () => {
    if (!calcInput.trim()) return;
    try {
      let expressionStr = calcInput;

      // Handle trigonometric degrees if enabled
      if (isDegree) {
        expressionStr = expressionStr.replace(
          /\b(sin|cos|tan)\s*\(([^)]+)\)/gi,
          (_, func, angle) => `${func}((${angle}) * pi / 180)`
        );
      }

      const expr = new MathExpression(expressionStr);
      const val = expr.evaluate({});
      if (isNaN(val) || !isFinite(val)) {
        setCalcResult('Lỗi cú pháp');
      } else {
        const rounded = Math.round(val * 1000000) / 1000000;
        setCalcResult(String(rounded));
        setHistory((prev) => [{ expr: calcInput, result: String(rounded) }, ...prev.slice(0, 9)]);
      }
    } catch (e) {
      setCalcResult('Lỗi tính toán');
    }
  };

  const insertToken = (token: string) => {
    setCalcInput((prev) => prev + token);
  };

  const copyToClipboard = (text: string, idx: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(idx);
    setTimeout(() => setCopiedIndex(null), 1500);
  };

  return (
    <div
      className={`fixed z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl transition-all duration-200 overflow-hidden ${
        isMinimized
          ? 'bottom-4 right-4 w-72 h-12'
          : 'bottom-4 right-4 sm:right-6 w-[94vw] sm:w-[460px] max-h-[85vh] flex flex-col'
      }`}
    >
      {/* Header Bar */}
      <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-950/80 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between shrink-0 select-none">
        <div className="flex items-center space-x-2">
          <div className="w-6 h-6 rounded-lg bg-primary-600 flex items-center justify-center text-white shadow-sm">
            <Calculator className="w-3.5 h-3.5" />
          </div>
          <span className="font-bold text-xs text-slate-800 dark:text-slate-100">
            Máy Tính & Công Thức Thông Minh
          </span>
          {activePolyhedron && (
            <span className="text-[10px] font-mono px-1.5 py-0.2 rounded bg-primary-50 dark:bg-primary-950/40 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800">
              3D Live
            </span>
          )}
        </div>

        <div className="flex items-center space-x-1 text-slate-400">
          <button
            onClick={() => setIsMinimized((prev) => !prev)}
            className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-500 transition-colors"
            title={isMinimized ? 'Mở rộng' : 'Thu nhỏ'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded hover:bg-rose-100 dark:hover:bg-rose-950/60 hover:text-rose-600 text-slate-500 transition-colors"
            title="Đóng bảng tính"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {!isMinimized && (
        <>
          {/* Subheader Navigation Tabs */}
          <div className="px-3 pt-2 bg-slate-100/60 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 flex space-x-1 shrink-0">
            <button
              onClick={() => setActiveTab('formulas')}
              className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors border-t border-x ${
                activeTab === 'formulas'
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Công Thức Hình Học</span>
            </button>

            <button
              onClick={() => setActiveTab('calculator')}
              className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors border-t border-x ${
                activeTab === 'calculator'
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Calculator className="w-3.5 h-3.5" />
              <span>Máy Tính Khoa Học</span>
            </button>

            <button
              onClick={() => setActiveTab('cheatsheet')}
              className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors border-t border-x ${
                activeTab === 'cheatsheet'
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5" />
              <span>Sổ Tay SGK</span>
            </button>

            <button
              onClick={() => setActiveTab('slicing')}
              className={`px-3 py-1.5 rounded-t-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors border-t border-x ${
                activeTab === 'slicing'
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              <Scissors className="w-3.5 h-3.5 text-amber-500" />
              <span>Thiết Diện & Tỉ Số</span>
              {crossSectionVertices && crossSectionVertices.length >= 3 && (
                <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              )}
            </button>
          </div>

          {/* Tab 1: Live Geometric Formulas & Calculations */}
          {activeTab === 'formulas' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-4 text-xs">
              {calculations ? (
                <>
                  {/* Summary Metric Cards */}
                  <div className="grid grid-cols-2 gap-2.5">
                    <div className="bg-primary-50/70 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 p-3 rounded-xl space-y-1">
                      <span className="text-[10px] uppercase font-bold text-primary-700 dark:text-primary-300 tracking-wider">
                        Thể Tích (V)
                      </span>
                      <div className="text-lg font-black text-primary-800 dark:text-primary-200 font-mono">
                        {calculations.volumeValue}
                      </div>
                      <div className="text-[10px] text-primary-600/80 dark:text-primary-400 font-mono">
                        {calculations.volumeFormula}
                      </div>
                    </div>

                    <div className="bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-3 rounded-xl space-y-1">
                      <span className="text-[10px] uppercase font-bold text-emerald-700 dark:text-emerald-300 tracking-wider">
                        Diện Tích Đáy (S_đáy)
                      </span>
                      <div className="text-lg font-black text-emerald-800 dark:text-emerald-200 font-mono">
                        {calculations.baseAreaValue}
                      </div>
                      <div className="text-[10px] text-emerald-600/80 dark:text-emerald-400 font-mono">
                        Chiều cao h = {calculations.heightValue}
                      </div>
                    </div>
                  </div>

                  {/* Step-by-Step Educational Solution Cards */}
                  <div className="space-y-2">
                    <span className="text-[11px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wide flex items-center space-x-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>Các Bước Trình Bày & Thay Số Chuẩn SGK:</span>
                    </span>

                    {calculations.steps.map((st, idx) => (
                      <div
                        key={idx}
                        className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3 rounded-xl space-y-1.5 hover:border-primary-400/50 transition-colors"
                      >
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{st.title}</span>
                          <button
                            onClick={() => copyToClipboard(st.latex, idx)}
                            className="text-slate-400 hover:text-primary-500 p-1 rounded"
                            title="Sao chép công thức"
                          >
                            {copiedIndex === idx ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                        <div className="bg-white dark:bg-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 font-mono text-primary-600 dark:text-primary-300 font-semibold text-xs">
                          {st.latex}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-normal">
                          {st.explanation}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Quick Action: Send volume to parameter */}
                  {onApplyParameter && (
                    <button
                      onClick={() => onApplyParameter('V', calculations.volumeValue)}
                      className="w-full py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-semibold flex items-center justify-center space-x-1.5 text-xs shadow-md transition-colors"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>Gán giá trị V = {calculations.volumeValue} vào Bài Làm</span>
                    </button>
                  )}
                </>
              ) : (
                <div className="text-center py-10 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 mx-auto flex items-center justify-center">
                    <Layers className="w-6 h-6" />
                  </div>
                  <div className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Chưa có mô hình 3D trên khung vẽ
                  </div>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto">
                    Vui lòng chọn hoặc dựng một khối hình học (Hình chóp, Lăng trụ, Đa diện) để xem các bước tính toán thể tích và diện tích tự động.
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Tab 2: Scientific Calculator */}
          {activeTab === 'calculator' && (
            <div className="flex-1 overflow-y-auto p-3 space-y-3">
              {/* Screen Display */}
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-right font-mono space-y-1">
                <div className="flex justify-between items-center text-[10px] text-slate-400 pb-1 border-b border-slate-800">
                  <button
                    onClick={() => setIsDegree((prev) => !prev)}
                    className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-primary-400 font-semibold transition-colors"
                  >
                    {isDegree ? 'DEG (Độ)' : 'RAD (Radian)'}
                  </button>
                  <span className="text-slate-500">Chuẩn CAS Engine</span>
                </div>
                <input
                  type="text"
                  value={calcInput}
                  onChange={(e) => setCalcInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleEvaluate()}
                  placeholder="Nhập biểu thức... (vd: sqrt(4^2 + 3^2))"
                  className="w-full bg-transparent text-right text-slate-200 outline-none text-sm placeholder:text-slate-600"
                />
                <div className="text-lg font-bold text-emerald-400 min-h-[24px]">
                  {calcResult ? `= ${calcResult}` : ''}
                </div>
              </div>

              {/* Scientific Keypad */}
              <div className="grid grid-cols-5 gap-1.5 text-xs font-mono">
                {/* Row 1 */}
                <button
                  onClick={() => insertToken('sin(')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  sin
                </button>
                <button
                  onClick={() => insertToken('cos(')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  cos
                </button>
                <button
                  onClick={() => insertToken('tan(')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  tan
                </button>
                <button
                  onClick={() => insertToken('pi')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  π
                </button>
                <button
                  onClick={() => {
                    setCalcInput('');
                    setCalcResult('');
                  }}
                  className="p-2 bg-rose-100 dark:bg-rose-950/60 hover:bg-rose-200 dark:hover:bg-rose-900 text-rose-600 dark:text-rose-400 rounded-lg font-bold transition-colors"
                >
                  AC
                </button>

                {/* Row 2 */}
                <button
                  onClick={() => insertToken('sqrt(')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  √x
                </button>
                <button
                  onClick={() => insertToken('^2')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  x²
                </button>
                <button
                  onClick={() => insertToken('^')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  xʸ
                </button>
                <button
                  onClick={() => insertToken('(')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  (
                </button>
                <button
                  onClick={() => insertToken(')')}
                  className="p-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-slate-700 dark:text-slate-200 font-medium transition-colors"
                >
                  )
                </button>

                {/* Row 3 */}
                <button
                  onClick={() => insertToken('7')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  7
                </button>
                <button
                  onClick={() => insertToken('8')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  8
                </button>
                <button
                  onClick={() => insertToken('9')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  9
                </button>
                <button
                  onClick={() => insertToken(' / ')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 rounded-lg font-bold"
                >
                  ÷
                </button>
                <button
                  onClick={() => setCalcInput((prev) => prev.slice(0, -1))}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-slate-500 rounded-lg font-bold"
                >
                  ⌫
                </button>

                {/* Row 4 */}
                <button
                  onClick={() => insertToken('4')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  4
                </button>
                <button
                  onClick={() => insertToken('5')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  5
                </button>
                <button
                  onClick={() => insertToken('6')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  6
                </button>
                <button
                  onClick={() => insertToken(' * ')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 rounded-lg font-bold"
                >
                  ×
                </button>
                <button
                  onClick={() => insertToken('e')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-medium"
                >
                  e
                </button>

                {/* Row 5 */}
                <button
                  onClick={() => insertToken('1')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  1
                </button>
                <button
                  onClick={() => insertToken('2')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  2
                </button>
                <button
                  onClick={() => insertToken('3')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  3
                </button>
                <button
                  onClick={() => insertToken(' - ')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 rounded-lg font-bold"
                >
                  −
                </button>
                <button
                  onClick={() => insertToken('abs(')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 rounded-lg font-medium"
                >
                  |x|
                </button>

                {/* Row 6 */}
                <button
                  onClick={() => insertToken('0')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  0
                </button>
                <button
                  onClick={() => insertToken('.')}
                  className="p-2.5 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg font-bold border border-slate-200 dark:border-slate-800"
                >
                  .
                </button>
                <button
                  onClick={() => insertToken(' + ')}
                  className="p-2.5 bg-slate-100 dark:bg-slate-800 text-primary-600 dark:text-primary-400 rounded-lg font-bold"
                >
                  +
                </button>
                <button
                  onClick={handleEvaluate}
                  className="col-span-2 p-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg font-bold flex items-center justify-center space-x-1 shadow-md shadow-emerald-900/30 transition-colors"
                >
                  <Equal className="w-4 h-4" />
                  <span>TÍNH KẾT QUẢ</span>
                </button>
              </div>

              {/* History Stack */}
              {history.length > 0 && (
                <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-1">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                    Lịch sử tính gần đây:
                  </span>
                  <div className="max-h-24 overflow-y-auto space-y-1">
                    {history.map((h, i) => (
                      <div
                        key={i}
                        onClick={() => setCalcInput(h.result)}
                        className="flex justify-between items-center px-2 py-1 bg-slate-50 dark:bg-slate-950/50 rounded border border-slate-200 dark:border-slate-800 text-[11px] font-mono cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800"
                        title="Bấm để dùng kết quả này"
                      >
                        <span className="text-slate-500 truncate max-w-[200px]">{h.expr}</span>
                        <span className="font-bold text-primary-600 dark:text-primary-400">= {h.result}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tab 3: Textbook SGK Formula Cheat Sheet */}
          {activeTab === 'cheatsheet' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-primary-500" />
                  <span>1. Khối Chóp & Khối Tứ Diện</span>
                </span>
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1 text-slate-700 dark:text-slate-300">
                  <div>V = (1/3) * S_đáy * h</div>
                  <div>Tứ diện đều cạnh a: V = (a³ * √2) / 12</div>
                  <div>Chóp tam giác đều cạnh đáy a, cạnh bên b: h = √(b² - a²/3)</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-sky-500" />
                  <span>2. Khối Lăng Trụ & Khối Hộp</span>
                </span>
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1 text-slate-700 dark:text-slate-300">
                  <div>V = S_đáy * h</div>
                  <div>Hình hộp chữ nhật a × b × c: V = a * b * c; d = √(a² + b² + c²)</div>
                  <div>Khối lập phương cạnh a: V = a³; d = a√3</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-emerald-500" />
                  <span>3. Khối Tròn Xoay (Nón, Trụ, Cầu)</span>
                </span>
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1 text-slate-700 dark:text-slate-300">
                  <div>Khối nón: V = (1/3)πR²h; S_xq = πRl (l = √(R² + h²))</div>
                  <div>Khối trụ: V = πR²h; S_xq = 2πRh; S_tp = 2πRh + 2πR²</div>
                  <div>Mặt cầu: S = 4πR²; Khối cầu: V = (4/3)πR³</div>
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="font-bold text-slate-900 dark:text-white flex items-center space-x-1.5">
                  <ChevronRight className="w-3.5 h-3.5 text-amber-500" />
                  <span>4. Khoảng Cách & Góc Không Gian</span>
                </span>
                <div className="bg-slate-50 dark:bg-slate-950 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 font-mono text-[11px] space-y-1 text-slate-700 dark:text-slate-300">
                  <div>d(M, (P)) = |Ax_0 + By_0 + Cz_0 + D| / √(A² + B² + C²)</div>
                  <div>sin φ (đường thẳng d và mp (P)) = |u · n| / (|u| * |n|)</div>
                  <div>cos α (giữa hai mp (P) và (Q)) = |n_P · n_Q| / (|n_P| * |n_Q|)</div>
                </div>
              </div>
            </div>
          )}

          {/* Tab 4: Step-by-Step Cross Section & Volume Ratio Solution */}
          {activeTab === 'slicing' && (
            <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
              {sliceSteps && sliceSteps.length > 0 ? (
                <>
                  <div className="p-3 bg-gradient-to-r from-amber-50 to-orange-50 dark:from-amber-950/40 dark:to-orange-950/40 rounded-xl border border-amber-200 dark:border-amber-800 space-y-1">
                    <div className="font-bold text-amber-900 dark:text-amber-200 flex items-center justify-between">
                      <span className="flex items-center space-x-1.5">
                        <Scissors className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                        <span>Bài Toán Cắt Khối & Tìm Thiết Diện</span>
                      </span>
                      <span className="font-mono text-xs bg-amber-200/60 dark:bg-amber-900/60 px-2 py-0.5 rounded text-amber-800 dark:text-amber-300 font-bold">
                        S = {crossSectionArea} đvdt
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-600 dark:text-slate-400">
                      Mặt phẳng {activeCuttingPlane?.label || '(α)'} cắt khối {activePolyhedron?.label || 'đa diện'} tạo thành thiết diện phẳng {CrossSectionSolver.getCrossSectionName(crossSectionVertices.length)}.
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    <div className="font-bold text-slate-700 dark:text-slate-300 text-[11px] flex items-center space-x-1">
                      <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                      <span>CÁC BƯỚC GIẢI TOÁN & CHỨNG MINH CHUẨN SGK:</span>
                    </div>

                    {sliceSteps.map((s, idx) => (
                      <div
                        key={idx}
                        className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1.5 hover:border-amber-300 dark:hover:border-amber-700 transition-colors"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                            <span className="px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-950 text-primary-700 dark:text-primary-300 text-[10px] font-mono font-bold">
                              {s.step}
                            </span>
                            <span>{s.title}</span>
                          </span>
                          <button
                            onClick={() => copyToClipboard(s.latex, 100 + idx)}
                            className="p-1 hover:bg-slate-200 dark:hover:bg-slate-800 rounded text-slate-400 hover:text-slate-600 transition-colors"
                            title="Sao chép công thức"
                          >
                            {copiedIndex === 100 + idx ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                          </button>
                        </div>

                        <div className="p-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 font-mono text-amber-600 dark:text-amber-400 text-xs overflow-x-auto">
                          {s.latex}
                        </div>

                        <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                          {s.explanation}
                        </p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="text-center py-8 space-y-3">
                  <div className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950/60 flex items-center justify-center text-amber-600 mx-auto">
                    <Scissors className="w-6 h-6" />
                  </div>
                  <div className="font-bold text-slate-700 dark:text-slate-200 text-sm">
                    Chưa kích hoạt Mặt Phẳng Cắt
                  </div>
                  <p className="text-xs text-slate-500 max-w-xs mx-auto">
                    Hãy bấm nút "Mổ Xẻ & Cắt Khối" trên thanh công cụ và bật "Kích hoạt Mặt Phẳng Cắt (α)" để xem lời giải và tính toán thiết diện tự động.
                  </p>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
