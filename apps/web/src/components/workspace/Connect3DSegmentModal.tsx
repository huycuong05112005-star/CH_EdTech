import React, { useState } from 'react';
import { X, Check, Share2, Sparkles } from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { GeometryPoint } from '../../pages/workspace/types';

interface Connect3DSegmentModalProps {
  isOpen: boolean;
  onClose: () => void;
  points: GeometryPoint[];
  onConnect: (p1Id: string, p2Id: string, dashed: boolean, color: string) => void;
}

export const Connect3DSegmentModal: React.FC<Connect3DSegmentModalProps> = ({
  isOpen,
  onClose,
  points,
  onConnect,
}) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const [p1Id, setP1Id] = useState<string>(points[0]?.id || '');
  const [p2Id, setP2Id] = useState<string>(points[1]?.id || '');
  const [isDashed, setIsDashed] = useState(false);
  const [selectedColor, setSelectedColor] = useState('#0284c7');

  React.useEffect(() => {
    if (points.length >= 2) {
      if (!p1Id || !points.some((p) => p.id === p1Id)) setP1Id(points[0].id);
      if (!p2Id || !points.some((p) => p.id === p2Id) || p2Id === points[0].id) {
        setP2Id(points[1]?.id || points[0].id);
      }
    }
  }, [points, isOpen]);

  if (!isOpen) return null;

  const colorOptions = [
    { label: 'Xanh dương', value: '#0284c7' },
    { label: 'Xanh ngọc', value: '#10b981' },
    { label: 'Hổ phách', value: '#f59e0b' },
    { label: 'Đỏ / Hồng', value: '#ef4444' },
    { label: 'Tím', value: '#8b5cf6' },
    { label: 'Trắng sáng', value: '#f8fafc' },
  ];

  const handleApply = (overrideP1?: string, overrideP2?: string, overrideDashed?: boolean) => {
    const target1 = overrideP1 || p1Id;
    const target2 = overrideP2 || p2Id;
    if (!target1 || !target2 || target1 === target2) return;
    onConnect(target1, target2, overrideDashed !== undefined ? overrideDashed : isDashed, selectedColor);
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
            <div className="w-8 h-8 rounded-xl bg-blue-500/10 border border-blue-500/20 text-blue-500 flex items-center justify-center">
              <Share2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm leading-tight text-slate-900 dark:text-white">
                Nối Đoạn Thẳng 3D Tùy Ý
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Gắn liền vào khối không gian, xoay 360° đồng bộ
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
          {/* Points Selection Grid */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                Điểm đầu (Point A):
              </label>
              <select
                value={p1Id}
                onChange={(e) => setP1Id(e.target.value)}
                className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {points.map((pt) => (
                  <option key={pt.id} value={pt.id}>
                    Điểm {pt.name} ({pt.coords.join(', ')})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
                Điểm cuối (Point B):
              </label>
              <select
                value={p2Id}
                onChange={(e) => setP2Id(e.target.value)}
                className={`w-full p-2 rounded-xl border text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-blue-500 ${
                  isDark ? 'bg-slate-950 border-slate-700 text-slate-200' : 'bg-slate-50 border-slate-300 text-slate-800'
                }`}
              >
                {points.map((pt) => (
                  <option key={pt.id} value={pt.id} disabled={pt.id === p1Id}>
                    Điểm {pt.name} ({pt.coords.join(', ')})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Line Style (Solid vs Dashed) */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              Kiểu nét vẽ (Chuẩn SGK Hình học):
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsDashed(false)}
                className={`p-2.5 rounded-xl border text-center transition-all flex items-center justify-center space-x-2 ${
                  !isDashed
                    ? 'bg-blue-500/10 border-blue-500 text-blue-600 dark:text-blue-400 font-bold'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <span className="font-mono text-sm tracking-widest font-bold">──────</span>
                <span>Nét liền (Nhìn thấy)</span>
              </button>

              <button
                type="button"
                onClick={() => setIsDashed(true)}
                className={`p-2.5 rounded-xl border text-center transition-all flex items-center justify-center space-x-2 ${
                  isDashed
                    ? 'bg-amber-500/10 border-amber-500 text-amber-600 dark:text-amber-400 font-bold'
                    : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400'
                }`}
              >
                <span className="font-mono text-sm tracking-widest font-bold">- - - -</span>
                <span>Nét đứt (Khuất)</span>
              </button>
            </div>
          </div>

          {/* Color Selection */}
          <div>
            <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-400 mb-1.5">
              Màu sắc đoạn thẳng:
            </label>
            <div className="flex items-center space-x-2">
              {colorOptions.map((c) => (
                <button
                  key={c.value}
                  type="button"
                  onClick={() => setSelectedColor(c.value)}
                  className={`w-7 h-7 rounded-lg border flex items-center justify-center transition-transform ${
                    selectedColor === c.value ? 'scale-115 ring-2 ring-blue-500 ring-offset-2' : 'hover:scale-105'
                  }`}
                  style={{ backgroundColor: c.value }}
                  title={c.label}
                >
                  {selectedColor === c.value && (
                    <Check className={`w-3.5 h-3.5 ${c.value === '#f8fafc' ? 'text-black' : 'text-white'}`} />
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Quick Suggestions */}
          <div className={`p-2.5 rounded-xl border space-y-1.5 ${
            isDark ? 'bg-slate-950/40 border-slate-800' : 'bg-slate-50 border-slate-200'
          }`}>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider flex items-center space-x-1">
              <Sparkles className="w-3 h-3 text-amber-500" />
              <span>Gợi ý đường phụ quen thuộc:</span>
            </span>
            <div className="flex flex-wrap gap-1.5">
              {points.find((p) => p.name === 'A') && points.find((p) => p.name === 'C') && (
                <button
                  type="button"
                  onClick={() => {
                    const pA = points.find((p) => p.name === 'A')!.id;
                    const pC = points.find((p) => p.name === 'C')!.id;
                    handleApply(pA, pC, true);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[11px] font-medium"
                >
                  Đường chéo AC (Nét đứt)
                </button>
              )}
              {points.find((p) => p.name === 'B') && points.find((p) => p.name === 'D') && (
                <button
                  type="button"
                  onClick={() => {
                    const pB = points.find((p) => p.name === 'B')!.id;
                    const pD = points.find((p) => p.name === 'D')!.id;
                    handleApply(pB, pD, true);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[11px] font-medium"
                >
                  Đường chéo BD (Nét đứt)
                </button>
              )}
              {points.find((p) => p.name === 'S') && points.find((p) => p.name === 'O') && (
                <button
                  type="button"
                  onClick={() => {
                    const pS = points.find((p) => p.name === 'S')!.id;
                    const pO = points.find((p) => p.name === 'O')!.id;
                    handleApply(pS, pO, true);
                  }}
                  className="px-2 py-1 rounded-md bg-slate-200 dark:bg-slate-800 hover:bg-slate-300 dark:hover:bg-slate-700 text-[11px] font-medium"
                >
                  Đường cao SO ⊥ đáy
                </button>
              )}
            </div>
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
            onClick={() => handleApply()}
            disabled={!p1Id || !p2Id || p1Id === p2Id}
            className="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-all disabled:opacity-50 flex items-center space-x-1.5"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Nối Đoạn Thẳng Ngay</span>
          </button>
        </div>
      </div>
    </div>
  );
};
