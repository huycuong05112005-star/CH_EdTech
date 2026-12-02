// ==============================================================================
// CH EdTech — Parametric 3D Solid Builder Modal ("Vẽ Hình 3D Thỏa Thích")
// Allows teachers and students to instantly generate custom 3D geometric solids
// with standard SGK configurations (SA perp base, SO perp base, prisms, cuboids).
// ==============================================================================

import React, { useState, useMemo } from 'react';
import { Polyhedron } from '@ch-edtech/geometry-core';
import {
  Box,
  Sparkles,
  X,
  Check,
} from 'lucide-react';

export interface Parametric3DBuilderModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSolidCreated: (polyhedron: Polyhedron) => void;
}

type MainCategory = 'pyramid' | 'prism' | 'cuboid' | 'round';

export const Parametric3DBuilderModal: React.FC<Parametric3DBuilderModalProps> = ({
  isOpen,
  onClose,
  onSolidCreated,
}) => {
  const [category, setCategory] = useState<MainCategory>('pyramid');

  // --- Pyramid State ---
  const [pyramidBaseType, setPyramidBaseType] = useState<
    'square' | 'rectangle' | 'regular_triangle' | 'right_triangle' | 'polygon'
  >('square');
  const [pyramidWidth, setPyramidWidth] = useState<number>(4);
  const [pyramidLength, setPyramidLength] = useState<number>(4);
  const [pyramidSides, setPyramidSides] = useState<number>(5);
  const [pyramidHeight, setPyramidHeight] = useState<number>(4.5);
  const [pyramidApexType, setPyramidApexType] = useState<
    'center' | 'perpendicular_A' | 'perpendicular_mid_AB' | 'custom'
  >('center');
  const [customApexX, setCustomApexX] = useState<number>(0);
  const [customApexZ, setCustomApexZ] = useState<number>(0);

  // --- Prism State ---
  const [prismBaseType, setPrismBaseType] = useState<
    'regular_triangle' | 'right_triangle' | 'rectangle'
  >('regular_triangle');
  const [prismWidth, setPrismWidth] = useState<number>(4);
  const [prismLength, setPrismLength] = useState<number>(3);
  const [prismHeight, setPrismHeight] = useState<number>(5);
  const [prismSlantX, setPrismSlantX] = useState<number>(0);

  // --- Cuboid State ---
  const [cuboidA, setCuboidA] = useState<number>(4);
  const [cuboidB, setCuboidB] = useState<number>(3);
  const [cuboidC, setCuboidC] = useState<number>(5);

  // Generate Polyhedron instance on the fly for metrics
  const generatedSolid = useMemo(() => {
    try {
      if (category === 'pyramid') {
        return Polyhedron.createCustomPyramid({
          label:
            pyramidApexType === 'perpendicular_A'
              ? 'Hình chóp có SA vuông góc đáy'
              : pyramidApexType === 'perpendicular_mid_AB'
              ? 'Hình chóp có (SAB) vuông góc đáy'
              : pyramidBaseType === 'square'
              ? 'Hình chóp tứ giác đều S.ABCD'
              : 'Hình chóp tam giác S.ABC',
          baseType: pyramidBaseType,
          baseWidth: pyramidWidth,
          baseLength: pyramidLength,
          baseSides: pyramidSides,
          height: pyramidHeight,
          apexType: pyramidApexType,
          customApex: { x: customApexX, y: pyramidHeight, z: customApexZ },
        });
      } else if (category === 'prism') {
        return Polyhedron.createCustomPrism({
          label:
            prismBaseType === 'regular_triangle'
              ? 'Lăng trụ đứng tam giác ABC.A\'B\'C\''
              : 'Hình hộp lăng trụ',
          baseType: prismBaseType,
          baseWidth: prismWidth,
          baseLength: prismLength,
          height: prismHeight,
          slantOffset: { x: prismSlantX, z: 0 },
        });
      } else {
        return Polyhedron.createCuboid(cuboidA, cuboidB, cuboidC);
      }
    } catch (e) {
      return null;
    }
  }, [
    category,
    pyramidBaseType,
    pyramidWidth,
    pyramidLength,
    pyramidSides,
    pyramidHeight,
    pyramidApexType,
    customApexX,
    customApexZ,
    prismBaseType,
    prismWidth,
    prismLength,
    prismHeight,
    prismSlantX,
    cuboidA,
    cuboidB,
    cuboidC,
  ]);

  if (!isOpen) return null;

  const handleCreate = () => {
    if (generatedSolid) {
      onSolidCreated(generatedSolid);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-150">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-primary-600 to-indigo-500 flex items-center justify-center text-white shadow-md">
              <Box className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-white">
                Bộ Tạo Khối Hình Học 3D Thỏa Thích
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tùy chỉnh thông số hình học không gian chuẩn chương trình SGK THPT
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category Tabs */}
        <div className="px-6 pt-3 bg-slate-100/60 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 flex space-x-2">
          {[
            { id: 'pyramid', label: 'Hình Chóp (Pyramid)' },
            { id: 'prism', label: 'Hình Lăng Trụ (Prism)' },
            { id: 'cuboid', label: 'Hình Hộp & Lập Phương' },
          ].map((cat) => (
            <button
              key={cat.id}
              onClick={() => setCategory(cat.id as MainCategory)}
              className={`px-4 py-2 rounded-t-xl text-xs font-semibold transition-all border-t border-x ${
                category === cat.id
                  ? 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-primary-600 dark:text-primary-400 shadow-xs'
                  : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-300'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-xs flex-1">
          {category === 'pyramid' && (
            <div className="space-y-4">
              {/* Base Type Selector */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200">
                  Dạng Đáy Đa Giác:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  {[
                    { id: 'square', label: 'Hình vuông (a = b)' },
                    { id: 'rectangle', label: 'Hình chữ nhật' },
                    { id: 'regular_triangle', label: 'Tam giác đều' },
                    { id: 'right_triangle', label: 'Tam giác vuông' },
                    { id: 'polygon', label: 'Đa giác đều (N)' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setPyramidBaseType(t.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        pyramidBaseType === t.id
                          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-bold'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Apex Position Selector (Vị trí đỉnh S) */}
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200">
                  Vị Trí Đỉnh S (Đặc Điểm Đường Cao):
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-2">
                  {[
                    {
                      id: 'center',
                      label: 'Chóp đều (SO ⊥ đáy)',
                      desc: 'Đỉnh thẳng đứng qua tâm đáy',
                    },
                    {
                      id: 'perpendicular_A',
                      label: 'Cạnh SA ⊥ đáy',
                      desc: 'SA là đường cao hình chóp',
                    },
                    {
                      id: 'perpendicular_mid_AB',
                      label: 'Mặt (SAB) ⊥ đáy',
                      desc: 'Đường cao hạ từ S xuống trung điểm AB',
                    },
                    {
                      id: 'custom',
                      label: 'Tùy Chỉnh Tọa Độ',
                      desc: 'Di chuyển đỉnh S(x, y, z) tự do',
                    },
                  ].map((ap) => (
                    <button
                      key={ap.id}
                      onClick={() => setPyramidApexType(ap.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        pyramidApexType === ap.id
                          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-bold'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      <div className="font-semibold">{ap.label}</div>
                      <div className="text-[10px] text-slate-400 mt-0.5">{ap.desc}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Dimension Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Cạnh đáy a:</span>
                    <span className="font-mono font-bold text-primary-600">{pyramidWidth}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={pyramidWidth}
                    onChange={(e) => setPyramidWidth(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                {pyramidBaseType === 'rectangle' && (
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Cạnh đáy b:</span>
                      <span className="font-mono font-bold text-primary-600">{pyramidLength}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="0.5"
                      value={pyramidLength}
                      onChange={(e) => setPyramidLength(parseFloat(e.target.value))}
                      className="w-full accent-primary-600"
                    />
                  </div>
                )}

                {pyramidBaseType === 'polygon' && (
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Số cạnh đáy N:</span>
                      <span className="font-mono font-bold text-primary-600">{pyramidSides}</span>
                    </div>
                    <input
                      type="range"
                      min="3"
                      max="10"
                      step="1"
                      value={pyramidSides}
                      onChange={(e) => setPyramidSides(parseInt(e.target.value, 10))}
                      className="w-full accent-primary-600"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Chiều cao h:</span>
                    <span className="font-mono font-bold text-primary-600">{pyramidHeight}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="12"
                    step="0.5"
                    value={pyramidHeight}
                    onChange={(e) => setPyramidHeight(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                {pyramidApexType === 'custom' && (
                  <>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Lệch đỉnh X:</span>
                        <span className="font-mono font-bold text-primary-600">{customApexX}</span>
                      </div>
                      <input
                        type="range"
                        min="-4"
                        max="4"
                        step="0.5"
                        value={customApexX}
                        onChange={(e) => setCustomApexX(parseFloat(e.target.value))}
                        className="w-full accent-primary-600"
                      />
                    </div>
                    <div className="space-y-1">
                      <div className="flex justify-between">
                        <span className="text-slate-600 dark:text-slate-400">Lệch đỉnh Z:</span>
                        <span className="font-mono font-bold text-primary-600">{customApexZ}</span>
                      </div>
                      <input
                        type="range"
                        min="-4"
                        max="4"
                        step="0.5"
                        value={customApexZ}
                        onChange={(e) => setCustomApexZ(parseFloat(e.target.value))}
                        className="w-full accent-primary-600"
                      />
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {category === 'prism' && (
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="font-bold text-slate-800 dark:text-slate-200">
                  Dạng Đáy Lăng Trụ:
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'regular_triangle', label: 'Tam giác đều' },
                    { id: 'right_triangle', label: 'Tam giác vuông' },
                    { id: 'rectangle', label: 'Tứ giác (Hình hộp)' },
                  ].map((t) => (
                    <button
                      key={t.id}
                      onClick={() => setPrismBaseType(t.id as any)}
                      className={`p-2.5 rounded-xl border text-left transition-all ${
                        prismBaseType === t.id
                          ? 'border-primary-500 bg-primary-50/60 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 font-bold'
                          : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 text-slate-600 dark:text-slate-300'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Cạnh đáy a:</span>
                    <span className="font-mono font-bold text-primary-600">{prismWidth}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={prismWidth}
                    onChange={(e) => setPrismWidth(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                {prismBaseType === 'rectangle' && (
                  <div className="space-y-1">
                    <div className="flex justify-between">
                      <span className="text-slate-600 dark:text-slate-400">Cạnh đáy b:</span>
                      <span className="font-mono font-bold text-primary-600">{prismLength}</span>
                    </div>
                    <input
                      type="range"
                      min="1"
                      max="10"
                      step="0.5"
                      value={prismLength}
                      onChange={(e) => setPrismLength(parseFloat(e.target.value))}
                      className="w-full accent-primary-600"
                    />
                  </div>
                )}

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Chiều cao lăng trụ:</span>
                    <span className="font-mono font-bold text-primary-600">{prismHeight}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="12"
                    step="0.5"
                    value={prismHeight}
                    onChange={(e) => setPrismHeight(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Độ nghiêng (Lăng trụ xiên):</span>
                    <span className="font-mono font-bold text-primary-600">{prismSlantX}</span>
                  </div>
                  <input
                    type="range"
                    min="-3"
                    max="3"
                    step="0.5"
                    value={prismSlantX}
                    onChange={(e) => setPrismSlantX(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>
              </div>
            </div>
          )}

          {category === 'cuboid' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Chiều dài a:</span>
                    <span className="font-mono font-bold text-primary-600">{cuboidA}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={cuboidA}
                    onChange={(e) => setCuboidA(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Chiều cao b:</span>
                    <span className="font-mono font-bold text-primary-600">{cuboidB}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={cuboidB}
                    onChange={(e) => setCuboidB(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>

                <div className="space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-600 dark:text-slate-400">Chiều rộng c:</span>
                    <span className="font-mono font-bold text-primary-600">{cuboidC}</span>
                  </div>
                  <input
                    type="range"
                    min="1"
                    max="10"
                    step="0.5"
                    value={cuboidC}
                    onChange={(e) => setCuboidC(parseFloat(e.target.value))}
                    className="w-full accent-primary-600"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Live Calculated Geometric Summary Card */}
          {generatedSolid && (
            <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center space-x-1.5 text-primary-600 dark:text-primary-400 font-bold">
                <Sparkles className="w-4 h-4" />
                <span>Thông Số Toán Học Tính Sẵn (Live Computed):</span>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1 text-center font-mono">
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-400">Thể tích V</div>
                  <div className="text-base font-bold text-primary-600">
                    {Math.round(generatedSolid.calculateVolume() * 100) / 100}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-400">Diện tích đáy</div>
                  <div className="text-base font-bold text-emerald-600">
                    {Math.round(generatedSolid.calculateBaseArea() * 100) / 100}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-400">Chiều cao h</div>
                  <div className="text-base font-bold text-indigo-600">
                    {Math.round(generatedSolid.calculateHeight() * 100) / 100}
                  </div>
                </div>
                <div className="bg-white dark:bg-slate-900 p-2.5 rounded-xl border border-slate-200 dark:border-slate-800">
                  <div className="text-[10px] text-slate-400">Diện tích TP</div>
                  <div className="text-base font-bold text-amber-600">
                    {Math.round(generatedSolid.calculateTotalSurfaceArea() * 100) / 100}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800 font-semibold transition-colors"
          >
            Hủy Bỏ
          </button>
          <button
            onClick={handleCreate}
            className="px-6 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-xl font-bold flex items-center space-x-2 shadow-lg shadow-primary-900/30 transition-all hover:-translate-y-0.5"
          >
            <Check className="w-4 h-4" />
            <span>Tạo Hình Khối 3D Này</span>
          </button>
        </div>
      </div>
    </div>
  );
};
