// ==============================================================================
// CH EdTech — True Sketch 3D Simulation & Modeling Modal
// Accurately models and extrudes user's EXACT drawn 2D vertices into 3D Polyhedrons
// ==============================================================================

import React, { useState, useMemo } from 'react';
import {
  Box,
  Layers,
  Sparkles,
  ArrowRight,
  X,
  Sliders,
  Check,
} from 'lucide-react';
import { useDrawingStore } from '../../store/drawingStore';
import {
  extractSketchGeometry,
  buildCustomSolidFromVertices,
} from '../../core/modeling3d/TrueSketchTo3D';

interface Smart3DReconstructionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export const Smart3DReconstructionModal: React.FC<Smart3DReconstructionModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
}) => {
  const document = useDrawingStore((state) => state.document);
  const objects = Object.values(document.objects);

  // Extract exact vertices and shape from user drawing
  const sketchGeom = useMemo(() => {
    return extractSketchGeometry(objects);
  }, [objects]);

  const [solidType, setSolidType] = useState<'pyramid' | 'prism' | 'plane'>(
    sketchGeom.isPlane ? 'plane' : sketchGeom.isPrism ? 'prism' : 'pyramid'
  );
  const [height, setHeight] = useState(4.5);

  React.useEffect(() => {
    if (sketchGeom.isPlane) {
      setSolidType('plane');
    } else if (sketchGeom.isPrism) {
      setSolidType('prism');
    } else {
      setSolidType('pyramid');
    }
  }, [sketchGeom.isPlane, sketchGeom.isPrism]);

  if (!isOpen) return null;

  const handleGenerateAndOpen = () => {
    const solid = buildCustomSolidFromVertices(sketchGeom, solidType, height);
    useDrawingStore.getState().setActiveExtrudedPolyhedron(solid);
    onConfirm();
    onClose();
  };

  const vertexLabels = sketchGeom.vertices.map((v) => v.label).join('');
  const vertexCount = sketchGeom.vertices.length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/75 backdrop-blur-md animate-in fade-in duration-200">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-primary-600 via-indigo-600 to-primary-700 text-white flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="p-2 bg-white/20 rounded-xl backdrop-blur-sm">
              <Box className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h2 className="text-base font-bold flex items-center space-x-1.5">
                <span>Mô Phỏng 3D Từ Nét Vẽ Của Bạn</span>
                <span className="text-[10px] bg-amber-400 text-slate-900 font-extrabold px-1.5 py-0.5 rounded-full">
                  AI Modeling
                </span>
              </h2>
              <p className="text-xs text-white/80">
                Tạo khối 3D chính xác theo từng đỉnh và cạnh bạn vừa vẽ
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 hover:bg-white/20 rounded-lg text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[75vh]">
          {/* Exact Extracted Sketch Shape Readout */}
          <div className="p-4 bg-gradient-to-r from-primary-50 to-indigo-50 dark:from-primary-950/40 dark:to-indigo-950/40 border border-primary-200 dark:border-primary-800 rounded-xl flex items-start space-x-3">
            <Sparkles className="w-5 h-5 text-primary-600 dark:text-primary-400 shrink-0 mt-0.5" />
            <div className="text-xs space-y-1.5 w-full">
              <div className="font-bold text-primary-900 dark:text-primary-200 flex items-center justify-between">
                <span className="text-sm font-extrabold">Đã nhận diện: {sketchGeom.shapeName}</span>
                <span className="text-[10px] px-2 py-0.5 bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 rounded-full font-bold">
                  {vertexCount} đỉnh tùy biến
                </span>
              </div>
              <div className="flex items-center space-x-1.5 text-slate-600 dark:text-slate-300 flex-wrap gap-1">
                <span className="font-semibold text-slate-500">Đỉnh chóp & Đáy:</span>
                {sketchGeom.apexVertex && (
                  <span className="px-1.5 py-0.2 bg-amber-100 dark:bg-amber-950/60 border border-amber-300 dark:border-amber-700 rounded font-mono font-bold text-amber-700 dark:text-amber-400 text-[11px]">
                    {sketchGeom.apexVertex.label} (Đỉnh)
                  </span>
                )}
                {sketchGeom.baseVertices.map((v) => (
                  <span
                    key={v.id}
                    className="px-1.5 py-0.2 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded font-mono font-bold text-primary-600 dark:text-primary-400 text-[11px]"
                  >
                    {v.label}
                  </span>
                ))}
                {sketchGeom.auxiliaryVertices.length > 0 && (
                  <>
                    <span className="font-semibold text-slate-500 ml-2">Đường phụ & Tâm:</span>
                    {sketchGeom.auxiliaryVertices.map((v) => (
                      <span
                        key={v.id}
                        className="px-1.5 py-0.2 bg-emerald-100 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700 rounded font-mono font-bold text-emerald-700 dark:text-emerald-400 text-[11px]"
                      >
                        {v.label}
                      </span>
                    ))}
                  </>
                )}
              </div>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bảo toàn 100% {sketchGeom.segments.length} đoạn thẳng (bao gồm nét khuất, đường cao, đường chéo và các điểm phụ trên cạnh) khi chuyển thể sang không gian 3D.
              </p>
            </div>
          </div>

          {/* 3D Model Construction Choice */}
          <div>
            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-2">
              Chọn cách thức mô phỏng thành khối 3D:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {/* Option 1: Prism */}
              <button
                type="button"
                onClick={() => setSolidType('prism')}
                className={`p-3 text-left rounded-xl border transition-all relative ${
                  solidType === 'prism'
                    ? 'border-indigo-500 bg-indigo-50/70 dark:bg-indigo-950/50 ring-2 ring-indigo-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                {solidType === 'prism' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 bg-indigo-600 text-white rounded-full flex items-center justify-center text-xs shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wide">
                  Mô phỏng lăng trụ
                </span>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                  Lăng Trụ {vertexLabels ? `${vertexLabels}.${vertexLabels}'` : "ABC.A'B'C'"}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Đáy trên song song đáy dưới, kết nối bằng các cạnh bên thẳng đứng.
                </p>
                <div className="flex items-center space-x-1.5 mt-2 text-[10px] text-slate-400 font-mono">
                  <span>6 đỉnh</span>
                  <span>•</span>
                  <span>9 cạnh</span>
                  <span>•</span>
                  <span>5 mặt</span>
                </div>
              </button>

              {/* Option 2: Pyramid */}
              <button
                type="button"
                onClick={() => setSolidType('pyramid')}
                className={`p-3 text-left rounded-xl border transition-all relative ${
                  solidType === 'pyramid'
                    ? 'border-primary-500 bg-primary-50/70 dark:bg-primary-950/50 ring-2 ring-primary-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                {solidType === 'pyramid' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 bg-primary-600 text-white rounded-full flex items-center justify-center text-xs shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase tracking-wide">
                  Mô phỏng hình chóp
                </span>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                  Hình Chóp S.{vertexLabels || 'ABCD'}
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Dựng đỉnh S cao trên đáy, các cạnh bên quy tụ về đỉnh S.
                </p>
                <div className="flex items-center space-x-1.5 mt-2 text-[10px] text-slate-400 font-mono">
                  <span>5 đỉnh</span>
                  <span>•</span>
                  <span>8 cạnh</span>
                  <span>•</span>
                  <span>5 mặt</span>
                </div>
              </button>

              {/* Option 3: Plane (P) */}
              <button
                type="button"
                onClick={() => setSolidType('plane')}
                className={`p-3 text-left rounded-xl border transition-all relative ${
                  solidType === 'plane'
                    ? 'border-sky-500 bg-sky-50/70 dark:bg-sky-950/50 ring-2 ring-sky-500/30'
                    : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                {solidType === 'plane' && (
                  <span className="absolute top-2.5 right-2.5 w-5 h-5 bg-sky-600 text-white rounded-full flex items-center justify-center text-xs shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
                <span className="text-[10px] font-bold text-sky-600 dark:text-sky-400 uppercase tracking-wide">
                  Mặt phẳng (P)
                </span>
                <h3 className="text-xs font-bold text-slate-900 dark:text-white mt-1">
                  Mặt Phẳng (P) & Đường Xiên a
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                  Mặt phẳng không gian với đường thẳng xiên và hình chiếu vuông góc.
                </p>
                <div className="flex items-center space-x-1.5 mt-2 text-[10px] text-slate-400 font-mono">
                  <span>Chuẩn SGK 11</span>
                </div>
              </button>
            </div>
          </div>

          {/* Solid Height parameter slider */}
          <div className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300 flex items-center space-x-1.5">
                <Sliders className="w-3.5 h-3.5 text-primary-500" />
                <span>Chiều cao khối (h):</span>
              </span>
              <span className="font-mono font-bold text-primary-600 dark:text-primary-400">
                {height.toFixed(1)} đv
              </span>
            </div>
            <input
              type="range"
              min="2.0"
              max="7.0"
              step="0.5"
              value={height}
              onChange={(e) => setHeight(parseFloat(e.target.value))}
              className="w-full accent-primary-600 cursor-pointer h-1.5 bg-slate-200 dark:bg-slate-700 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-1">
              <span>Thấp (2.0)</span>
              <span>Chuẩn SGK (4.5)</span>
              <span>Cao (7.0)</span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 dark:bg-slate-800/80 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 dark:text-slate-400 hover:bg-slate-200/60 dark:hover:bg-slate-700 transition-colors"
          >
            Hủy bỏ
          </button>
          <button
            type="button"
            onClick={handleGenerateAndOpen}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white text-xs font-bold shadow-lg shadow-primary-500/25 flex items-center space-x-2 transition-all hover:scale-102 active:scale-98"
          >
            <Layers className="w-4 h-4 text-amber-300" />
            <span>Mô Phỏng 3D Khối Này Ngay</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
