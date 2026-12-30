// ==============================================================================
// CH EdTech — Contextual Tool Options Bar (Scientific Secondary Workspace Ribbon)
// Master unified ribbon for Freeform Vector Drawing: Styles, Stamps, Multi-Board & 3D
// ==============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import {
  Trash2,
  Copy,
  RotateCcw,
  RotateCw,
  Box,
  Sparkles,
  ChevronDown,
  Plus,
  Split,
  ImagePlus,
  FolderOpen,
  Save,
  FileText,
  Image as ImageIcon,
  Upload,
  Download,
  Pencil,
  Palette,
  Layers,
  X,
} from 'lucide-react';
import { jsPDF } from 'jspdf';
import { extractShapesFromImageFile } from '../../core/modeling3d/ImageSketchExtractor';
import { importImageFile, importPdfToPages } from '../../core/whiteboard/mediaDocumentIO';
import { BOARD_COLOR_PRESETS } from '../../core/whiteboard/notebookEngine';
import { ImageOverlayObject } from '../../core/drawing/types';
import { LessonRecorderControl } from './LessonRecorderControl';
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
    isLive3DSplit,
    setLive3DSplit,
    setCanvasBackground,
    setBoardColor,
    setTitle,
    canvasBackground,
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
    addCustomBoard,
    switchBoard,
    deleteBoard,
    addAltitudeToSelected,
    addMedianToSelected,
    addBisectorToSelected,
    addCircumcircleToSelected,
    addIncircleToSelected,
  } = useDrawingStore();

  const { setMode } = useWorkspaceStore();

  const [isStampsMenuOpen, setIsStampsMenuOpen] = useState(false);
  const [stampTab, setStampTab] = useState<'3d' | '2d' | 'helpers'>('3d');
  const [showBoardsMenu, setShowBoardsMenu] = useState(false);
  const [showOpenMenu, setShowOpenMenu] = useState(false);
  const [showSaveMenu, setShowSaveMenu] = useState(false);
  const [showBgMenu, setShowBgMenu] = useState(false);
  const [ioNotice, setIoNotice] = useState('');

  const dropdownRef = useRef<HTMLDivElement>(null);
  const imageInputRef = useRef<HTMLInputElement>(null);
  const universalFileInputRef = useRef<HTMLInputElement>(null);
  const emptyOverlayRef = useRef<HTMLCanvasElement | null>(null);
  const vectorCanvasProxyRef = useRef<HTMLCanvasElement | null>(null);

  // Sync live reference to VectorDrawingCanvas element for video recording
  useEffect(() => {
    const syncRef = () => {
      vectorCanvasProxyRef.current = (window as any).__CH_VECTOR_CANVAS__ || null;
    };
    syncRef();
    const id = window.setInterval(syncRef, 800);
    return () => window.clearInterval(id);
  }, []);

  const notify = (msg: string) => {
    setIoNotice(msg);
    window.setTimeout(() => setIoNotice((p) => (p === msg ? '' : p)), 3400);
  };

  const closeAllMenus = () => {
    setIsStampsMenuOpen(false);
    setShowBoardsMenu(false);
    setShowOpenMenu(false);
    setShowSaveMenu(false);
    setShowBgMenu(false);
  };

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
        notify(`Đã tách ${shapes.length} nét hình học sang 3D.`);
      }
    } catch (err) {
      console.warn('Could not extract geometry from image:', err);
    }
  };

  const handleUniversalFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    const canvasEl = (window as any).__CH_VECTOR_CANVAS__ as HTMLCanvasElement | undefined;
    const cw = canvasEl?.clientWidth || 1200;
    const ch = canvasEl?.clientHeight || 760;

    try {
      for (const file of files) {
        const lower = file.name.toLowerCase();
        if (lower.endsWith('.chdraw') || lower.endsWith('.json') || file.type === 'application/json') {
          const text = await file.text();
          const parsed = JSON.parse(text);
          const importedDoc = parsed.document || (parsed.objects && parsed.layers ? parsed : null);
          if (parsed.boards && Array.isArray(parsed.boards)) {
            parsed.boards.forEach((b: any) => {
              if (b?.document?.objects) addCustomBoard(b.name || b.document.title || 'Bản vẽ', b.document);
            });
            notify(`Đã mở ${parsed.boards.length} bảng từ "${file.name}".`);
          } else if (importedDoc) {
            addCustomBoard(importedDoc.title || file.name.replace(/\.(chdraw|json)$/i, ''), importedDoc);
            notify(`Đã mở bản vẽ "${importedDoc.title || file.name}".`);
          } else {
            throw new Error('File không đúng định dạng .chdraw');
          }
        } else if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
          notify(`Đang xử lý PDF "${file.name}"...`);
          const pdfPages = await importPdfToPages(file, cw, ch);
          pdfPages.forEach((p, idx) => {
            const bgElem = p.elements[0];
            if (!bgElem?.imageDataUrl) return;
            const imgObj: ImageOverlayObject = {
              id: `pdf_ov_${Date.now()}_${idx}`,
              name: p.title,
              layerId: 'layer_1',
              visible: true,
              locked: true,
              zIndex: 0,
              type: 'image_overlay',
              stroke: { color: '#0f172a', width: 1, opacity: 1, lineCap: 'round', lineJoin: 'round' },
              transform: { x: bgElem.points[0]?.x || 40, y: bgElem.points[0]?.y || 40, scaleX: 1, scaleY: 1, rotation: 0 },
              imageDataUrl: bgElem.imageDataUrl,
              width: bgElem.imageWidth || 800,
              height: bgElem.imageHeight || 600,
            };
            addCustomBoard(p.title, {
              id: `doc_pdf_${Date.now()}_${idx}`,
              title: p.title,
              version: '2.0',
              layers: [{ id: 'layer_1', name: 'Nền PDF', visible: true, locked: false, opacity: 1, objectIds: [imgObj.id] }],
              objects: { [imgObj.id]: imgObj },
              activeLayerId: 'layer_1',
              selectedIds: [],
              workplane: 'XY',
              boardColor: '#ffffff',
            });
          });
          notify(`Đã đẩy ${pdfPages.length} trang PDF lên bảng vẽ.`);
        } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(lower)) {
          const { dataUrl, width, height } = await importImageFile(file, cw, ch);
          const wx = Math.round((-pan.x + cw / 2) / zoom - width / 2);
          const wy = Math.round((-pan.y + ch / 2) / zoom - height / 2);
          const imgObj: ImageOverlayObject = {
            id: `img_ov_${Date.now()}`,
            name: file.name,
            layerId: document.activeLayerId,
            visible: true,
            locked: false,
            zIndex: 0,
            type: 'image_overlay',
            stroke: { color: '#0284c7', width: 1, opacity: 1, lineCap: 'round', lineJoin: 'round' },
            transform: { x: wx, y: wy, scaleX: 1, scaleY: 1, rotation: 0 },
            imageDataUrl: dataUrl,
            width,
            height,
          };
          addObject(imgObj);
          notify(`Đã chèn ảnh "${file.name}" lên bảng.`);
        }
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Lỗi khi mở file.');
    }
  };

  const handleSaveChDraw = () => {
    closeAllMenus();
    const payload = {
      format: 'ch-edtech-vector-drawing',
      version: 2,
      exportedAt: new Date().toISOString(),
      boards: boards.map((b) => (b.id === activeBoardId ? { ...b, document } : b)),
      activeBoardId,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const safeName = (document.title || 'ban_ve_toan_hoc').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').slice(0, 50);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${safeName}.chdraw`;
    a.click();
    URL.revokeObjectURL(url);
    notify(`Đã lưu file "${safeName}.chdraw" về máy.`);
  };

  const handleExportCanvasPng = () => {
    closeAllMenus();
    const canvasEl = (window as any).__CH_VECTOR_CANVAS__ as HTMLCanvasElement | undefined;
    if (!canvasEl) return;
    const url = canvasEl.toDataURL('image/png');
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `${(document.title || 'ban_ve').replace(/\s+/g, '_')}.png`;
    a.click();
    notify('Đã tải ảnh PNG bảng hiện tại.');
  };

  const handleExportCanvasPdf = () => {
    closeAllMenus();
    const canvasEl = (window as any).__CH_VECTOR_CANVAS__ as HTMLCanvasElement | undefined;
    if (!canvasEl) return;
    const w = canvasEl.clientWidth || 1280;
    const h = canvasEl.clientHeight || 720;
    const pdf = new jsPDF({ orientation: w >= h ? 'landscape' : 'portrait', unit: 'px', format: [w, h], hotfixes: ['px_scaling'] });
    pdf.addImage(canvasEl.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h);
    const safeName = (document.title || 'ban_ve_toan_hoc').replace(/[\\/:*?"<>|]+/g, '_').replace(/\s+/g, '_').slice(0, 50);
    pdf.save(`${safeName}.pdf`);
    notify(`Đã xuất PDF "${safeName}.pdf".`);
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
    <div className="h-10 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 px-2.5 flex items-center justify-between gap-2 text-xs text-slate-200 select-none relative z-30">
      <input
        ref={universalFileInputRef}
        type="file"
        multiple
        onChange={handleUniversalFileSelect}
        className="hidden"
      />
      <input
        ref={imageInputRef}
        type="file"
        accept="image/*"
        onChange={handleImageFileUpload}
        className="hidden"
      />

      {/* 1. LEFT CLUSTER: Multi-Board Dropdown + Direct File Rename + Open/Upload + Save */}
      <div className="flex items-center gap-1.5 min-w-0">
        {/* Boards Manager Popover */}
        <div className="relative shrink-0">
          <button
            onClick={() => {
              const next = !showBoardsMenu;
              closeAllMenus();
              setShowBoardsMenu(next);
            }}
            className={`px-2 py-1 rounded-lg font-bold flex items-center gap-1 border transition-colors ${
              showBoardsMenu
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
            title="Quản lý danh sách bảng vẽ & bài giảng"
          >
            <Layers className="w-3.5 h-3.5 text-sky-400" />
            <span>Bảng ({boards.length})</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showBoardsMenu && (
            <div className="absolute left-0 top-9 z-50 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 space-y-1.5">
              <div className="flex items-center justify-between px-1">
                <span className="text-[10px] font-bold uppercase text-slate-400">Danh sách bảng vẽ</span>
                <button
                  onClick={() => {
                    addBoard();
                    setShowBoardsMenu(false);
                  }}
                  className="px-2 py-0.5 rounded bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center gap-1 text-[11px]"
                >
                  <Plus className="w-3 h-3" />
                  <span>Bảng mới</span>
                </button>
              </div>
              <div className="max-h-60 overflow-y-auto space-y-1">
                {boards.map((b) => (
                  <div
                    key={b.id}
                    onClick={() => {
                      switchBoard(b.id);
                      setShowBoardsMenu(false);
                    }}
                    className={`group flex items-center justify-between px-2.5 py-1.5 rounded-lg cursor-pointer border ${
                      b.id === activeBoardId
                        ? 'bg-sky-950/70 border-sky-500/70 text-white font-semibold'
                        : 'bg-slate-800/50 border-slate-800 text-slate-300 hover:bg-slate-800'
                    }`}
                  >
                    <span className="truncate">{b.name}</span>
                    {boards.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteBoard(b.id);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-400 hover:text-rose-400"
                        title="Xóa bảng này"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Inline Editable Board Title */}
        <div className="hidden sm:flex items-center bg-slate-950/90 border border-slate-700/80 rounded-lg px-2 py-1 max-w-[180px] lg:max-w-[230px]">
          <Pencil className="w-3 h-3 text-slate-400 mr-1.5 shrink-0" />
          <input
            type="text"
            value={document.title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-transparent text-slate-100 font-semibold text-xs outline-none w-full truncate"
            title="Nhấn để đặt tên file bảng vẽ"
          />
        </div>

        {/* Mở / Đẩy File (.chdraw, PDF, Ảnh, Ảnh->3D) */}
        <div className="relative shrink-0">
          <button
            onClick={() => {
              const next = !showOpenMenu;
              closeAllMenus();
              setShowOpenMenu(next);
            }}
            className="px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold flex items-center gap-1"
            title="Mở file .chdraw hoặc đẩy PDF / Ảnh lên bảng vẽ"
          >
            <FolderOpen className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Mở / Đẩy File</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showOpenMenu && (
            <div className="absolute left-0 top-9 z-50 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 space-y-1">
              <button
                onClick={() => {
                  closeAllMenus();
                  if (universalFileInputRef.current) {
                    universalFileInputRef.current.accept = '.pdf,application/pdf';
                    universalFileInputRef.current.click();
                  }
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                <div>
                  <div>Đẩy PDF Lên Vẽ Dạy</div>
                  <div className="text-[10px] text-slate-400 font-normal">Mỗi trang PDF thành 1 bảng vẽ</div>
                </div>
              </button>
              <button
                onClick={() => {
                  closeAllMenus();
                  if (universalFileInputRef.current) {
                    universalFileInputRef.current.accept = 'image/*';
                    universalFileInputRef.current.click();
                  }
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold flex items-center gap-2"
              >
                <ImageIcon className="w-4 h-4 text-sky-400 shrink-0" />
                <div>
                  <div>Chèn Ảnh / Đề Bài</div>
                  <div className="text-[10px] text-slate-400 font-normal">Kéo thả hoặc dán ảnh lên để vẽ đè</div>
                </div>
              </button>
              <button
                onClick={() => {
                  closeAllMenus();
                  imageInputRef.current?.click();
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-amber-200 font-semibold flex items-center gap-2"
              >
                <ImagePlus className="w-4 h-4 text-amber-400 shrink-0" />
                <div>
                  <div>Ảnh → Tách Nét & Dựng 3D</div>
                  <div className="text-[10px] text-slate-400 font-normal">AI nhận diện hình từ ảnh chụp</div>
                </div>
              </button>
              <button
                onClick={() => {
                  closeAllMenus();
                  if (universalFileInputRef.current) {
                    universalFileInputRef.current.accept = '.chdraw,.json,application/json';
                    universalFileInputRef.current.click();
                  }
                }}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-emerald-200 font-semibold flex items-center gap-2 border-t border-slate-800 pt-2"
              >
                <Upload className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>Mở File Bản Vẽ (.chdraw)</div>
              </button>
            </div>
          )}
        </div>

        {/* Lưu File (.chdraw, PDF, PNG) */}
        <div className="relative shrink-0">
          <button
            onClick={() => {
              const next = !showSaveMenu;
              closeAllMenus();
              setShowSaveMenu(next);
            }}
            className="px-2 py-1 rounded-lg bg-emerald-950/70 hover:bg-emerald-900/70 text-emerald-200 border border-emerald-700/60 font-semibold flex items-center gap-1"
            title="Lưu bản vẽ về máy (.chdraw, .pdf, .png)"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span className="hidden md:inline">Lưu File</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {showSaveMenu && (
            <div className="absolute left-0 top-9 z-50 w-56 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-1.5 space-y-1">
              <button
                onClick={handleSaveChDraw}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold flex items-center gap-2"
              >
                <Save className="w-4 h-4 text-emerald-400 shrink-0" />
                <div>
                  <div>Lưu Bản Vẽ (.chdraw)</div>
                  <div className="text-[10px] text-slate-400 font-normal">Lưu toàn bộ {boards.length} bảng</div>
                </div>
              </button>
              <button
                onClick={handleExportCanvasPdf}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold flex items-center gap-2"
              >
                <FileText className="w-4 h-4 text-rose-400 shrink-0" />
                <div>Xuất Trang Này Ra PDF</div>
              </button>
              <button
                onClick={handleExportCanvasPng}
                className="w-full text-left px-2.5 py-2 rounded-lg hover:bg-slate-800 text-slate-100 font-semibold flex items-center gap-2"
              >
                <Download className="w-4 h-4 text-sky-400 shrink-0" />
                <div>Tải Ảnh PNG</div>
              </button>
            </div>
          )}
        </div>

        {/* Selected Object Quick Actions */}
        {selectedObj && (
          <div className="hidden xl:flex items-center space-x-1 pl-1.5 border-l border-slate-800 shrink-0">
            <button onClick={handleDuplicate} className="p-1 rounded hover:bg-slate-800 text-slate-300" title="Nhân bản (Ctrl+D)">
              <Copy className="w-3.5 h-3.5" />
            </button>
            <button onClick={() => removeObject(selectedId!)} className="p-1 rounded hover:bg-rose-950 text-rose-400" title="Xóa đối tượng">
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {/* 2. CENTER CLUSTER: Kho Mẫu SGK, Live 360°, Sang 3D, Quay Video */}
      <div className="flex items-center gap-1.5 shrink-0">
        <div className="relative shrink-0" ref={dropdownRef}>
          <button
            onClick={() => {
              const next = !isStampsMenuOpen;
              closeAllMenus();
              setIsStampsMenuOpen(next);
            }}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold border flex items-center space-x-1 transition-all ${
              isStampsMenuOpen
                ? 'bg-primary-600 text-white border-primary-500'
                : 'bg-slate-800 text-slate-100 border-slate-700 hover:bg-slate-700'
            }`}
            title="Thư viện mẫu hình học 2D & khối 3D SGK"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden lg:inline">Mẫu SGK</span>
            <ChevronDown className="w-3 h-3 opacity-70" />
          </button>

          {isStampsMenuOpen && (
            <div className="absolute left-0 top-9 z-50 w-96 max-h-[480px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-2.5 text-xs flex flex-col">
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

        {/* Live 2D | 3D Split Preview Toggle */}
        <button
          onClick={() => setLive3DSplit(!isLive3DSplit)}
          className={`px-2 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 border transition-all whitespace-nowrap shrink-0 ${
            isLive3DSplit
              ? 'bg-sky-600 text-white border-sky-500'
              : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
          }`}
          title="Mở chế độ song song 2D | 3D"
        >
          <Split className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden lg:inline">Xoay 360°</span>
        </button>

        {/* HERO 3D CONVERT BUTTON */}
        <button
          onClick={handleOpen3D}
          className="px-2.5 py-1 rounded-lg bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold text-xs shadow-md flex items-center space-x-1 whitespace-nowrap shrink-0"
          title="Chuyển thẳng hình bạn vẽ sang không gian 3D ngay lập tức"
        >
          <Box className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Sang 3D</span>
        </button>

        {/* Video Lesson Recorder */}
        <LessonRecorderControl
          boardCanvasRef={vectorCanvasProxyRef}
          overlayCanvasRef={emptyOverlayRef}
          lessonTitle={document.title || 'ban_ve_toan_hoc'}
        />
      </div>

      {/* 3. RIGHT CLUSTER: Background & Board Color + Undo/Redo + Clear */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Background Style & Board Color Popover */}
        <div className="relative">
          <button
            onClick={() => {
              const next = !showBgMenu;
              closeAllMenus();
              setShowBgMenu(next);
            }}
            className={`px-2 py-1 rounded-lg font-semibold flex items-center gap-1 border transition-colors ${
              showBgMenu
                ? 'bg-sky-600 text-white border-sky-500'
                : 'bg-slate-800 text-slate-200 border-slate-700 hover:bg-slate-700'
            }`}
            title="Đổi kiểu lưới & màu nền bảng vẽ"
          >
            <Palette className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden xl:inline">Màu bảng</span>
          </button>

          {showBgMenu && (
            <div className="absolute right-0 top-9 z-50 w-64 bg-slate-900 border border-slate-700 rounded-2xl shadow-2xl p-3 space-y-3 text-xs">
              <div>
                <div className="text-[10px] font-bold uppercase text-slate-400 mb-1.5">Kiểu lưới tọa độ</div>
                <div className="grid grid-cols-2 gap-1">
                  {[
                    { id: 'technical', label: 'Lưới kỹ thuật' },
                    { id: 'dotted', label: 'Lưới chấm' },
                    { id: 'plain', label: 'Trơn sạch' },
                    { id: 'dark', label: 'Nền tối' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      onClick={() => setCanvasBackground(opt.id as any)}
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                        canvasBackground === opt.id
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="pt-2 border-t border-slate-800">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[10px] font-bold uppercase text-slate-400">Màu nền bảng</span>
                  {document.boardColor && (
                    <button onClick={() => setBoardColor(undefined)} className="text-[10px] text-sky-400 hover:underline">
                      Mặc định
                    </button>
                  )}
                </div>
                <div className="flex items-center gap-1.5">
                  {BOARD_COLOR_PRESETS.map((preset) => (
                    <button
                      key={preset.hex}
                      onClick={() => setBoardColor(preset.hex)}
                      style={{ backgroundColor: preset.hex }}
                      className={`w-6 h-6 rounded-lg border-2 ${
                        document.boardColor === preset.hex ? 'border-sky-400 scale-110' : 'border-slate-600'
                      }`}
                      title={preset.label}
                    />
                  ))}
                  <input
                    type="color"
                    value={document.boardColor || '#020617'}
                    onChange={(e) => setBoardColor(e.target.value)}
                    className="w-6 h-6 rounded cursor-pointer bg-transparent border-0"
                    title="Chọn màu bảng tùy ý"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        <button
          onClick={undo}
          disabled={undoStack.length === 0}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30"
          title="Hoàn tác (Ctrl+Z)"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={redo}
          disabled={redoStack.length === 0}
          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-300 disabled:opacity-30"
          title="Làm lại (Ctrl+Y)"
        >
          <RotateCw className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={() => {
            if (window.confirm('Xóa sạch toàn bộ nét vẽ trên bảng?')) resetDocument();
          }}
          className="p-1.5 rounded-lg hover:bg-rose-950/60 text-rose-400"
          title="Xóa sạch bảng"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {ioNotice && (
        <div className="absolute right-3 top-11 z-50 px-3 py-1.5 rounded-xl bg-slate-900/95 border border-sky-500/60 text-sky-100 text-xs shadow-xl">
          {ioNotice}
        </div>
      )}
    </div>
  );
};
