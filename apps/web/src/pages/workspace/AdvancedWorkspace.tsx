import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { GeometryCommand } from '../../lib/api';
import { WorkspaceMode } from './WorkspaceModes';
import { GeometryCanvas2D, PointElement2D, SegmentElement2D, CircleElement2D } from './GeometryCanvas2D';
import { GeometryWorkspace } from './GeometryWorkspace';
import { GraphingCanvas2D } from './GraphingCanvas2D';
import { GraphingCanvas3D } from './GraphingCanvas3D';
import { AlgebraPanel } from './AlgebraPanel';
import { WhiteboardCanvas } from './WhiteboardCanvas';
import { VectorDrawingCanvas } from './VectorDrawingCanvas';
import { ContextualToolOptions } from '../../components/workspace/ContextualToolOptions';
import { ProfessionalToolRail } from '../../components/workspace/ProfessionalToolRail';
import { AiDrawingAssistantSidebar } from '../../components/workspace/AiDrawingAssistantSidebar';
import { DockablePropertiesInspector } from '../../components/workspace/DockablePropertiesInspector';
import { LiveSplit3DPreview } from '../../components/workspace/LiveSplit3DPreview';
import { FlyoutToolbar } from './FlyoutToolbar';
import { ThemeToggle } from '../../components/ThemeToggle';
import { AiAssistantDrawer } from './AiAssistantDrawer';
import { ContextualInspector } from '../../components/workspace/ContextualInspector';
import { CommandPalette } from '../../components/workspace/CommandPalette';
import { useDrawingStore } from '../../store/drawingStore';
import { buildSolidFrom2DEntities } from '../../core/modeling3d/TrueSketchTo3D';
import { MathCalculatorPanel } from '../../components/workspace/MathCalculatorPanel';
import { LessonRecorderControl } from '../../components/workspace/LessonRecorderControl';
import { Parametric3DBuilderModal } from '../../components/workspace/Parametric3DBuilderModal';
import { QuickMathToolsBar } from '../../components/workspace/QuickMathToolsBar';
import { PageDocumentEditor } from './PageDocumentEditor';
import { UnifiedMathematicalDocument, UnifiedDocumentFactory } from '../../core/document/UnifiedDocModel';
import { AiActionPreviewModal } from '../../components/workspace/AiActionPreviewModal';
import { AiScenePlan } from '../../core/ai/AiToolRegistry';
import { Polyhedron } from '@ch-edtech/geometry-core';
import {
  Compass,
  Shapes,
  Box,
  LineChart,
  Binary,
  PenTool,
  Paintbrush,
  LogIn,
  GraduationCap,
  Download,
  Sparkles,
  Search,
  Calculator,
  Monitor,
  FileText,
  Tv,
  ChevronDown,
  Layers,
} from 'lucide-react';

export const AdvancedWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { mode, tool2D, toolStatus, setMode, setTool2D, setToolStatus, exportScene, isTopMenusHidden, toggleTopMenus } = useWorkspaceStore();
  const {
    document: drawingDoc,
    setTitle: setDrawingTitle,
    isLive3DSplit,
    setLive3DSplit,
    activeExtrudedPolyhedron,
    setActiveExtrudedPolyhedron,
    extrudeSelected,
  } = useDrawingStore();

  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [isAiDrawingAssistantOpen, setIsAiDrawingAssistantOpen] = useState(false);
  const [aiCommands, setAiCommands] = useState<GeometryCommand[]>([]);
  const [isInspectorOpen, setIsInspectorOpen] = useState(true);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [is3DBuilderOpen, setIs3DBuilderOpen] = useState(false);
  const [isStudiosMenuOpen, setIsStudiosMenuOpen] = useState(false);
  const [isDashedActive, setIsDashedActive] = useState(false);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  // Unified Mathematical Document Model (v3.0) & AI Plan State
  const [unifiedDoc, setUnifiedDoc] = useState<UnifiedMathematicalDocument>(() =>
    UnifiedDocumentFactory.createDefault('Bản Dựng Toán Học & Soạn Đề CH EdTech')
  );
  const [aiPreviewPlan, setAiPreviewPlan] = useState<AiScenePlan | null>(null);
  const [isAiPreviewModalOpen, setIsAiPreviewModalOpen] = useState(false);

  const handleAcceptAiPlan = (plan: AiScenePlan) => {
    if (plan.targetEnvironment === 'geometry-3d') setMode('geometry-3d');
    else if (plan.targetEnvironment === 'graphing-2d') setMode('graphing-2d');
    else if (plan.targetEnvironment === 'page-document') setMode('page-document');
    else if (plan.targetEnvironment === 'infinite-board') setMode('freeform-draw');

    plan.operations.forEach((op) => {
      if (op.tool === 'create_point') {
        const p = op.params;
        setEntities2D((prev) => ({
          ...prev,
          points: [...prev.points, { id: p.id, label: p.label, x: p.x, y: p.y, color: p.color, type: 'free' }],
        }));
      } else if (op.tool === 'create_segment') {
        const seg = op.params;
        setEntities2D((prev) => ({
          ...prev,
          segments: [
            ...prev.segments,
            { id: `seg_${Date.now()}_${Math.random()}`, label: '', p1Id: seg.p1Id, p2Id: seg.p2Id, color: seg.color, dashed: seg.dashed },
          ],
        }));
      } else if (op.tool === 'create_solid') {
        setMode('geometry-3d');
      } else if (op.tool === 'create_question') {
        setUnifiedDoc((prev) => ({
          ...prev,
          pageDocument: {
            ...prev.pageDocument,
            blocks: [
              ...prev.pageDocument.blocks,
              {
                id: `q_${Date.now()}`,
                type: 'question',
                pageNumber: 1,
                questionNumber: prev.pageDocument.blocks.filter((b) => b.type === 'question').length + 1,
                points: op.params.points || 2.0,
                difficulty: op.params.difficulty || 'application',
                content: op.params.content,
                options: op.params.options,
                correctOptionIndex: op.params.correctOptionIndex,
              },
            ],
          },
        }));
      }
    });

    setIsAiPreviewModalOpen(false);
  };

  const [entities2D, setEntities2D] = useState<{
    points: PointElement2D[];
    segments: SegmentElement2D[];
    circles: CircleElement2D[];
  }>({
    points: [],
    segments: [],
    circles: [],
  });

  const handleEntitiesChange = React.useCallback(
    (ents: { points: PointElement2D[]; segments: SegmentElement2D[]; circles: CircleElement2D[] }) => {
      setEntities2D(ents);
    },
    []
  );

  const handleSelectElement = React.useCallback((id: string | null) => {
    setSelectedElementId(id);
  }, []);

  // Global event listeners for Casio 580VN X toggle & F5/F9 full-canvas focus toggle
  React.useEffect(() => {
    const onToggleCasio = () => setIsCalculatorOpen((prev) => !prev);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F5' || e.key === 'F9') {
        e.preventDefault();
        toggleTopMenus();
      }
    };
    window.addEventListener('ch-toggle-casio', onToggleCasio);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('ch-toggle-casio', onToggleCasio);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [toggleTopMenus]);

  // Support direct URL query parameter or path (e.g. /workspace?mode=geometry-3d or /workspace/3d)
  React.useEffect(() => {
    if (window.location.pathname.includes('/3d')) {
      setMode('geometry-3d');
      return;
    }
    const params = new URLSearchParams(window.location.search);
    const m = params.get('mode');
    if (m && ['freeform-draw', 'geometry-2d', 'geometry-3d', 'graphing-2d', 'graphing-3d', 'algebra', 'whiteboard', 'page-document'].includes(m)) {
      setMode(m as WorkspaceMode);
    }
  }, [setMode]);

  const handleExportJson = () => {
    const scene = exportScene();
    const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ch_edtech_workspace_${Date.now()}.chmath`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-screen w-full bg-slate-50 dark:bg-[#070b14] text-slate-800 dark:text-slate-100 overflow-hidden font-sans transition-colors">
      {/* 1. Sleek Single-Line Top Navigation Bar (collapsible to maximize writing area!) */}
      {!isTopMenusHidden && (
      <header className="h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 px-3 flex items-center justify-between gap-3 shrink-0 z-30 transition-colors">
        {/* Left: Brand & Editable Document Title */}
        <div className="flex items-center gap-2 shrink-0 min-w-0">
          <button
            onClick={() => navigate('/')}
            className="flex items-center gap-2 text-primary-600 dark:text-primary-400 font-bold text-sm hover:opacity-85 transition-opacity whitespace-nowrap shrink-0"
            title="Về trang chủ CH EdTech"
          >
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-primary-500 to-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <Compass className="w-4 h-4" />
            </div>
            <span className="hidden lg:inline font-extrabold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
              CH EdTech
            </span>
          </button>

          <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">/</span>

          <div className="hidden sm:flex items-center gap-1.5 min-w-0">
            <input
              type="text"
              value={drawingDoc.title}
              onChange={(e) => setDrawingTitle(e.target.value)}
              className="bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800/80 focus:bg-white dark:focus:bg-slate-800 focus:ring-1 focus:ring-primary-500 rounded-md px-2 py-1 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-transparent focus:border-slate-300 dark:focus:border-slate-700 outline-none w-24 xl:w-32 truncate"
              title="Nhấn để đổi tên tài liệu"
            />
            <span
              className="w-2 h-2 rounded-full bg-emerald-500 shrink-0"
              title="Tự động lưu cục bộ"
            />
          </div>
        </div>

        {/* Center: Clean Segmented Mode Switcher (Never wraps!) */}
        <nav className="flex items-center gap-0.5 bg-slate-100/90 dark:bg-slate-950/90 p-1 rounded-xl border border-slate-200/80 dark:border-slate-800 shrink-0">
          {[
            { id: 'geometry-3d', label: 'Không Gian 3D', short: '3D', icon: Box },
            { id: 'freeform-draw', label: 'Vẽ & Dựng Hình', short: 'Vẽ', icon: Paintbrush },
            { id: 'geometry-2d', label: 'Hình 2D', short: '2D', icon: Shapes },
            { id: 'graphing-2d', label: 'Đồ Thị', short: 'Đồ Thị', icon: LineChart },
            { id: 'algebra', label: 'CAS & Đại Số', short: 'CAS', icon: Binary },
            { id: 'whiteboard', label: 'Bảng Phấn', short: 'Bảng', icon: PenTool },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = mode === item.id || (item.id === 'graphing-2d' && mode === 'graphing-3d');
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'geometry-3d') {
                    const allObjs = Object.values(drawingDoc.objects);
                    const has2DEntities = entities2D.segments.length > 0 || entities2D.circles.length > 0;
                    if (mode === 'geometry-2d' && has2DEntities) {
                      const solid2D = buildSolidFrom2DEntities(entities2D);
                      if (solid2D) {
                        useWorkspaceStore.getState().setActive3DPreset(null as any);
                        useDrawingStore.getState().setActiveExtrudedPolyhedron(solid2D);
                      }
                    } else if (allObjs.length > 0) {
                      useWorkspaceStore.getState().setActive3DPreset(null as any);
                      extrudeSelected(4.5);
                    } else if (has2DEntities) {
                      const solid2D = buildSolidFrom2DEntities(entities2D);
                      if (solid2D) {
                        useWorkspaceStore.getState().setActive3DPreset(null as any);
                        useDrawingStore.getState().setActiveExtrudedPolyhedron(solid2D);
                      }
                    }
                  }
                  setMode(item.id as WorkspaceMode);
                }}
                className={`px-2 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-sm font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-white/70 dark:hover:bg-slate-800/70'
                }`}
                title={item.label}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden xl:inline">{item.label}</span>
                <span className="hidden sm:inline xl:hidden">{item.short}</span>
              </button>
            );
          })}
        </nav>

        {/* Right: Studios Menu, Calculator, AI Assistant, Account */}
        <div className="flex items-center gap-1 shrink-0">
          {/* Unified Pedagogical Studios Dropdown */}
          <div className="relative">
            <button
              onClick={() => setIsStudiosMenuOpen((v) => !v)}
              className="px-2 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/80 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700 text-xs font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
              title="Mở Studio Soạn Đề A4, Slide Bài Giảng & Bảng Lệnh"
            >
              <Layers className="w-3.5 h-3.5 text-indigo-500" />
              <span className="hidden 2xl:inline">Studio</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {isStudiosMenuOpen && (
              <div
                onMouseLeave={() => setIsStudiosMenuOpen(false)}
                className="absolute right-0 mt-1.5 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl p-1.5 z-50 space-y-0.5"
              >
                <button
                  onClick={() => {
                    setIsStudiosMenuOpen(false);
                    navigate('/soan-de');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 flex items-center gap-2.5"
                >
                  <FileText className="w-4 h-4 text-emerald-500 shrink-0" />
                  <div>
                    <div className="font-semibold">Soạn Đề Thi A4</div>
                    <div className="text-[10px] text-slate-400">Xuất PDF chuẩn in & lời giải</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setIsStudiosMenuOpen(false);
                    navigate('/slides');
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 flex items-center gap-2.5"
                >
                  <Tv className="w-4 h-4 text-indigo-500 shrink-0" />
                  <div>
                    <div className="font-semibold">Slide Bài Giảng</div>
                    <div className="text-[10px] text-slate-400">Trình chiếu tương tác 3D</div>
                  </div>
                </button>
                <button
                  onClick={() => {
                    setIsStudiosMenuOpen(false);
                    setIsCommandPaletteOpen(true);
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between"
                >
                  <span className="flex items-center gap-2.5">
                    <Search className="w-4 h-4 text-sky-500 shrink-0" />
                    <span className="font-semibold">Bảng Lệnh Nhanh</span>
                  </span>
                  <kbd className="text-[10px] bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded font-mono">⌘K</kbd>
                </button>
                <button
                  onClick={() => {
                    setIsStudiosMenuOpen(false);
                    handleExportJson();
                  }}
                  className="w-full text-left px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center gap-2.5"
                >
                  <Download className="w-4 h-4 text-slate-500 shrink-0" />
                  <span className="font-semibold">Tải xuống (.chmath)</span>
                </button>
              </div>
            )}
          </div>

          {/* Persistent Lesson Video Recorder (never drops across tabs/pages) */}
          <LessonRecorderControl lessonTitle={drawingDoc.title} />

          {/* Scientific Calculator Toggle */}
          <button
            onClick={() => setIsCalculatorOpen((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              isCalculatorOpen
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/80 hover:bg-emerald-100 dark:hover:bg-emerald-900/50'
            }`}
            title="Máy tính khoa học CAS & Bảng công thức"
          >
            <Calculator className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">CAS</span>
          </button>

          {/* AI Assistant Toggle */}
          <button
            onClick={() => setShowAiDrawer((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap ${
              showAiDrawer
                ? 'bg-gradient-to-r from-amber-500 to-primary-600 text-white shadow-sm'
                : 'bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 border border-primary-200 dark:border-primary-800/80 hover:bg-primary-100 dark:hover:bg-primary-900/50'
            }`}
            title="AI Trợ Lý Toán Học & Giải Bài Tập"
          >
            <Sparkles className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden md:inline">AI</span>
          </button>

          {/* Presentation / Hide Top Menus Mode */}
          <button
            onClick={toggleTopMenus}
            className={`p-1.5 rounded-lg transition-all hidden sm:flex items-center justify-center ${
              isTopMenusHidden
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
            title="Ẩn thanh menu trên cùng để mở rộng bảng viết (F5 / F9)"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>

          <ThemeToggle variant="icon" />

          {/* User Account / Login */}
          {user ? (
            <button
              onClick={() => navigate(user.role === 'ROLE_TEACHER' ? '/teacher' : user.role === 'ROLE_ADMIN' ? '/admin' : '/student')}
              className="px-2.5 py-1.5 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold border border-slate-200 dark:border-slate-700 transition-colors flex items-center gap-1.5 whitespace-nowrap"
            >
              <GraduationCap className="w-3.5 h-3.5 text-primary-500 shrink-0" />
              <span>{(user.fullName || user.email || 'Tôi').split(' ').slice(-1)[0]}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="px-3 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-sm transition-colors whitespace-nowrap"
            >
              <LogIn className="w-3.5 h-3.5 shrink-0" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>
      </header>
      )}

      {/* Floating Restore Bar when Top Menus are hidden (non-whiteboard views; Whiteboard renders its own inside) */}
      {isTopMenusHidden && mode !== 'whiteboard' && (
        <div className="fixed top-2.5 right-3 z-50 flex items-center gap-1.5">
          <LessonRecorderControl lessonTitle={drawingDoc.title} />
          <button
            onClick={toggleTopMenus}
            className="px-2.5 py-1.5 rounded-xl bg-slate-900/90 hover:bg-slate-800 text-slate-100 border border-slate-700/80 shadow-xl text-xs font-semibold flex items-center gap-1.5 backdrop-blur-md"
            title="Hiện lại thanh công cụ menu trên cùng (F9)"
          >
            <ChevronDown className="w-3.5 h-3.5 text-sky-400" />
            <span>Hiện menu</span>
          </button>
        </div>
      )}

      {/* 2. Quick Math Annotation Bar (Available ONLY in 2D Geometry Mode) */}
      {mode === 'geometry-2d' && !isTopMenusHidden && (
        <QuickMathToolsBar
          onAddRightAngle={() => {}}
          onAddAngleArc={() => {}}
          onAddEqualTicks={() => {}}
          onAddParallelMarks={() => {}}
          onAddAltitude={() => {}}
          onAddMidpoint={() => {}}
          onToggleDashedLine={() => setIsDashedActive((v) => !v)}
          isDashedActive={isDashedActive}
          autoShape={useDrawingStore.getState().autoShape}
          onToggleAutoShape={() => useDrawingStore.getState().setAutoShape(!useDrawingStore.getState().autoShape)}
        />
      )}

      {/* 2.5 Secondary Dynamic Tool Options Strip (Freeform Drawing Mode) */}
      {mode === 'freeform-draw' && !isTopMenusHidden && <ContextualToolOptions />}

      {/* 3. Main Workspace Body based on Mode */}
      <div className="flex-1 relative overflow-hidden flex">
        {/* If Mode is 2D Geometry: Show Left Flyout Tool Palette */}
        {mode === 'geometry-2d' && (
          <FlyoutToolbar activeTool={tool2D} onSelectTool={setTool2D} />
        )}

        {/* Viewport for active mode */}
        <div id="ch-workspace-viewport" className="flex-1 relative h-full">
          {mode === 'freeform-draw' && (
            <div className="relative w-full h-full flex overflow-hidden">
              <ProfessionalToolRail
                onToggleAi={() => setIsAiDrawingAssistantOpen((prev) => !prev)}
                isAiOpen={isAiDrawingAssistantOpen}
              />
              <div className="flex-1 relative h-full min-w-0">
                <VectorDrawingCanvas onOpen3D={() => setMode('geometry-3d')} />
              </div>
              {isLive3DSplit && (
                <LiveSplit3DPreview
                  onExpand3D={() => {
                    useWorkspaceStore.getState().setActive3DPreset(null as any);
                    extrudeSelected(4.5);
                    setMode('geometry-3d');
                  }}
                  onClose={() => setLive3DSplit(false)}
                />
              )}
              {!isLive3DSplit && (
                <DockablePropertiesInspector onOpen3DStudio={() => setMode('geometry-3d')} />
              )}
              <AiDrawingAssistantSidebar
                isOpen={isAiDrawingAssistantOpen}
                onClose={() => setIsAiDrawingAssistantOpen(false)}
                onOpen3D={() => setMode('geometry-3d')}
              />
            </div>
          )}

          {mode === 'geometry-2d' && (
            <GeometryCanvas2D
              tool={tool2D}
              selectedId={selectedElementId}
              onSelectElement={handleSelectElement}
              onStatusChange={setToolStatus}
              externalCommands={aiCommands}
              onEntitiesChange={handleEntitiesChange}
            />
          )}

          {mode === 'geometry-3d' && (
            <GeometryWorkspace isEmbedded={true} />
          )}

          {mode === 'graphing-2d' && <GraphingCanvas2D />}

          {mode === 'graphing-3d' && <GraphingCanvas3D />}

          {mode === 'page-document' && (
            <PageDocumentEditor
              document={unifiedDoc}
              onUpdateDocument={setUnifiedDoc}
              onOpenAiAssistant={() => setShowAiDrawer(true)}
              onSwitchTo3D={() => setMode('geometry-3d')}
              onSwitchToBoard={() => setMode('freeform-draw')}
            />
          )}

          {mode === 'algebra' && <AlgebraPanel />}

          {mode === 'whiteboard' && <WhiteboardCanvas />}
        </div>

        {/* Contextual Inspector (Right side for 2D Geometry) */}
        {mode === 'geometry-2d' && (
          <ContextualInspector
            isOpen={isInspectorOpen}
            onToggle={() => setIsInspectorOpen((prev) => !prev)}
            selectedId={selectedElementId}
            points={entities2D.points}
            segments={entities2D.segments}
            circles={entities2D.circles}
            onUpdatePoint={(id, updates) => {
              setEntities2D((prev) => ({
                ...prev,
                points: prev.points.map((p) => (p.id === id ? { ...p, ...updates } : p)),
              }));
            }}
            onUpdateCircle={(id, updates) => {
              setEntities2D((prev) => ({
                ...prev,
                circles: prev.circles.map((c) => (c.id === id ? { ...c, ...updates } : c)),
              }));
            }}
            onDeleteElement={(id) => {
              setSelectedElementId(null);
              setEntities2D((prev) => ({
                points: prev.points.filter((p) => p.id !== id),
                segments: prev.segments.filter((s) => s.p1Id !== id && s.p2Id !== id && s.id !== id),
                circles: prev.circles.filter((c) => c.centerId !== id && c.id !== id),
              }));
            }}
          />
        )}

        {/* AI Assistant Drawer */}
        <AiAssistantDrawer
          isOpen={showAiDrawer}
          onClose={() => setShowAiDrawer(false)}
          onApplyCommands={(cmds) => {
            setMode('geometry-2d');
            setAiCommands(cmds);
          }}
          onPlanGenerated={(plan) => {
            setAiPreviewPlan(plan);
            setIsAiPreviewModalOpen(true);
          }}
        />
      </div>

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onExecuteCommand={(cmd) => {
          const matchPoint = cmd.match(/^([A-Za-z])\s*=\s*\(\s*(-?\d+\.?\d*)\s*,\s*(-?\d+\.?\d*)\s*\)$/);
          if (matchPoint) {
            const label = matchPoint[1];
            const x = parseFloat(matchPoint[2]);
            const y = parseFloat(matchPoint[3]);
            setAiCommands([
              { action: 'CREATE_POINT', id: `p_${label}_${Date.now()}`, label, params: { x, y } },
            ]);
            setMode('geometry-2d');
          }
        }}
      />

      {/* 4. Bottom Guided Status Bar (Only for geometry-2d) */}
      {mode === 'geometry-2d' && toolStatus ? (
        <footer className="h-7 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 shrink-0 transition-colors">
          <div className="flex items-center space-x-2">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="font-medium">{toolStatus}</span>
          </div>
          <div className="text-[10px] text-slate-400 dark:text-slate-500">
            Cuộn chuột để Phóng to/Thu nhỏ &bull; Kéo chuột phải để Pan
          </div>
        </footer>
      ) : null}

      {/* 3D Parametric Builder Modal */}
      <Parametric3DBuilderModal
        isOpen={is3DBuilderOpen}
        onClose={() => setIs3DBuilderOpen(false)}
        onSolidCreated={(solid: Polyhedron) => {
          setActiveExtrudedPolyhedron(solid);
          setMode('geometry-3d');
        }}
      />

      {/* Integrated Live Calculator & Geometry Formulas Panel */}
      <MathCalculatorPanel
        isOpen={isCalculatorOpen}
        onClose={() => setIsCalculatorOpen(false)}
        activePolyhedron={activeExtrudedPolyhedron}
      />

      {/* AI Action Preview & Transaction Confirmation Modal */}
      <AiActionPreviewModal
        isOpen={isAiPreviewModalOpen}
        onClose={() => setIsAiPreviewModalOpen(false)}
        plan={aiPreviewPlan}
        onAcceptPlan={handleAcceptAiPlan}
        onRejectPlan={() => {
          setIsAiPreviewModalOpen(false);
          setAiPreviewPlan(null);
        }}
      />
    </div>
  );
};
