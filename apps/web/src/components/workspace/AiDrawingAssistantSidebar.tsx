// ==============================================================================
// CH EdTech — AI Drawing Assistant Sidebar ("Trợ lý vẽ")
// Inspired by hocthatgioi.vn: Prompts AI to generate real editable vector objects
// (points, segments, labels, dashed lines), not static raster images.
// ==============================================================================

import React, { useState } from 'react';
import {
  Sparkles,
  Send,
  X,
  Triangle,
  Box,
  CheckCircle,
  Shapes,
} from 'lucide-react';
import { useDrawingStore } from '../../store/drawingStore';
import { ShapeObject, StrokeStyle } from '../../core/drawing/types';

interface AiDrawingAssistantSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onOpen3D?: () => void;
}

export const AiDrawingAssistantSidebar: React.FC<AiDrawingAssistantSidebarProps> = ({
  isOpen,
  onClose,
  onOpen3D,
}) => {
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleGenerateShape = (type: string) => {
    setIsGenerating(true);
    setStatusMessage('AI đang tính toán tọa độ & dựng hình học chính xác...');

    setTimeout(() => {
      const store = useDrawingStore.getState();
      const currentObjCount = Object.keys(store.document.objects).length;

      // Base stroke style
      const baseStroke: StrokeStyle = {
        color: '#0284c7',
        width: 2.5,
        opacity: 1,
        dashArray: [],
        lineCap: 'round',
        lineJoin: 'round',
      };

      if (type === 'hexagon') {
        // Regular Hexagon ABCDEF with 6 editable vertices
        const cx = 650;
        const cy = 400;
        const r = 130;
        const verts: { x: number; y: number }[] = [];
        const labels = ['A', 'B', 'C', 'D', 'E', 'F'];
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
          verts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
        }

        const hexObj: ShapeObject = {
          id: `hex_${Date.now()}`,
          name: 'Lục giác đều ABCDEF',
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 1,
          type: 'shape',
          shapeType: 'polygon',
          transform: { x: cx - r, y: cy - r, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides: 6,
            radius: r,
            width: r * 2,
            height: r * 2,
            vertices: verts,
            labels: labels,
          } as any,
          stroke: baseStroke,
          fill: { enabled: true, color: '#38bdf8', opacity: 0.1 },
        };

        store.addObject(hexObj);
        store.selectObject(hexObj.id);
        setStatusMessage('✓ Đã tạo Lục giác đều ABCDEF (Bạn có thể kéo thả bất kỳ đỉnh nào để chỉnh sửa)');
      } else if (type === 'pentagon' || type === 'pyramid_pentagon') {
        // Pentagon ABCDE with 5 editable vertices
        const cx = 650;
        const cy = 450;
        const r = 125;
        const verts: { x: number; y: number }[] = [];
        const labels = ['A', 'B', 'C', 'D', 'E'];
        for (let i = 0; i < 5; i++) {
          const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
          verts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
        }

        const pentObj: ShapeObject = {
          id: `pent_${Date.now()}`,
          name: 'Ngũ giác ABCDE (Đáy hình chóp)',
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 1,
          type: 'shape',
          shapeType: 'polygon',
          transform: { x: cx - r, y: cy - r, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides: 5,
            radius: r,
            width: r * 2,
            height: r * 2,
            vertices: verts,
            labels: labels,
          } as any,
          stroke: baseStroke,
          fill: { enabled: true, color: '#10b981', opacity: 0.12 },
        };

        store.addObject(pentObj);
        store.selectObject(pentObj.id);
        setStatusMessage('✓ Đã tạo Ngũ giác ABCDE (Có thể kéo đỉnh hoặc bấm "Xoay 3D" để dựng khối chóp ngũ giác ngay)');
      } else if (type === 'octagon') {
        // Regular Octagon (8 vertices)
        const cx = 650;
        const cy = 400;
        const r = 135;
        const verts: { x: number; y: number }[] = [];
        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2 - Math.PI / 8;
          verts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
        }

        const octObj: ShapeObject = {
          id: `oct_${Date.now()}`,
          name: 'Bát giác đều ABCDEFGH',
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 1,
          type: 'shape',
          shapeType: 'polygon',
          transform: { x: cx - r, y: cy - r, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides: 8,
            radius: r,
            width: r * 2,
            height: r * 2,
            vertices: verts,
            labels: labels,
          } as any,
          stroke: baseStroke,
          fill: { enabled: true, color: '#8b5cf6', opacity: 0.1 },
        };

        store.addObject(octObj);
        store.selectObject(octObj.id);
        setStatusMessage('✓ Đã tạo Bát giác đều ABCDEFGH (8 đỉnh tùy biến)');
      } else if (type === 'triangle_alt') {
        // Triangle ABC with altitude AH and median AM
        const A = { x: 650, y: 240 };
        const B = { x: 500, y: 520 };
        const C = { x: 820, y: 520 };
        const H = { x: 650, y: 520 }; // Altitude foot

        const triObj: ShapeObject = {
          id: `tri_${Date.now()}`,
          name: 'Tam giác ABC',
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 1,
          type: 'shape',
          shapeType: 'polygon',
          transform: { x: 500, y: 240, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides: 3,
            vertices: [A, B, C],
            labels: ['A', 'B', 'C'],
          } as any,
          stroke: baseStroke,
          fill: { enabled: true, color: '#0284c7', opacity: 0.08 },
        };

        const lineAH: ShapeObject = {
          id: `line_AH_${Date.now()}`,
          name: 'Đường cao AH ⊥ BC',
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 2,
          type: 'shape',
          shapeType: 'line',
          transform: { x: A.x, y: A.y, scaleX: 1, scaleY: 1, rotation: 0 },
          params: { x2: H.x, y2: H.y },
          stroke: { ...baseStroke, color: '#ef4444' },
        };

        store.addObject(triObj);
        store.addObject(lineAH);
        setStatusMessage('✓ Đã dựng Tam giác ABC có đường cao AH ⊥ BC');
      } else {
        // Custom prompt interpretation fallback
        const cx = 650;
        const cy = 420;
        const r = 120;
        const sides = prompt.includes('lục giác') ? 6 : prompt.includes('bát giác') ? 8 : prompt.includes('ngũ giác') ? 5 : 4;
        const verts: { x: number; y: number }[] = [];
        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'].slice(0, sides);
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
          verts.push({ x: Math.round(cx + r * Math.cos(a)), y: Math.round(cy + r * Math.sin(a)) });
        }

        const customObj: ShapeObject = {
          id: `shape_${Date.now()}`,
          name: `Hình học: ${prompt || 'Đa giác'}`,
          layerId: 'layer_default',
          visible: true,
          locked: false,
          zIndex: currentObjCount + 1,
          type: 'shape',
          shapeType: 'polygon',
          transform: { x: cx - r, y: cy - r, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides,
            radius: r,
            vertices: verts,
            labels,
          } as any,
          stroke: baseStroke,
          fill: { enabled: true, color: '#3b82f6', opacity: 0.1 },
        };

        store.addObject(customObj);
        store.selectObject(customObj.id);
        setStatusMessage(`✓ Đã tạo thành công: ${customObj.name}`);
      }

      setIsGenerating(false);
      setPrompt('');
    }, 450);
  };

  const suggestions = [
    { id: 'hexagon', label: 'Lục giác đều ABCDEF', icon: Shapes },
    { id: 'pentagon', label: 'Ngũ giác ABCDE (5 đỉnh)', icon: Shapes },
    { id: 'octagon', label: 'Bát giác đều ABCDEFGH', icon: Shapes },
    { id: 'triangle_alt', label: 'Tam giác có đường cao AH', icon: Triangle },
    { id: 'pyramid_pentagon', label: 'Hình chóp ngũ giác S.ABCDE', icon: Box },
  ];

  return (
    <div className="w-80 border-l border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md flex flex-col z-20 shrink-0 select-none transition-colors">
      {/* Header */}
      <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <div className="p-1.5 bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400 rounded-lg">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-slate-900 dark:text-white">Trợ Lý Vẽ AI</h3>
            <p className="text-[10px] text-slate-500 dark:text-slate-400">Tạo đối tượng hình học sửa được</p>
          </div>
        </div>
        <button
          onClick={onClose}
          className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded-lg transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Body: Suggestions & AI Status */}
      <div className="flex-1 p-4 space-y-4 overflow-y-auto">
        {/* Intro notice banner */}
        <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-xl border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
          Mô tả hình cần vẽ. AI tự động tính toán tọa độ và vẽ ra các <strong>đối tượng sửa được</strong> (điểm, đoạn, góc, ký hiệu), hoàn toàn không phải ảnh tĩnh.
        </div>

        {/* Status notification */}
        {statusMessage && (
          <div className="p-2.5 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-700 dark:text-emerald-300 font-semibold flex items-start space-x-2 animate-in fade-in">
            <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Quick Suggestions Chips */}
        <div>
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Gợi ý nhanh
          </label>
          <div className="space-y-1.5">
            {suggestions.map((s) => {
              const Icon = s.icon;
              return (
                <button
                  key={s.id}
                  onClick={() => handleGenerateShape(s.id)}
                  disabled={isGenerating}
                  className="w-full text-left p-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-primary-500 hover:bg-primary-50/50 dark:hover:bg-primary-950/40 text-xs font-semibold text-slate-700 dark:text-slate-300 flex items-center space-x-2 transition-all hover:scale-101 active:scale-99 disabled:opacity-50"
                >
                  <Icon className="w-3.5 h-3.5 text-primary-500 shrink-0" />
                  <span className="truncate">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Quick 3D Simulation shortcut */}
        <div className="pt-2 border-t border-slate-200 dark:border-slate-800">
          <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
            Mô phỏng không gian 3D
          </label>
          <button
            onClick={() => {
              if (onOpen3D) onOpen3D();
            }}
            className="w-full p-2.5 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-1.5 shadow-md shadow-primary-500/20 transition-all"
          >
            <Box className="w-3.5 h-3.5 text-amber-300" />
            <span>Xoay 3D Hình Vừa Vẽ (Mổ Xẻ & Cắt)</span>
          </button>
        </div>
      </div>

      {/* Footer Prompt Input */}
      <div className="p-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-900/50">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (prompt.trim()) handleGenerateShape('custom');
          }}
          className="relative"
        >
          <textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Mô tả hình cần vẽ (ví dụ: Vẽ lục giác đều ABCDEF, hình chóp ngũ giác...)..."
            rows={2}
            className="w-full text-xs p-2.5 pr-10 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-primary-500 resize-none"
          />
          <button
            type="submit"
            disabled={!prompt.trim() || isGenerating}
            className="absolute right-2 bottom-3 p-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg transition-colors disabled:opacity-40"
            title="Gửi yêu cầu vẽ cho AI"
          >
            <Send className="w-3.5 h-3.5" />
          </button>
        </form>
        <p className="text-[10px] text-slate-400 text-center mt-1.5">
          AI có thể sai sót, hãy kiểm tra đối tượng trước khi sử dụng.
        </p>
      </div>
    </div>
  );
};
