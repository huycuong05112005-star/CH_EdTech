import React, { useState } from 'react';
import { X, Check, PlusCircle } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { GeometryPoint } from '../../pages/workspace/types';

interface AddAuxPoint3DModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: GeometryPoint[];
  onAddPoint: (point: GeometryPoint) => void;
}

export const AddAuxPoint3DModal: React.FC<AddAuxPoint3DModalProps> = ({
  isOpen,
  onClose,
  points,
  onAddPoint,
}) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const [mode, setMode] = useState<'midpoint' | 'ratio' | 'centroid'>('midpoint');
  const [p1Id, setP1Id] = useState<string>(points[0]?.id || '');
  const [p2Id, setP2Id] = useState<string>(points[1]?.id || '');
  const [p3Id, setP3Id] = useState<string>(points[2]?.id || '');
  const [ratio, setRatio] = useState<number>(0.5);
  const [label, setLabel] = useState<string>('M');

  React.useEffect(() => {
    if (points.length >= 2) {
      if (!p1Id || !points.some((p) => p.id === p1Id)) setP1Id(points[0].id);
      if (!p2Id || !points.some((p) => p.id === p2Id) || p2Id === points[0].id) {
        setP2Id(points[1]?.id || points[0].id);
      }
    }
  }, [points, isOpen]);

  // Update default label based on selection
  React.useEffect(() => {
    const pt1 = points.find((p) => p.id === p1Id);
    const pt2 = points.find((p) => p.id === p2Id);
    if (mode === 'midpoint' && pt1 && pt2) {
      setLabel(`M_${pt1.name}${pt2.name}`);
    } else if (mode === 'centroid') {
      setLabel('G');
    }
  }, [mode, p1Id, p2Id, points]);

  if (!isOpen) return null;

  const handleCreate = () => {
    const pt1 = points.find((p) => p.id === p1Id);
    const pt2 = points.find((p) => p.id === p2Id);
    if (!pt1 || !pt2) return;

    let x = 0, y = 0, z = 0;

    if (mode === 'midpoint') {
      x = (pt1.coords[0] + pt2.coords[0]) / 2;
      y = (pt1.coords[1] + pt2.coords[1]) / 2;
      z = (pt1.coords[2] + pt2.coords[2]) / 2;
    } else if (mode === 'ratio') {
      x = pt1.coords[0] + (pt2.coords[0] - pt1.coords[0]) * ratio;
      y = pt1.coords[1] + (pt2.coords[1] - pt1.coords[1]) * ratio;
      z = pt1.coords[2] + (pt2.coords[2] - pt1.coords[2]) * ratio;
    } else if (mode === 'centroid') {
      const pt3 = points.find((p) => p.id === p3Id);
      if (!pt3) return;
      x = (pt1.coords[0] + pt2.coords[0] + pt3.coords[0]) / 3;
      y = (pt1.coords[1] + pt2.coords[1] + pt3.coords[1]) / 3;
      z = (pt1.coords[2] + pt2.coords[2] + pt3.coords[2]) / 3;
    }

    const newPoint: GeometryPoint = {
      id: `pt_${label || 'M'}_${Date.now()}`,
      name: label || 'M',
      coords: [Math.round(x * 100) / 100, Math.round(y * 100) / 100, Math.round(z * 100) / 100],
      color: '#f59e0b',
      size: 0.16,
    };

    onAddPoint(newPoint);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className={`w-full max-w-md rounded-2xl border shadow-2xl overflow-hidden flex flex-col transition-all ${
          isDark ? 'bg-slate-900 border-slate-700 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
        }`}
      >
        {/* Header */}
        <div className={`p-4 border-b flex items-center justify-between ${
          isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'
        }`}>
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-500 flex items-center justify-center">
              <PlusCircle className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight text-slate-900 dark:text-white">
                Dựng Điểm Phụ 3D (Auxiliary Point)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Tạo trung điểm, trọng tâm hoặc điểm chia theo tỉ số hình học
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 space-y-4 text-xs">
          {/* Mode Tabs */}
          <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setMode('midpoint')}
              className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${
                mode === 'midpoint'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Trung Điểm
            </button>
            <button
              type="button"
              onClick={() => setMode('ratio')}
              className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${
                mode === 'ratio'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Tỉ Số k
            </button>
            <button
              type="button"
              onClick={() => setMode('centroid')}
              className={`py-1.5 rounded-lg font-bold text-[11px] transition-all ${
                mode === 'centroid'
                  ? 'bg-white dark:bg-slate-900 text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Trọng Tâm
            </button>
          </div>

          {/* Point Selectors */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Điểm thứ 1:
              </label>
              <select
                value={p1Id}
                onChange={(e) => setP1Id(e.target.value)}
                className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {points.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    Điểm {pt.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Điểm thứ 2:
              </label>
              <select
                value={p2Id}
                onChange={(e) => setP2Id(e.target.value)}
                className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {points.map((pt) => (
                  <option key={pt.id} value={pt.id} disabled={pt.id === p1Id}>
                    Điểm {pt.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {mode === 'centroid' && (
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
                Điểm thứ 3 (đỉnh thứ 3 của tam giác):
              </label>
              <select
                value={p3Id}
                onChange={(e) => setP3Id(e.target.value)}
                className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                  isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {points.map((pt) => (
                  <option key={pt.id} value={pt.id} disabled={pt.id === p1Id || pt.id === p2Id}>
                    Điểm {pt.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {mode === 'ratio' && (
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-[11px] font-bold text-slate-600 dark:text-slate-400">
                  Tỉ số k (khoảng cách từ điểm 1):
                </label>
                <span className="font-mono font-bold text-amber-500">{Math.round(ratio * 100)}%</span>
              </div>
              <input
                type="range"
                min="0.05"
                max="0.95"
                step="0.05"
                value={ratio}
                onChange={(e) => setRatio(parseFloat(e.target.value))}
                className="w-full accent-amber-500"
              />
              <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
                <span>1/3 (33%)</span>
                <span>1/2 (50%)</span>
                <span>2/3 (67%)</span>
              </div>
            </div>
          )}

          {/* Label Input */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1">
              Tên nhãn điểm:
            </label>
            <input
              type="text"
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              className={`w-full p-2 rounded-xl border text-xs font-bold font-mono focus:outline-none focus:ring-1 focus:ring-amber-500 ${
                isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
              }`}
            />
          </div>
        </div>

        {/* Footer */}
        <div className={`p-3.5 border-t flex items-center justify-end space-x-2 ${
          isDark ? 'border-slate-800 bg-slate-950/50' : 'border-slate-200 bg-slate-50'
        }`}>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 font-medium text-xs transition-colors"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handleCreate}
            className="px-4 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-md transition-all flex items-center space-x-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Tạo Điểm 3D Ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
