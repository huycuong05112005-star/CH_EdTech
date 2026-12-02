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
import { FlyoutToolbar } from './FlyoutToolbar';
import { ThemeToggle } from '../../components/ThemeToggle';
import { AiAssistantDrawer } from './AiAssistantDrawer';
import { ContextualInspector } from '../../components/workspace/ContextualInspector';
import { CommandPalette } from '../../components/workspace/CommandPalette';
import { useDrawingStore } from '../../store/drawingStore';
import { MathCalculatorPanel } from '../../components/workspace/MathCalculatorPanel';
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
} from 'lucide-react';

export const AdvancedWorkspace: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { mode, tool2D, toolStatus, setMode, setTool2D, setToolStatus, exportScene } = useWorkspaceStore();
  const {
    document: drawingDoc,
    setTitle: setDrawingTitle,
    activeTool: activeDrawingTool,
    zoom: drawingZoom,
    snapToGeometry,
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
  const [isPresentationMode, setIsPresentationMode] = useState(false);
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
    <div className="flex flex-col h-screen w-full bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 overflow-hidden font-sans transition-colors">
      {/* 1. Master Top Navigation Bar (Sleek 44px) */}
      <header className="h-11 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between shrink-0 z-20 shadow-xs transition-colors">
        {/* Brand & Document Name */}
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => navigate('/')}
            className="flex items-center space-x-2 text-primary-600 dark:text-primary-400 font-bold text-sm hover:opacity-85 transition-opacity"
          >
            <div className="w-6 h-6 rounded-lg bg-primary-600 flex items-center justify-center text-white shadow-md">
              <Compass className="w-3.5 h-3.5" />
            </div>
            <span className="hidden sm:inline font-bold">CH EdTech</span>
          </button>
          <span className="text-slate-300 dark:text-slate-700">|</span>
          <div className="flex items-center space-x-1.5">
            <input
              type="text"
              value={drawingDoc.title}
              onChange={(e) => setDrawingTitle(e.target.value)}
              className="bg-transparent hover:bg-slate-100 dark:hover:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 focus:ring-1 focus:ring-primary-500 rounded px-1.5 py-0.5 text-xs font-semibold text-slate-700 dark:text-slate-200 border border-transparent focus:border-slate-300 dark:focus:border-slate-700 outline-none max-w-[140px] truncate"
              title="Nhấn để đổi tên tài liệu"
            />
            <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-medium px-1 py-0.2 bg-emerald-50 dark:bg-emerald-950/40 rounded border border-emerald-200 dark:border-emerald-800">
              Đã lưu ✓
            </span>
          </div>
        </div>

        {/* 6 Core Mathematical Drawing & Computation Modes Switcher */}
        <div className="flex items-center space-x-0.5 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800">
          {[
            { id: 'geometry-3d', label: 'Không Gian 3D', icon: Box },
            { id: 'freeform-draw', label: 'Vẽ Tự Do', icon: Paintbrush },
            { id: 'geometry-2d', label: 'Hình 2D', icon: Shapes },
            { id: 'graphing-2d', label: 'Đồ Thị', icon: LineChart },
            { id: 'algebra', label: 'Đại Số & CAS', icon: Binary },
            { id: 'whiteboard', label: 'Bảng Phấn', icon: PenTool },
          ].map((item) => {
            const Icon = item.icon;
            const isActive = mode === item.id || (item.id === 'graphing-2d' && mode === 'graphing-3d');
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.id === 'geometry-3d') {
                    const allObjs = Object.values(drawingDoc.objects);
                    if (allObjs.length > 0) {
                      useWorkspaceStore.getState().setActive3DPreset(null as any);
                      extrudeSelected(4.5);
                    }
                  }
                  setMode(item.id as WorkspaceMode);
                }}
                className={`px-2.5 py-1 rounded-md text-xs font-medium flex items-center space-x-1.5 transition-all ${
                  isActive
                    ? 'bg-primary-600 text-white shadow-xs font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-900'
                }`}
                title={item.label}
              >
                <Icon className="w-3.5 h-3.5" />
                <span className="hidden md:inline">{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Action Bar */}
        <div className="flex items-center space-x-1.5">
          {/* External Dedicated Studios: Soạn Đề A4 & Slide */}
          <button
            onClick={() => navigate('/soan-de')}
            className="hidden lg:flex items-center space-x-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors"
            title="Mở Studio Soạn Đề A4 & Lời Giải SGK"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Soạn Đề A4 ↗</span>
          </button>

          <button
            onClick={() => navigate('/slides')}
            className="hidden xl:flex items-center space-x-1 px-2 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 border border-indigo-300 dark:border-indigo-800 text-xs font-semibold hover:bg-indigo-100 transition-colors"
            title="Mở Studio Soạn Slide Bài Giảng Giảng Dạy"
          >
            <Tv className="w-3.5 h-3.5" />
            <span>Slide ↗</span>
          </button>
          {/* Button: Máy Tính & Công Thức */}
          <button
            onClick={() => setIsCalculatorOpen((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg text-xs font-bold flex items-center space-x-1.5 transition-all ${
              isCalculatorOpen
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800 hover:bg-emerald-100'
            }`}
            title="Mở máy tính khoa học CAS & bảng công thức giải tức thì"
          >
            <Calculator className="w-3.5 h-3.5 text-emerald-500 dark:text-emerald-400" />
            <span className="hidden sm:inline">Máy Tính & CAS</span>
          </button>

          {/* Quick Command Search Button */}
          <button
            onClick={() => setIsCommandPaletteOpen(true)}
            className="hidden md:flex items-center space-x-1.5 px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 border border-slate-200 dark:border-slate-700 text-xs transition-colors"
            title="Mở bảng lệnh nhanh (Ctrl+K)"
          >
            <Search className="w-3.5 h-3.5" />
            <span className="text-[11px]">Lệnh...</span>
            <kbd className="text-[9px] bg-slate-200 dark:bg-slate-700 px-1 py-0.5 rounded font-mono">⌘K</kbd>
          </button>

          {/* AI Assistant Button */}
          <button
            onClick={() => setShowAiDrawer((prev) => !prev)}
            className={`px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-all shadow-xs ${
              showAiDrawer
                ? 'bg-gradient-to-r from-amber-500 to-primary-600 text-white'
                : 'bg-primary-50 dark:bg-slate-800 text-primary-600 dark:text-primary-400 hover:bg-primary-100 dark:hover:bg-slate-700 border border-primary-200 dark:border-slate-700'
            }`}
            title="Mở AI Trợ Lý Toán Học"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">AI Trợ Lý</span>
          </button>

          {/* Teacher Presentation Mode */}
          <button
            onClick={() => setIsPresentationMode((prev) => !prev)}
            className={`p-1.5 rounded-lg text-xs font-bold transition-all ${
              isPresentationMode
                ? 'bg-amber-500 text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-800'
            }`}
            title="Chế độ Giảng Dạy & Trình Chiếu (Màn hình lớn)"
          >
            <Monitor className="w-3.5 h-3.5" />
          </button>

          {/* Export button */}
          <button
            onClick={handleExportJson}
            className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white transition-colors"
            title="Lưu bản dựng (.chmath JSON)"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          {/* Theme Switcher */}
          <ThemeToggle variant="icon" />

          {/* User Account / Login */}
          {user ? (
            <button
              onClick={() => navigate(user.role === 'ROLE_TEACHER' ? '/teacher' : '/student')}
              className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-medium border border-slate-200 dark:border-slate-700 transition-colors flex items-center space-x-1.5"
            >
              <GraduationCap className="w-3.5 h-3.5 text-primary-500" />
              <span>{(user.fullName || user.email || 'Tôi').split(' ')[0]}</span>
            </button>
          ) : (
            <button
              onClick={() => navigate('/login')}
              className="px-2.5 py-1 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-semibold flex items-center space-x-1 shadow-sm transition-colors"
            >
              <LogIn className="w-3.5 h-3.5" />
              <span>Đăng nhập</span>
            </button>
          )}
        </div>
      </header>

      {/* 2. Quick Math Annotation Bar (Available ONLY in 2D Geometry Mode) */}
      {mode === 'geometry-2d' && (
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
      {mode === 'freeform-draw' && <ContextualToolOptions />}

      {/* 3. Main Workspace Body based on Mode */}
      <div className="flex-1 relative overflow-hidden flex">
        {/* If Mode is 2D Geometry: Show Left Flyout Tool Palette */}
        {mode === 'geometry-2d' && (
          <FlyoutToolbar activeTool={tool2D} onSelectTool={setTool2D} />
        )}

        {/* Viewport for active mode */}
        <div className="flex-1 relative h-full">
          {mode === 'freeform-draw' && (
            <div className="relative w-full h-full flex overflow-hidden">
              <ProfessionalToolRail
                onToggleAi={() => setIsAiDrawingAssistantOpen((prev) => !prev)}
                isAiOpen={isAiDrawingAssistantOpen}
              />
              <VectorDrawingCanvas onOpen3D={() => setMode('geometry-3d')} />
              <DockablePropertiesInspector onOpen3DStudio={() => setMode('geometry-3d')} />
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

      {/* 4. Bottom Guided Status Bar */}
      {mode === 'freeform-draw' ? (
        <footer className="h-7 bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-400 shrink-0 select-none">
          <div className="flex items-center space-x-3">
            <div className="flex items-center space-x-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {activeDrawingTool === 'select' && 'Công cụ Chọn / Biến đổi (V)'}
                {activeDrawingTool === 'direct_select' && 'Chỉnh sửa Điểm điều khiển Bézier (A)'}
                {activeDrawingTool === 'pen' && 'Bút vẽ Catmull-Rom (P)'}
                {activeDrawingTool === 'pencil' && 'Bút chì mỹ thuật (P)'}
                {activeDrawingTool === 'brush' && 'Cọ vẽ thư pháp (B)'}
                {activeDrawingTool === 'highlighter' && 'Bút dạ quang (H)'}
                {activeDrawingTool === 'eraser' && 'Tẩy xóa nét vẽ (E)'}
                {activeDrawingTool === 'bezier_pen' && 'Bút vẽ đường cong Bézier Spline'}
                {(activeDrawingTool.startsWith('shape_') || activeDrawingTool.startsWith('geom_')) && 'Hình học tham số & Bắt điểm'}
              </span>
            </div>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-[10px] text-slate-500">
              {snapToGeometry ? 'Bắt điểm: Bật (G)' : 'Bắt điểm: Tắt (G)'}
            </span>
            <span className="text-slate-300 dark:text-slate-700">|</span>
            <span className="text-[10px] text-slate-500">
              Tỉ lệ: {Math.round(drawingZoom * 100)}%
            </span>
          </div>
          <div className="hidden sm:flex items-center space-x-2 text-[10px] text-slate-400 dark:text-slate-500">
            <span>Cuộn chuột: Zoom</span>
            <span>&bull;</span>
            <span>Space + Kéo: Di chuyển khung vẽ</span>
            <span>&bull;</span>
            <span>Shift: Giữ thẳng hàng</span>
            <span>&bull;</span>
            <span>Ctrl+Z: Hoàn tác</span>
          </div>
        </footer>
      ) : mode === 'geometry-2d' && toolStatus ? (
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
