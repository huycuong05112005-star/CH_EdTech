// ==============================================================================
// CH EdTech — Contextual Tool Options Bar (Scientific Secondary Workspace Ribbon)
// Master unified ribbon for Freeform Vector Drawing: Styles, Stamps, Multi-Board & 3D
// ==============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import {
  PenTool,
  Square,
  Trash2,
  Copy,
  Maximize2,
  RotateCcw,
  RotateCw,
  Box,
  Eraser,
  Triangle,
  Shapes,
  Sparkles,
  ChevronDown,
  Plus,
  Circle,
  Split,
  ImagePlus,
} from 'lucide-react';
import { extractShapesFromImageFile } from '../../core/modeling3d/ImageSketchExtractor';
import {
  createCoordinateAxesOxyStamp,
  createRightTriangleStamp,
  createEquilateralTriangleStamp,
  createRightTrapezoidStamp,
  createParallelogramStamp,
  createCircleWithRadiusStamp,
  createCuboidWireframeStamp,
  createConeWireframeStamp,
  createCylinderWireframeStamp,
  createPlaneP_ProjectedLineStamp,
  createPerpendicularLinePlaneStamp,
  createTwoParallelPlanesStamp,
  createTwoPerpendicularPlanesStamp,
  createCoordinateAxesOxyzStamp,
  createSphereWireframeStamp,
  createTruncatedPyramidStamp,
  createObliquePrismStamp,
  createTangentCircleStamp,
  createInscribedQuadrilateralStamp,
  createTriangleSpecialLinesStamp,
} from '../../core/drawing/fastGeometryStamps';
import {
  createPyramidSABCDTemplate,
  createPyramidSA_PerpendicularTemplate,
  createTetrahedronTemplate,
} from '../../core/drawing/wireframeTemplates';

export const ContextualToolOptions: React.FC = () => {
  const {
    activeTool,
    stroke,
    canvasBackground,
    strokePattern,
    autoShape,
    isLive3DSplit,
    setAutoShape,
    setLive3DSplit,
    setStroke,
    setCanvasBackground,
    setStrokePattern,
    setZoom,
    setPan,
    document,
    removeObject,
    addObject,
    undo,
    redo,
    undoStack,
    redoStack,
    resetDocument,
    extrudeSelected,
    pan,
    zoom,
    boards,
    activeBoardId,
    addBoard,
    switchBoard,
    addAltitudeToSelected,
    addMedianToSelected,
    addBisectorToSelected,
    addCircumcircleToSelected,
    addIncircleToSelected,
  } = useDrawingStore();

  const { setMode } = useWorkspaceStore();

  const [isStampsMenuOpen, setIsStampsMenuOpen] = useState(false);
  const [stampTab, setStampTab] = useState<'3d' | '2d' | 'helpers'>('3d');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);

  const handleImageFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const shapes = await extractShapesFromImageFile(file, document.activeLayerId);
      if (shapes.length > 0) {
        shapes.forEach((s) => addObject(s));
        setLive3DSplit(true);
        extrudeSelected(4.5);
      }
    } catch (err) {
      console.warn('Could not extract geometry from image:', err);
    }
  };

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsStampsMenuOpen(false);
      }
    };
    if (isStampsMenuOpen) {
      window.addEventListener('mousedown', handleClickOutside);
    }
    return () => window.removeEventListener('mousedown', handleClickOutside);
  }, [isStampsMenuOpen]);

  const selectedId = document.selectedIds[0];
  const selectedObj = selectedId ? document.objects[selectedId] : null;

  const colorPresets = [
    { color: '#0284c7', name: 'Xanh lam SGK' },
    { color: '#2563eb', name: 'Xanh hoàng gia' },
    { color: '#10b981', name: 'Xanh lục (Đường phụ)' },
    { color: '#f59e0b', name: 'Vàng hổ phách' },
    { color: '#ef4444', name: 'Đỏ san hô' },
    { color: '#8b5cf6', name: 'Tím thạch anh' },
    { color: '#0f172a', name: 'Đen kỹ thuật' },
  ];

  const handleDuplicate = () => {
    if (!selectedObj) return;
    const copyId = `dup_${Date.now()}`;
    const duplicated = {
      ...selectedObj,
      id: copyId,
      name: `${selectedObj.name} (Bản sao)`,
      transform: {
        ...selectedObj.transform,
        x: selectedObj.transform.x + 20,
        y: selectedObj.transform.y + 20,
      },
    };
    addObject(duplicated);
  };

  const handleOpen3D = () => {
    useWorkspaceStore.getState().setActive3DPreset(null as any);
    extrudeSelected(4.5);
    setMode('geometry-3d');
  };

  const stampCenter = () => ({
    x: 560 - pan.x / zoom,
    y: 380 - pan.y / zoom,
  });

  const handleApplyStamp = (generator: (cx: number, cy: number) => any[]) => {
    const c = stampCenter();
    const objs = generator(c.x, c.y);
    objs.forEach((o) => addObject(o));
    setIsStampsMenuOpen(false);
  };

  return (
    <div className="h-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between text-xs select-none relative z-30 transition-colors shadow-xs">
      {/* 1. Left: Tool Status, Color, Thickness, Line Style */}
      <div className="flex items-center space-x-2.5 py-0.5">
        {/* Active Tool Indicator */}
        <div className="flex items-center space-x-1.5 font-bold text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 shrink-0 text-[11px]">
          {activeTool === 'eraser' ? (
            <Eraser className="w-3.5 h-3.5 text-rose-500" />
          ) : activeTool === 'shape_triangle' ? (
            <Triangle className="w-3.5 h-3.5 text-primary-500" />
          ) : activeTool === 'shape_rect' ? (
            <Square className="w-3.5 h-3.5 text-primary-500" />
          ) : activeTool === 'shape_circle' ? (
            <Circle className="w-3.5 h-3.5 text-primary-500" />
          ) : activeTool === 'shape_polygon' ? (
            <Shapes className="w-3.5 h-3.5 text-primary-500" />
          ) : activeTool === 'shape_plane' ? (
            <Box className="w-3.5 h-3.5 text-sky-500" />
          ) : (
            <PenTool className="w-3.5 h-3.5 text-primary-500" />
          )}
          <span>
            {activeTool === 'eraser'
              ? 'Tẩy nét'
              : activeTool === 'shape_line'
              ? 'Đoạn thẳng'
              : activeTool === 'shape_circle'
              ? 'Đường tròn'
              : activeTool === 'shape_plane'
              ? 'Mặt phẳng (P)'
              : activeTool === 'shape_triangle'
              ? 'Tam giác'
              : activeTool === 'shape_rect'
              ? 'Hình chữ nhật'
              : activeTool === 'shape_polygon'
              ? 'Đa giác'
              : activeTool === 'bezier_pen'
              ? 'Bút Bézier'
              : 'Bút vẽ kỹ thuật'}
          </span>
        </div>

        {/* Color Palette */}
        <div className="flex items-center space-x-1 shrink-0">
          {colorPresets.map((c) => (
            <button
              key={c.color}
              onClick={() => setStroke({ color: c.color })}
              style={{ backgroundColor: c.color }}
              className={`w-4 h-4 rounded-full border transition-transform ${
                stroke.color === c.color
                  ? 'scale-125 ring-2 ring-primary-500 border-white'
                  : 'border-slate-300 dark:border-slate-700 hover:scale-110'
              }`}
              title={c.name}
            />
          ))}
        </div>

        {/* Stroke Width Slider */}
        <div className="flex items-center space-x-1.5 shrink-0 pl-1">
          <span className="text-slate-400 text-[10px]">Nét:</span>
          <input
            type="range"
            min={1}
            max={12}
            value={stroke.width}
            onChange={(e) => setStroke({ width: parseInt(e.target.value) })}
            className="w-14 accent-primary-600 h-1 bg-slate-200 dark:bg-slate-700 rounded-lg cursor-pointer"
            title="Độ dày nét vẽ"
          />
          <span className="font-mono text-slate-500 w-3 text-[10px]">{stroke.width}</span>
        </div>

        {/* Dashed vs Solid Toggle */}
        <button
          onClick={() => {
            setStrokePattern(strokePattern === 'dashed' ? 'solid' : 'dashed');
          }}
          className={`px-2 py-0.5 rounded-lg text-[10px] font-bold border transition-all shrink-0 ${
            strokePattern === 'dashed'
              ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border-amber-300 dark:border-amber-700'
              : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Chuyển chế độ: Nét đứt (cạnh khuất hình không gian) hoặc Nét liền"
        >
          {strokePattern === 'dashed' ? '- - Nét Đứt' : '— Nét Liền'}
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

        {/* 2. FAST GEOMETRY STAMPS DROPDOWN BUTTON */}
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            onClick={() => setIsStampsMenuOpen((v) => !v)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center space-x-1.5 transition-all shadow-xs ${
              isStampsMenuOpen
                ? 'bg-primary-600 text-white border-primary-700 shadow-sm'
                : 'bg-primary-50 dark:bg-primary-950/50 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800 hover:bg-primary-100'
            }`}
            title="Thư viện mẫu hình học 2D & khối 3D SGK thả tức thì trong 0.1 giây"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-500" />
            <span>Kho Mẫu SGK & Dựng Nhanh</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isStampsMenuOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Stamps Popover Menu */}
          {isStampsMenuOpen && (
            <div className="absolute left-0 top-10 z-50 w-96 max-h-[480px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 animate-in fade-in slide-in-from-top-2 text-xs flex flex-col">
              {/* Tabs */}
              <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-2 text-[11px] font-bold shrink-0">
                <button
                  onClick={() => setStampTab('3d')}
                  className={`py-1 rounded-lg text-center transition-all ${
                    stampTab === '3d' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Mặt Phẳng & 3D
                </button>
                <button
                  onClick={() => setStampTab('2d')}
                  className={`py-1 rounded-lg text-center transition-all ${
                    stampTab === '2d' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Hình Phẳng 2D
                </button>
                <button
                  onClick={() => setStampTab('helpers')}
                  className={`py-1 rounded-lg text-center transition-all ${
                    stampTab === 'helpers' ? 'bg-white dark:bg-slate-900 text-primary-600 shadow-xs' : 'text-slate-500'
                  }`}
                >
                  Dựng Nhanh
                </button>
              </div>

              {/* Tab 1: 3D Wireframe & Plane Geometry Stamps */}
              {stampTab === '3d' && (
                <div className="space-y-1 overflow-y-auto pr-1">
                  <div className="text-[10px] font-bold text-primary-600 dark:text-primary-400 uppercase px-1">Mặt Phẳng & Quan Hệ Không Gian (SGK 11)</div>
                  {[
                    { label: '🌟 Mặt phẳng (P) & Đường xiên a (Hình 2 SGK 11)', fn: createPlaneP_ProjectedLineStamp, highlight: true },
                    { label: '📐 Đường thẳng d ⊥ (P) tại H (2 đường cắt nhau)', fn: createPerpendicularLinePlaneStamp },
                    { label: '📐 Hai mặt phẳng song song (P) ∥ (Q)', fn: createTwoParallelPlanesStamp },
                    { label: '📐 Hai mặt phẳng vuông góc (P) ⊥ (Q)', fn: createTwoPerpendicularPlanesStamp },
                    { label: '📊 Hệ trục tọa độ không gian Oxyz (Lớp 12)', fn: createCoordinateAxesOxyzStamp },
                    { label: '◯ Khối cầu (O, R) chuẩn SGK (xích đạo nét đứt)', fn: createSphereWireframeStamp },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyStamp(item.fn)}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg font-medium transition-colors ${
                        item.highlight
                          ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 border border-primary-200 dark:border-primary-800'
                          : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}

                  <div className="text-[10px] font-bold text-slate-400 uppercase px-1 pt-2">Khối Đa Diện & Tròn Xoay SGK</div>
                  {[
                    { label: '📐 Chóp S.ABCD (đầy đủ SO, AC, BD)', fn: createPyramidSABCDTemplate },
                    { label: '📐 Chóp SA ⊥ đáy (ABCD)', fn: createPyramidSA_PerpendicularTemplate },
                    { label: '📐 Tứ diện đều S.ABC', fn: createTetrahedronTemplate },
                    { label: '📐 Chóp cụt tứ giác ABCD.A\'B\'C\'D\'', fn: createTruncatedPyramidStamp },
                    { label: '📐 Hình lăng trụ xiên ABC.A\'B\'C\'', fn: createObliquePrismStamp },
                    { label: '📐 Khối hộp chữ nhật ABCD.A\'B\'C\'D\'', fn: createCuboidWireframeStamp },
                    { label: '📐 Khối Nón (đỉnh S, đáy elip, trục SO)', fn: createConeWireframeStamp },
                    { label: '📐 Khối Trụ (2 đáy elip, trục O₁O₂)', fn: createCylinderWireframeStamp },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyStamp(item.fn)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-primary-600 font-medium transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Tab 2: 2D Geometry Stamps */}
              {stampTab === '2d' && (
                <div className="space-y-1 overflow-y-auto pr-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase px-1">Đồ Thị & Hình Phẳng Chuẩn SGK (Lớp 7-10)</div>
                  {[
                    { label: '📊 Hệ trục tọa độ Oxy (chia vạch & mũi tên)', fn: createCoordinateAxesOxyStamp },
                    { label: '📐 Tam giác vuông ABC (góc vuông 90°)', fn: createRightTriangleStamp },
                    { label: '📐 Tam giác đều ABC (3 cạnh bằng nhau)', fn: createEquilateralTriangleStamp },
                    { label: '📐 Tam giác ABC với 3 đường (Cao, Tuyến, Phân giác)', fn: createTriangleSpecialLinesStamp },
                    { label: '◯ Hai tiếp tuyến cắt nhau MA, MB (Lớp 9)', fn: createTangentCircleStamp },
                    { label: '◯ Tứ giác nội tiếp đường tròn ABCD (Lớp 9)', fn: createInscribedQuadrilateralStamp },
                    { label: '📐 Hình thang vuông ABCD (2 góc vuông)', fn: createRightTrapezoidStamp },
                    { label: '📐 Hình bình hành ABCD', fn: createParallelogramStamp },
                    { label: '◯ Đường tròn tâm O bán kính R (kèm đoạn OM)', fn: createCircleWithRadiusStamp },
                  ].map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => handleApplyStamp(item.fn)}
                      className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 hover:text-primary-600 font-medium transition-colors"
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Tab 3: Triangle Construction Helpers */}
              {stampTab === 'helpers' && (
                <div className="space-y-1 overflow-y-auto pr-1">
                  <div className="text-[10px] font-bold text-slate-400 uppercase px-1">Yếu Tố Phụ Tam Giác Đang Chọn</div>
                  <button
                    onClick={() => {
                      addAltitudeToSelected();
                      setIsStampsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600 font-medium transition-colors"
                  >
                    ⟂ Hạ đường cao AH vuông góc BC
                  </button>
                  <button
                    onClick={() => {
                      addMedianToSelected();
                      setIsStampsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600 font-medium transition-colors"
                  >
                    ⊾ Dựng đường trung tuyến AM
                  </button>
                  <button
                    onClick={() => {
                      addBisectorToSelected();
                      setIsStampsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:text-indigo-600 font-medium transition-colors"
                  >
                    ∡ Dựng đường phân giác trong AD
                  </button>
                  <button
                    onClick={() => {
                      addCircumcircleToSelected();
                      setIsStampsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-sky-950/40 hover:text-sky-600 font-medium transition-colors"
                  >
                    ◯ Dựng đường tròn ngoại tiếp
                  </button>
                  <button
                    onClick={() => {
                      addIncircleToSelected();
                      setIsStampsMenuOpen(false);
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600 font-medium transition-colors"
                  >
                    ◎ Dựng đường tròn nội tiếp
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* 3. Multi-Board Tabs Inline */}
        <div className="flex items-center space-x-1 pl-1 border-l border-slate-200 dark:border-slate-800 shrink-0">
          {(boards || []).map((b) => (
            <button
              key={b.id}
              onClick={() => switchBoard(b.id)}
              className={`px-2 py-0.5 rounded text-[11px] font-bold transition-all ${
                b.id === activeBoardId
                  ? 'bg-slate-200 dark:bg-slate-800 text-primary-600 dark:text-primary-400'
                  : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
              }`}
            >
              {b.name}
            </button>
          ))}
          <button
            onClick={addBoard}
            className="p-1 rounded text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            title="Thêm bảng vẽ mới (+)"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Selected Object Quick Actions */}
        {selectedObj && (
          <div className="flex items-center space-x-1 pl-2 border-l border-slate-200 dark:border-slate-800 shrink-0">
            <span className="font-semibold text-slate-700 dark:text-slate-300 max-w-[100px] truncate text-[11px]">
              {selectedObj.name}
            </span>
            <button
              onClick={handleDuplicate}
              className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500"
              title="Nhân bản (Ctrl+D)"
            >
              <Copy className="w-3 h-3" />
            </button>
            <button
              onClick={() => removeObject(selectedId!)}
              className="p-1 rounded hover:bg-rose-50 text-rose-500"
              title="Xóa đối tượng"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}
      </div>

      {/* 2. Right: Undo/Redo, Canvas Style & HERO 3D CONVERT BUTTON */}
      <div className="flex items-center space-x-2 shrink-0">
        {/* Undo Button */}
        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="Hoàn tác (Ctrl+Z)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>

        {/* Redo Button */}
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
          title="Làm lại (Ctrl+Y)"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>

        {/* Clear Canvas */}
        <button
          onClick={() => {
            if (window.confirm('Xóa sạch toàn bộ nét vẽ trên bảng?')) {
              resetDocument();
            }
          }}
          className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-500 transition-colors"
          title="Xóa sạch bảng"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800" />

        {/* Canvas Background Style */}
        <select
          value={canvasBackground}
          onChange={(e) => setCanvasBackground(e.target.value as any)}
          className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-[11px] rounded-lg px-2 py-0.5 focus:outline-none"
          title="Đổi kiểu nền bảng vẽ"
        >
          <option value="technical">Lưới kỹ thuật</option>
          <option value="dotted">Lưới chấm</option>
          <option value="plain">Trắng sạch</option>
          <option value="dark">Bảng tối</option>
        </select>

        {/* Reset Zoom */}
        <button
          onClick={() => {
            setZoom(1.0);
            setPan({ x: 0, y: 0 });
          }}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
          title="Đặt lại khung hình 100% (Ctrl+0)"
        >
          <Maximize2 className="w-3.5 h-3.5" />
        </button>

        {/* Smart Ink Auto-Straighten Toggle */}
        <button
          onClick={() => setAutoShape(!autoShape)}
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            autoShape
              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700'
              : 'bg-slate-100 dark:bg-slate-800 text-slate-500 border border-slate-200 dark:border-slate-700'
          }`}
          title="Tự động nắn thẳng nét vẽ tay thành đoạn thẳng, tam giác, hình tròn chuẩn"
        >
          <Sparkles className="w-3 h-3 shrink-0" />
          <span className="hidden xl:inline">Nắn nét</span>
        </button>

        {/* Import Geometry Image -> Vector & 3D */}
        <input
          ref={imageInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageFileUpload}
          className="hidden"
        />
        <button
          onClick={() => imageInputRef.current?.click()}
          className="px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800 hover:bg-amber-100 transition-all whitespace-nowrap shrink-0"
          title="Tải ảnh hình học (hoặc dán Ctrl+V) để tự động nhận diện nét & dựng 3D xoay 360°"
        >
          <ImagePlus className="w-3 h-3 shrink-0" />
          <span className="hidden lg:inline">Ảnh → 3D</span>
        </button>

        {/* Live 2D | 3D Split Preview Toggle */}
        <button
          onClick={() => setLive3DSplit(!isLive3DSplit)}
          className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
            isLive3DSplit
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-sky-50 dark:bg-sky-950/50 text-sky-700 dark:text-sky-300 border border-sky-200 dark:border-sky-800 hover:bg-sky-100'
          }`}
          title="Mở chế độ song song 2D | 3D: Xem và xoay khối 3D 360° ngay khi vẽ!"
        >
          <Split className="w-3 h-3 shrink-0" />
          <span>Xoay 360°</span>
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 shrink-0" />

        {/* PROMINENT HERO 3D CONVERT BUTTON */}
        <button
          onClick={handleOpen3D}
          className="px-3 py-1 rounded-xl bg-gradient-to-r from-primary-600 via-indigo-600 to-primary-700 hover:from-primary-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md flex items-center space-x-1.5 transition-all hover:scale-105 active:scale-95 whitespace-nowrap shrink-0"
          title="Chuyển thẳng hình bạn vẽ sang không gian 3D ngay lập tức"
        >
          <Box className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Sang 3D</span>
        </button>
      </div>
    </div>
  );
};
