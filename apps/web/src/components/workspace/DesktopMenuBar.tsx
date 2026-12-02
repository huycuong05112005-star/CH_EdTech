// ==============================================================================
// CH EdTech — Desktop Application Main Menu Bar
// ==============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import { useThemeStore } from '../../store/themeStore';
import {
  Save,
  RotateCcw,
  RotateCw,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Grid,
  Magnet,
  Trash2,
  Sun,
  Moon,
  FileCode,
  Box,
  Layers,
  Sparkles,
} from 'lucide-react';

interface MenuProps {
  onOpen3DStudio?: () => void;
  onOpenAiAssistant?: () => void;
}

export const DesktopMenuBar: React.FC<MenuProps> = ({
  onOpen3DStudio,
  onOpenAiAssistant,
}) => {
  const { theme, toggleTheme } = useThemeStore();
  const {
    document,
    undo,
    redo,
    undoStack,
    redoStack,
    setZoom,
    setPan,
    snapToGrid,
    snapToGeometry,
    setSnapToGrid,
    setSnapToGeometry,
    resetDocument,
    exportDocumentJson,
    removeObject,
    extrudeSelected,
    loadTemplate,
    setCanvasBackground,
  } = useDrawingStore();

  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const menuBarRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuBarRef.current && !menuBarRef.current.contains(e.target as Node)) {
        setActiveMenu(null);
      }
    };
    window.addEventListener('mousedown', handleClickOutside);
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleExportJson = () => {
    const jsonStr = exportDocumentJson();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `ch_edtech_drawing_${Date.now()}.chmath`;
    a.click();
    URL.revokeObjectURL(url);
    setActiveMenu(null);
  };

  const handleExtrude3D = () => {
    const solid = extrudeSelected(3.0);
    if (solid && onOpen3DStudio) {
      onOpen3DStudio();
    }
    setActiveMenu(null);
  };

  const handleDeleteSelected = () => {
    document.selectedIds.forEach((id) => removeObject(id));
    setActiveMenu(null);
  };

  return (
    <div
      ref={menuBarRef}
      className="h-8 bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between text-xs select-none z-30 transition-colors"
    >
      {/* Left Menu Items */}
      <div className="flex items-center space-x-1">
        {/* Menu Tệp */}
        <div className="relative">
          <button
            onClick={() => setActiveMenu(activeMenu === 'file' ? null : 'file')}
            className={`px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
              activeMenu === 'file' ? 'bg-slate-200 dark:bg-slate-800' : ''
            }`}
          >
            Tệp
          </button>
          {activeMenu === 'file' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50 animate-in fade-in">
              <button
                onClick={() => { resetDocument(); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <span>Bản dựng mới (Trang trắng)</span>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+N</span>
              </button>

              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              <div className="px-3 py-1 text-[10px] uppercase font-semibold text-slate-400">Mẫu bài dựng / Ví dụ</div>
              <button
                onClick={() => { loadTemplate('triangle_inscribed'); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Tam giác nội tiếp đường tròn
              </button>
              <button
                onClick={() => { loadTemplate('bezier_curve'); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Đường cong Bézier đối xứng
              </button>
              <button
                onClick={() => { onOpen3DStudio?.(); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Khối chóp S.ABCD (Mẫu 3D SGK)
              </button>

              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              <button
                onClick={handleExportJson}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <Save className="w-3.5 h-3.5 text-primary-500" />
                  <span>Lưu file (.chmath)</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+S</span>
              </button>
              <button
                onClick={handleExportJson}
                className="w-full px-3 py-1.5 text-left flex items-center space-x-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <FileCode className="w-3.5 h-3.5 text-emerald-500" />
                <span>Xuất JSON hình học</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu Chỉnh sửa */}
        <div className="relative">
          <button
            onClick={() => setActiveMenu(activeMenu === 'edit' ? null : 'edit')}
            className={`px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
              activeMenu === 'edit' ? 'bg-slate-200 dark:bg-slate-800' : ''
            }`}
          >
            Chỉnh sửa
          </button>
          {activeMenu === 'edit' && (
            <div className="absolute left-0 top-full mt-1 w-48 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50">
              <button
                disabled={undoStack.length === 0}
                onClick={() => { undo(); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <div className="flex items-center space-x-2">
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Hoàn tác</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+Z</span>
              </button>
              <button
                disabled={redoStack.length === 0}
                onClick={() => { redo(); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <div className="flex items-center space-x-2">
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>Làm lại</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+Y</span>
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              <button
                onClick={handleDeleteSelected}
                disabled={document.selectedIds.length === 0}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-red-50 dark:hover:bg-red-950/40 text-red-600 dark:text-red-400 disabled:opacity-40"
              >
                <div className="flex items-center space-x-2">
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Xóa đối tượng</span>
                </div>
                <span className="text-[10px] font-mono">Del</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu Hiển thị */}
        <div className="relative">
          <button
            onClick={() => setActiveMenu(activeMenu === 'view' ? null : 'view')}
            className={`px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
              activeMenu === 'view' ? 'bg-slate-200 dark:bg-slate-800' : ''
            }`}
          >
            Hiển thị
          </button>
          {activeMenu === 'view' && (
            <div className="absolute left-0 top-full mt-1 w-52 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50">
              <button
                onClick={() => { setZoom((z) => Math.min(5, z * 1.2)); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <ZoomIn className="w-3.5 h-3.5" />
                  <span>Phóng to</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl++</span>
              </button>
              <button
                onClick={() => { setZoom((z) => Math.max(0.2, z / 1.2)); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <ZoomOut className="w-3.5 h-3.5" />
                  <span>Thu nhỏ</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+-</span>
              </button>
              <button
                onClick={() => { setZoom(1.0); setPan({ x: 0, y: 0 }); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <Maximize2 className="w-3.5 h-3.5" />
                  <span>Đặt lại tỷ lệ 100%</span>
                </div>
                <span className="text-[10px] text-slate-400 font-mono">Ctrl+0</span>
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              <div className="px-3 py-1 text-[10px] uppercase font-semibold text-slate-400">Kiểu nền Canvas</div>
              <button
                onClick={() => { setCanvasBackground('technical'); setActiveMenu(null); }}
                className="w-full px-3 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Lưới kỹ thuật milimet
              </button>
              <button
                onClick={() => { setCanvasBackground('dotted'); setActiveMenu(null); }}
                className="w-full px-3 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Lưới chấm tối giản
              </button>
              <button
                onClick={() => { setCanvasBackground('plain'); setActiveMenu(null); }}
                className="w-full px-3 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Trắng sạch phẳng
              </button>
              <button
                onClick={() => { setCanvasBackground('dark'); setActiveMenu(null); }}
                className="w-full px-3 py-1 text-left text-xs hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                Nền tối CAD
              </button>
              <div className="h-px bg-slate-200 dark:bg-slate-800 my-1" />
              <button
                onClick={() => { setSnapToGrid(!snapToGrid); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <Grid className="w-3.5 h-3.5 text-primary-500" />
                  <span>Hít lưới (Snap to Grid)</span>
                </div>
                <span className="text-[10px] font-mono">{snapToGrid ? 'Bật' : 'Tắt'}</span>
              </button>
              <button
                onClick={() => { setSnapToGeometry(!snapToGeometry); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center justify-between hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <div className="flex items-center space-x-2">
                  <Magnet className="w-3.5 h-3.5 text-amber-500" />
                  <span>Bắt điểm hình học</span>
                </div>
                <span className="text-[10px] font-mono">{snapToGeometry ? 'Bật' : 'Tắt'}</span>
              </button>
            </div>
          )}
        </div>

        {/* Menu Không gian 3D */}
        <div className="relative">
          <button
            onClick={() => setActiveMenu(activeMenu === '3d' ? null : '3d')}
            className={`px-2 py-0.5 rounded text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 font-medium ${
              activeMenu === '3d' ? 'bg-slate-200 dark:bg-slate-800' : ''
            }`}
          >
            Không gian 3D
          </button>
          {activeMenu === '3d' && (
            <div className="absolute left-0 top-full mt-1 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl py-1 z-50">
              <button
                onClick={handleExtrude3D}
                disabled={document.selectedIds.length === 0}
                className="w-full px-3 py-1.5 text-left flex items-center space-x-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 disabled:opacity-40"
              >
                <Box className="w-3.5 h-3.5 text-primary-500" />
                <span>Extrude đối tượng chọn thành 3D</span>
              </button>
              <button
                onClick={() => { onOpen3DStudio?.(); setActiveMenu(null); }}
                className="w-full px-3 py-1.5 text-left flex items-center space-x-2 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200"
              >
                <Layers className="w-3.5 h-3.5 text-amber-500" />
                <span>Mở 3D Deconstruction Studio</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Menu Controls: Document Title, Theme Toggle, AI Trigger */}
      <div className="flex items-center space-x-3 text-slate-500">
        <span className="font-semibold text-slate-700 dark:text-slate-300">{document.title}</span>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        {onOpenAiAssistant && (
          <button
            onClick={onOpenAiAssistant}
            className="flex items-center space-x-1 px-1.5 py-0.5 rounded text-primary-600 dark:text-primary-400 hover:bg-primary-50 dark:hover:bg-primary-950/40 text-[11px]"
            title="Mở AI Math Copilot"
          >
            <Sparkles className="w-3 h-3 text-amber-500" />
            <span>AI Copilot</span>
          </button>
        )}
        <button
          onClick={toggleTheme}
          className="p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400"
          title="Chuyển đổi giao diện Sáng / Tối"
        >
          {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
        </button>
      </div>
    </div>
  );
};
