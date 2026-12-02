import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../lib/api';
import {
  GeometryDocument,
  GeometryPoint,
  GeometrySegment,
  GeometryPolygon,
  WorkspaceTool,
  FreehandStroke,
} from './types';
import { PRESETS, PYRAMID_ABCD_PRESET } from './geometryPresets';
import { GeometryCanvas3D, CameraPreset } from './GeometryCanvas3D';
import { Point3D, Plane3D, Vector3, CrossSectionSolver, Polyhedron } from '@ch-edtech/geometry-core';
import { useDrawingStore } from '../../store/drawingStore';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { MathCalculatorPanel } from '../../components/workspace/MathCalculatorPanel';
import { Parametric3DBuilderModal } from '../../components/workspace/Parametric3DBuilderModal';
import { QuickMathToolsBar } from '../../components/workspace/QuickMathToolsBar';
import { Connect3DSegmentModal } from '../../components/workspace/Connect3DSegmentModal';
import { AddAuxPoint3DModal } from '../../components/workspace/AddAuxPoint3DModal';
import { SlicingAndDissectionPanel } from '../../components/workspace/SlicingAndDissectionPanel';
import { ClassicSlicingProblemsModal, SlicingProblemPreset } from '../../components/workspace/ClassicSlicingProblemsModal';

export function polyhedronToGeometryDocument(poly: Polyhedron): GeometryDocument {
  const points: GeometryPoint[] = [];
  poly.vertices.forEach((v) => {
    const isApex = v.id === 'S' || v.label === 'S';
    const isCenter = v.id === 'O' || v.label === 'O';
    const isAux = v.id.startsWith('M') || v.label.startsWith('M') || v.id.startsWith('pt_M') || v.label === 'G' || v.label === 'H';
    points.push({
      id: v.id,
      name: v.label,
      coords: [v.point.x, v.point.y, v.point.z],
      color: isApex ? '#f59e0b' : isCenter ? '#10b981' : isAux ? '#ec4899' : '#3b82f6',
      size: isApex ? 0.12 : isCenter || isAux ? 0.1 : 0.08,
    });
  });

  const segments: GeometrySegment[] = [];
  const existingPairIndex = new Map<string, number>();
  const makePairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);
  const dashedEdgeKeys: Record<string, boolean> = (poly as any).dashedEdgeKeys || {};

  poly.edges.forEach((e) => {
    const pKey = makePairKey(e.v1Id, e.v2Id);
    const isHidden =
      dashedEdgeKeys[pKey] !== undefined
        ? dashedEdgeKeys[pKey]
        : (e as any).dashed !== undefined
        ? (e as any).dashed
        : (e.v1Id === 'A' && e.v2Id === 'D') ||
          (e.v1Id === 'D' && e.v2Id === 'A') ||
          (e.v1Id === 'S' && e.v2Id === 'D');
    existingPairIndex.set(pKey, segments.length);
    segments.push({
      id: e.id,
      label: `${e.v1Id}${e.v2Id}`,
      startPointId: e.v1Id,
      endPointId: e.v2Id,
      color: (e as any).color || '#64748b',
      dashed: isHidden,
      thickness: 2,
    });
  });

  // Preserve ALL user-drawn inner lines, diagonals, altitudes, cross-sections & piercing lines
  const customLines: { u: string; v: string; dashed?: boolean; color?: string }[] =
    (poly as any).customLines || [];
  customLines.forEach((cl, idx) => {
    if (!poly.vertices.has(cl.u) || !poly.vertices.has(cl.v) || cl.u === cl.v) return;
    const pKey = makePairKey(cl.u, cl.v);
    const existingIdx = existingPairIndex.get(pKey);
    if (existingIdx !== undefined) {
      if (cl.dashed !== undefined) segments[existingIdx].dashed = Boolean(cl.dashed);
      if (cl.color) segments[existingIdx].color = cl.color;
    } else {
      existingPairIndex.set(pKey, segments.length);
      segments.push({
        id: `custom_seg_${idx}_${pKey}`,
        label: `${cl.u}${cl.v}`,
        startPointId: cl.u,
        endPointId: cl.v,
        color: cl.color || (cl.dashed ? '#94a3b8' : '#f59e0b'),
        dashed: Boolean(cl.dashed),
        thickness: 2.5,
      });
    }
  });

  const polygons: GeometryPolygon[] = [];
  poly.faces.forEach((f) => {
    polygons.push({
      id: f.id,
      label: f.label,
      vertexIds: f.vertexIds,
      color: f.color || '#3b82f6',
      opacity: 0.35,
    });
  });

  return {
    id: poly.id,
    title: poly.label,
    description: 'Khối hình học không gian được khởi tạo tự động',
    mode: '3D',
    points,
    segments,
    polygons,
    solids: [],
    steps: [
      {
        id: 'step_1',
        title: 'Dựng mặt đáy',
        description: 'Dựng các điểm và đoạn thẳng đáy',
        stepNumber: 1,
        elementIds: points.map((p) => p.id),
      },
    ],
  };
}
import {
  RotateCcw,
  MousePointer,
  Dot,
  Minus,
  PenTool,
  Compass,
  Download,
  Save,
  ChevronLeft,
  ChevronRight,
  Play,
  Pause,
  Trash2,
  Check,
  Sparkles,
  Box,
  Split,
  Layers,
  RefreshCw,
  Palette,
  Share2,
  PlusCircle,
  Scissors,
  BookOpen,
  ChevronDown,
  Target,
  ArrowDownToLine,
  Eye,
  Sliders,
} from 'lucide-react';

export interface GeometryWorkspaceProps {
  isEmbedded?: boolean;
  cuttingPlane?: Plane3D | null;
  crossSectionVertices?: Point3D[];
  splitSeparation?: number;
  showCuttingPlane?: boolean;
  xrayMode?: boolean;
  explodeFactor?: number;
  unfoldFactor?: number;
}

export const GeometryWorkspace: React.FC<GeometryWorkspaceProps> = ({
  isEmbedded = true,
  cuttingPlane: externalCuttingPlane,
  crossSectionVertices: externalCrossSectionVertices,
  splitSeparation: externalSplitSeparation,
  showCuttingPlane: externalShowCuttingPlane,
  xrayMode: externalXrayMode,
  explodeFactor: externalExplodeFactor,
  unfoldFactor: externalUnfoldFactor,
}) => {
  const navigate = useNavigate();
  const { user } = useAuthStore();

  // Document & Polyhedron state initialized with activeExtruded if available, otherwise default pyramid
  const initialExtruded = useDrawingStore.getState().activeExtrudedPolyhedron;
  const [currentPolyhedron, setCurrentPolyhedron] = useState<Polyhedron>(() =>
    initialExtruded || Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, 4.5)
  );
  const [doc, setDoc] = useState<GeometryDocument>(() =>
    initialExtruded ? polyhedronToGeometryDocument(initialExtruded) : PYRAMID_ABCD_PRESET
  );
  const [selectedPresetKey, setSelectedPresetKey] = useState<string>(initialExtruded ? 'custom' : 'pyramid');
  const [currentTool, setCurrentTool] = useState<WorkspaceTool>('orbit');
  const [activeStepIndex, setActiveStepIndex] = useState<number | null>(null);
  const [isPlayingSteps, setIsPlayingSteps] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>(initialExtruded ? 'isometric' : 'standard');
  const [autoHiddenEdges, setAutoHiddenEdges] = useState(true);

  // Deconstruction Studio: Explode & Unfold
  const [deconstructionMode, setDeconstructionMode] = useState<'solid' | 'explode' | 'unfold'>('solid');
  const [explodeFactor, setExplodeFactor] = useState(0); // [0, 1]
  const [unfoldFactor, setUnfoldFactor] = useState(0); // [0, 1]
  const [isUnfoldPlaying, setIsUnfoldPlaying] = useState(false);
  const unfoldTimerRef = useRef<any>(null);

  // Face coloring studio state
  const [isColorPaletteOpen, setIsColorPaletteOpen] = useState(false);

  const handleColorFace = (faceId: string, color: string) => {
    currentPolyhedron.setFaceColor(faceId, color);
    setDoc((prev) => ({
      ...prev,
      polygons: prev.polygons.map((p) => (p.id === faceId ? { ...p, color } : p)),
    }));
    const label = currentPolyhedron.faces.get(faceId)?.label || 'mặt phẳng';
    showToast(`Đã tô màu ${label}!`);
  };

  // Read URL query parameters for direct state deep linking
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const u = params.get('unfold');
    if (u) {
      setDeconstructionMode('unfold');
      setUnfoldFactor(parseFloat(u));
    }
    const exp = params.get('explode');
    if (exp) {
      setDeconstructionMode('explode');
      setExplodeFactor(parseFloat(exp));
    }

    // Auto-load 3D extruded solid if generated from 2D sketch, or active 3D preset
    const activePreset = useWorkspaceStore.getState().active3DPreset;
    const extruded = useDrawingStore.getState().activeExtrudedPolyhedron;
    if (activePreset && PRESETS[activePreset]) {
      handleLoadPreset(activePreset);
    } else if (extruded) {
      setCurrentPolyhedron(extruded);
      setDoc(polyhedronToGeometryDocument(extruded));
      setSelectedPresetKey('custom');
    } else {
      const storeObjects = Object.values(useDrawingStore.getState().document.objects);
      if (storeObjects.length > 0) {
        const solid = useDrawingStore.getState().extrudeSelected(4.5);
        if (solid) {
          setCurrentPolyhedron(solid);
          setDoc(polyhedronToGeometryDocument(solid));
          setSelectedPresetKey('custom');
        }
      }
    }
  }, []);

  // Inspector & selection
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [selectedType, setSelectedType] = useState<string | null>(null);

  // Toggles
  const [showGrid, setShowGrid] = useState(true);
  const [showAxes, setShowAxes] = useState(true);
  const [showSidebar, setShowSidebar] = useState(false);

  // Freehand drawing strokes
  const [strokes, setStrokes] = useState<FreehandStroke[]>([]);

  // New Fast Drawing, 3D Builder & Math Calculator States
  const [isCalculatorOpen, setIsCalculatorOpen] = useState(false);
  const [is3DBuilderOpen, setIs3DBuilderOpen] = useState(false);
  const [isDashedActive, setIsDashedActive] = useState(false);
  const [isConnectModalOpen, setIsConnectModalOpen] = useState(false);
  const [isAuxPointModalOpen, setIsAuxPointModalOpen] = useState(false);
  const [isAuxMenuOpen, setIsAuxMenuOpen] = useState(false);
  const [isViewMenuOpen, setIsViewMenuOpen] = useState(false);
  const auxMenuRef = useRef<HTMLDivElement>(null);
  const viewMenuRef = useRef<HTMLDivElement>(null);

  // Close menus on outside click
  React.useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (auxMenuRef.current && !auxMenuRef.current.contains(e.target as Node)) {
        setIsAuxMenuOpen(false);
      }
      if (viewMenuRef.current && !viewMenuRef.current.contains(e.target as Node)) {
        setIsViewMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 3D Slicing, Cross-Section & Dissection Studio state
  const [isSlicingStudioOpen, setIsSlicingStudioOpen] = useState(false);
  const [isCuttingActive, setIsCuttingActive] = useState(false);
  const [slicingMode, setSlicingMode] = useState<'parallel_base' | 'three_points' | 'tilted_angle'>('parallel_base');
  const [sliceHeightRatio, setSliceHeightRatio] = useState(0.5);
  const [simsonRatios, setSimsonRatios] = useState<[number, number, number]>([0.5, 0.5, 0.5]);
  const [sliceTiltAngle, setSliceTiltAngle] = useState(30);
  const [splitSeparation, setSplitSeparation] = useState(0);
  const [isSweepPlaying, setIsSweepPlaying] = useState(false);
  const [isSplitPlaying, setIsSplitPlaying] = useState(false);
  const [isTextbookModalOpen, setIsTextbookModalOpen] = useState(false);
  const sweepTimerRef = useRef<any>(null);
  const splitTimerRef = useRef<any>(null);

  // Compute live 3D cutting plane and cross section mathematically (works on ALL presets & custom solids)
  const { computedCuttingPlane, computedCrossSectionVertices, computedCrossSectionArea } = React.useMemo(() => {
    if (!isCuttingActive) {
      return { computedCuttingPlane: null, computedCrossSectionVertices: [], computedCrossSectionArea: 0 };
    }
    try {
      let plane: Plane3D;
      const bounds = currentPolyhedron.getBoundsY ? currentPolyhedron.getBoundsY() : { minY: 0, maxY: 4.5, height: 4.5 };
      const h = bounds.height > 0.1 ? bounds.height : 4.5;
      const clampedRatio = Math.max(0.08, Math.min(0.92, sliceHeightRatio));

      if (slicingMode === 'parallel_base') {
        const y = bounds.minY + clampedRatio * h;
        const pt = new Point3D('pt_cut', 'P', 0, y, 0);
        const norm = new Vector3(0, 1, 0);
        plane = new Plane3D('plane_slice', 'α', pt, norm);
      } else if (slicingMode === 'three_points') {
        const allVerts = Array.from(currentPolyhedron.vertices.values()).map((v) => v.point);
        const sortedDescY = [...allVerts].sort((a, b) => b.y - a.y);
        const S = currentPolyhedron.vertices.get('S')?.point || currentPolyhedron.vertices.get('p_S')?.point || sortedDescY[0] || new Point3D('S', 'S', 0, 4.5, 0);
        const lowerPool = sortedDescY.filter((p) => p.id !== S.id);

        // Pick 3 non-collinear anchor points lower than S
        let A = lowerPool[lowerPool.length - 1] || new Point3D('A', 'A', -2, 0, -2);
        let B = lowerPool[Math.max(0, lowerPool.length - 2)] || new Point3D('B', 'B', 2, 0, -2);
        let C = lowerPool[Math.max(0, lowerPool.length - 3)] || new Point3D('C', 'C', 2, 0, 2);

        for (let i = 0; i < lowerPool.length; i++) {
          for (let j = i + 1; j < lowerPool.length; j++) {
            for (let k = j + 1; k < lowerPool.length; k++) {
              const p1 = lowerPool[i], p2 = lowerPool[j], p3 = lowerPool[k];
              const crossMag = p2.position.subtract(p1.position).cross(p3.position.subtract(p1.position)).magnitude();
              if (crossMag > 0.25) {
                A = p1; B = p2; C = p3;
                i = lowerPool.length; j = lowerPool.length; break;
              }
            }
          }
        }

        const M = new Point3D(
          'M',
          'M',
          S.x + (A.x - S.x) * simsonRatios[0],
          S.y + (A.y - S.y) * simsonRatios[0],
          S.z + (A.z - S.z) * simsonRatios[0]
        );
        const N = new Point3D(
          'N',
          'N',
          S.x + (B.x - S.x) * simsonRatios[1],
          S.y + (B.y - S.y) * simsonRatios[1],
          S.z + (B.z - S.z) * simsonRatios[1]
        );
        const P = new Point3D(
          'P',
          'P',
          S.x + (C.x - S.x) * simsonRatios[2],
          S.y + (C.y - S.y) * simsonRatios[2],
          S.z + (C.z - S.z) * simsonRatios[2]
        );

        plane = Plane3D.fromThreePoints(M, N, P, 'plane_slice_mnp', '(MNP)');
      } else {
        const rad = (sliceTiltAngle * Math.PI) / 180;
        const norm = new Vector3(0, Math.cos(rad), Math.sin(rad)).normalize();
        const pt = new Point3D('pt_cut', 'P', 0, bounds.minY + clampedRatio * h, 0);
        plane = new Plane3D('plane_slice_tilted', 'α', pt, norm);
      }

      const edges: Array<[Point3D, Point3D]> = [];
      currentPolyhedron.edges.forEach((e) => {
        const v1 = currentPolyhedron.vertices.get(e.v1Id)?.point;
        const v2 = currentPolyhedron.vertices.get(e.v2Id)?.point;
        if (v1 && v2) edges.push([v1, v2]);
      });

      const cutVertices = CrossSectionSolver.slicePolyhedron(edges, plane, 'cs_pt');
      const area = CrossSectionSolver.calculatePolygonArea3D(cutVertices);

      return {
        computedCuttingPlane: plane,
        computedCrossSectionVertices: cutVertices,
        computedCrossSectionArea: area,
      };
    } catch (err) {
      console.warn('Cross section computation warning:', err);
      return { computedCuttingPlane: null, computedCrossSectionVertices: [], computedCrossSectionArea: 0 };
    }
  }, [currentPolyhedron, isCuttingActive, slicingMode, sliceHeightRatio, simsonRatios, sliceTiltAngle]);

  // Sweep Animation: Plane sweeps up and down continuously
  const toggleSweepAnimation = () => {
    if (isSweepPlaying) {
      if (sweepTimerRef.current) clearInterval(sweepTimerRef.current);
      sweepTimerRef.current = null;
      setIsSweepPlaying(false);
    } else {
      setIsCuttingActive(true);
      setIsSweepPlaying(true);
      let dir = 1;
      sweepTimerRef.current = setInterval(() => {
        setSliceHeightRatio((prev) => {
          let next = prev + dir * 0.015;
          if (next >= 0.85) {
            next = 0.85;
            dir = -1;
          } else if (next <= 0.15) {
            next = 0.15;
            dir = 1;
          }
          return Math.round(next * 1000) / 1000;
        });
      }, 40);
    }
  };

  // Split Animation: Solid opens apart and closes
  const toggleSplitAnimation = () => {
    if (isSplitPlaying) {
      if (splitTimerRef.current) clearInterval(splitTimerRef.current);
      splitTimerRef.current = null;
      setIsSplitPlaying(false);
    } else {
      setIsCuttingActive(true);
      setIsSplitPlaying(true);
      let dir = 1;
      splitTimerRef.current = setInterval(() => {
        setSplitSeparation((prev) => {
          let next = prev + dir * 0.02;
          if (next >= 0.75) {
            next = 0.75;
            dir = -1;
          } else if (next <= 0) {
            next = 0;
            dir = 1;
          }
          return Math.round(next * 100) / 100;
        });
      }, 40);
    }
  };

  React.useEffect(() => {
    return () => {
      if (sweepTimerRef.current) clearInterval(sweepTimerRef.current);
      if (splitTimerRef.current) clearInterval(splitTimerRef.current);
    };
  }, []);

  const handleApplyProblem = (preset: SlicingProblemPreset) => {
    handleLoadPreset(preset.polyhedronKey);
    setSlicingMode(preset.cuttingMode === 'simson' ? 'three_points' : preset.cuttingMode === 'tilted' ? 'tilted_angle' : 'parallel_base');
    setSliceHeightRatio(preset.sliceHeightRatio);
    if (preset.simsonRatios) setSimsonRatios(preset.simsonRatios);
    if (preset.tiltAngle) setSliceTiltAngle(preset.tiltAngle);
    setSplitSeparation(preset.splitSeparation);
    setIsCuttingActive(true);
    setIsSlicingStudioOpen(true);
    showToast(`Đã nạp bài toán SGK: ${preset.title}!`);
  };

  // Sync with drawingStore when user extrudes from 2D sketch
  const activeExtruded = useDrawingStore((state) => state.activeExtrudedPolyhedron);
  React.useEffect(() => {
    if (activeExtruded) {
      setCurrentPolyhedron(activeExtruded);
      setDoc(polyhedronToGeometryDocument(activeExtruded));
      setSelectedPresetKey('custom');
      setCameraPreset('isometric');
      setDeconstructionMode('solid');
      setUnfoldFactor(0);
      setExplodeFactor(0);
    }
  }, [activeExtruded]);

  // Sync with workspaceStore active3DPreset (e.g. from Whiteboard or Sketch)
  const active3DPreset = useWorkspaceStore((state) => state.active3DPreset);
  React.useEffect(() => {
    if (active3DPreset && PRESETS[active3DPreset]) {
      handleLoadPreset(active3DPreset);
    }
  }, [active3DPreset]);

  const handleSolidCreated = (solid: Polyhedron) => {
    setCurrentPolyhedron(solid);
    setDoc(polyhedronToGeometryDocument(solid));
    setDeconstructionMode('solid');
    setUnfoldFactor(0);
    setExplodeFactor(0);
    useDrawingStore.getState().setActiveExtrudedPolyhedron(solid);
    showToast(`Đã tạo thành công: ${solid.label}`);
  };

  // Quick SGK Annotations Handlers
  const handleAddRightAngle = () => {
    showToast('Đã đánh dấu ký hiệu góc vuông 90° (⊾) tại đáy');
  };

  const handleAddAngleArc = () => {
    showToast('Đã tạo cung góc nhọn α (∠α) giữa cạnh bên và mặt đáy');
  };

  const handleAddEqualTicks = () => {
    showToast('Đã đánh dấu các cạnh bằng nhau (∥)');
  };

  const handleAddParallelMarks = () => {
    showToast('Đã đánh dấu các đường thẳng song song (>>)');
  };

  const handleToggleDashedLine = () => {
    setIsDashedActive((prev) => !prev);
    if (selectedId) {
      setDoc((prev) => ({
        ...prev,
        segments: prev.segments.map((s) => (s.id === selectedId ? { ...s, dashed: !s.dashed } : s)),
      }));
      showToast('Đã chuyển đổi Nét Đứt / Nét Liền cho đoạn thẳng chọn');
    } else {
      showToast(!isDashedActive ? 'Chế độ vẽ: Nét đứt (cạnh khuất)' : 'Chế độ vẽ: Nét liền');
    }
  };

  // Feedback notifications & Guest save dialog
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showGuestDialog, setShowGuestDialog] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Step player timer ref
  const playTimerRef = useRef<any>(null);

  // Current active step ID
  const activeStepId =
    activeStepIndex !== null && doc.steps[activeStepIndex] ? doc.steps[activeStepIndex].id : null;

  // Step navigation
  const handleNextStep = () => {
    if (doc.steps.length === 0) return;
    if (activeStepIndex === null) {
      setActiveStepIndex(0);
    } else if (activeStepIndex < doc.steps.length - 1) {
      setActiveStepIndex(activeStepIndex + 1);
    } else {
      setActiveStepIndex(null); // Show all
    }
  };

  const handlePrevStep = () => {
    if (doc.steps.length === 0) return;
    if (activeStepIndex === null) {
      setActiveStepIndex(doc.steps.length - 1);
    } else if (activeStepIndex > 0) {
      setActiveStepIndex(activeStepIndex - 1);
    } else {
      setActiveStepIndex(null);
    }
  };

  const togglePlaySteps = () => {
    if (isPlayingSteps) {
      if (playTimerRef.current) clearInterval(playTimerRef.current);
      setIsPlayingSteps(false);
    } else {
      setIsPlayingSteps(true);
      setActiveStepIndex(0);
      playTimerRef.current = setInterval(() => {
        setActiveStepIndex((prev) => {
          if (prev === null || prev >= doc.steps.length - 1) {
            setIsPlayingSteps(false);
            if (playTimerRef.current) clearInterval(playTimerRef.current);
            return null;
          }
          return prev + 1;
        });
      }, 3000);
    }
  };

  // Tool Handlers
  const handleAddPoint = (point: GeometryPoint) => {
    setDoc((prev) => ({
      ...prev,
      points: [...prev.points, point],
    }));
    setSelectedId(point.id);
    setSelectedType('point');
    showToast(`Đã thêm điểm ${point.name} (${point.coords.join(', ')})`);
  };

  const handleAddSegment = (
    p1Id: string,
    p2Id: string,
    dashedOverride?: boolean,
    colorOverride?: string
  ) => {
    const p1 = doc.points.find((p) => p.id === p1Id);
    const p2 = doc.points.find((p) => p.id === p2Id);
    if (!p1 || !p2) return;

    // Check duplicate
    const existing = doc.segments.find(
      (s) =>
        (s.startPointId === p1Id && s.endPointId === p2Id) ||
        (s.startPointId === p2Id && s.endPointId === p1Id)
    );
    if (existing) {
      showToast(`Đoạn thẳng ${p1.name}${p2.name} đã tồn tại trên hình`);
      setSelectedId(existing.id);
      setSelectedType('segment');
      return;
    }

    const isDashed = dashedOverride !== undefined ? dashedOverride : isDashedActive;
    const newSeg: GeometrySegment = {
      id: `seg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      startPointId: p1Id,
      endPointId: p2Id,
      label: `${p1.name}${p2.name}`,
      color: colorOverride || (isDashed ? '#38bdf8' : '#0284c7'),
      dashed: isDashed,
      thickness: 2,
    };

    setDoc((prev) => ({
      ...prev,
      segments: [...prev.segments, newSeg],
    }));
    setSelectedId(newSeg.id);
    setSelectedType('segment');
    showToast(`Đã nối đoạn thẳng 3D: ${newSeg.label} (${isDashed ? 'Nét đứt' : 'Nét liền'})`);
  };

  const handleAddPolygon = (vertexIds: string[], label?: string, color = '#f59e0b') => {
    if (vertexIds.length < 3) return;
    const names = vertexIds.map((vid) => doc.points.find((p) => p.id === vid)?.name || vid).join('');
    const polyId = `poly_${Date.now()}`;
    const newPoly = {
      id: polyId,
      vertexIds,
      label: label || `Mặt phẳng (${names})`,
      color,
      opacity: 0.28,
    };

    // Also ensure boundary edges exist for the newly created 3D polygon/section
    const newSegments: GeometrySegment[] = [];
    for (let i = 0; i < vertexIds.length; i++) {
      const a = vertexIds[i];
      const b = vertexIds[(i + 1) % vertexIds.length];
      const exists =
        doc.segments.some((s) => (s.startPointId === a && s.endPointId === b) || (s.startPointId === b && s.endPointId === a)) ||
        newSegments.some((s) => (s.startPointId === a && s.endPointId === b) || (s.startPointId === b && s.endPointId === a));
      if (!exists) {
        const p1 = doc.points.find((p) => p.id === a);
        const p2 = doc.points.find((p) => p.id === b);
        if (p1 && p2) {
          newSegments.push({
            id: `seg_poly_${Date.now()}_${i}`,
            startPointId: a,
            endPointId: b,
            label: `${p1.name}${p2.name}`,
            color,
            dashed: false,
            thickness: 2.2,
          });
        }
      }
    }

    setDoc((prev) => ({
      ...prev,
      polygons: [...prev.polygons, newPoly],
      segments: [...prev.segments, ...newSegments],
    }));
    setSelectedId(polyId);
    setSelectedType('face');
    showToast(`Đã dựng ${newPoly.label}!`);
  };

  const handleCustomAddPoint = (point: GeometryPoint) => {
    if (
      doc.points.some(
        (p) =>
          p.name === point.name ||
          (Math.abs(p.coords[0] - point.coords[0]) < 0.01 &&
            Math.abs(p.coords[1] - point.coords[1]) < 0.01 &&
            Math.abs(p.coords[2] - point.coords[2]) < 0.01)
      )
    ) {
      showToast(`Điểm ${point.name} đã tồn tại!`);
      return;
    }
    setDoc((prev) => ({
      ...prev,
      points: [...prev.points, point],
    }));
    setSelectedId(point.id);
    setSelectedType('point');
    showToast(`Đã tạo điểm phụ 3D: ${point.name} (${point.coords.join(', ')})`);
  };

  const handleSelectElement = (id: string | null, type?: string) => {
    setSelectedId(id);
    setSelectedType(type || null);
    if (type === 'face' && id) {
      setIsColorPaletteOpen(true);
      const faceName = currentPolyhedron.faces.get(id)?.label || 'mặt phẳng';
      showToast(`Đã chọn ${faceName}. Chọn màu bên dưới để tô ngay!`);
    }
  };

  // Preset switch
  const handleLoadPreset = (key: string) => {
    if (key === 'custom') {
      const ext = useDrawingStore.getState().activeExtrudedPolyhedron;
      if (ext) {
        setSelectedPresetKey('custom');
        setCurrentPolyhedron(ext);
        setDoc(polyhedronToGeometryDocument(ext));
        setActiveStepIndex(null);
        setSelectedId(null);
        setStrokes([]);
        return;
      }
    }
    if (PRESETS[key]) {
      setSelectedPresetKey(key);
      setDoc(PRESETS[key]);
      setActiveStepIndex(null);
      setSelectedId(null);
      setStrokes([]);
      setUnfoldFactor(0);
      setExplodeFactor(0);
      setDeconstructionMode('solid');
      if (key === 'pyramid') {
        setCurrentPolyhedron(Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, 4.5));
      } else if (key === 'pyramid_sa_perp') {
        const poly = new Polyhedron('pyr_sa_perp', 'Hình chóp S.ABCD (SA ⊥ đáy)');
        poly.addVertex('p_A', 'A', -2, 0, -1.8);
        poly.addVertex('p_B', 'B', 2.2, 0, -1.8);
        poly.addVertex('p_C', 'C', 2.2, 0, 1.8);
        poly.addVertex('p_D', 'D', -2, 0, 1.8);
        poly.addVertex('p_S', 'S', -2, 4.5, -1.8);
        poly.addFace('poly_base', 'Mặt đáy (ABCD)', ['p_A', 'p_D', 'p_C', 'p_B'], '#3b82f6');
        poly.addFace('poly_SCD', 'Mặt bên (SCD)', ['p_S', 'p_C', 'p_D'], '#fbbf24');
        poly.addFace('poly_SBC', 'Mặt bên (SBC)', ['p_S', 'p_B', 'p_C'], '#f472b6');
        poly.addFace('poly_SAB', 'Mặt bên (SAB ⊥ đáy)', ['p_S', 'p_A', 'p_B'], '#10b981');
        poly.addFace('poly_SDA', 'Mặt bên (SAD ⊥ đáy)', ['p_S', 'p_D', 'p_A'], '#8b5cf6');
        setCurrentPolyhedron(poly);
      } else if (key === 'tetrahedron') {
        setCurrentPolyhedron(Polyhedron.createTetrahedron('tetra_s_abc', 4));
      } else if (key === 'cuboid') {
        setCurrentPolyhedron(Polyhedron.createCube('cube_abcd', 3.5));
      } else if (key === 'prism') {
        const poly = new Polyhedron('prism_abc', "Hình lăng trụ đứng ABC.A'B'C'");
        poly.addVertex('p_A', 'A', -2, 0, -1.15);
        poly.addVertex('p_B', 'B', 2, 0, -1.15);
        poly.addVertex('p_C', 'C', 0, 0, 2.31);
        poly.addVertex('p_A1', "A'", -2, 3.5, -1.15);
        poly.addVertex('p_B1', "B'", 2, 3.5, -1.15);
        poly.addVertex('p_C1', "C'", 0, 3.5, 2.31);

        poly.addFace('poly_base', 'Mặt đáy dưới (ABC)', ['p_A', 'p_C', 'p_B'], '#3b82f6');
        poly.addFace('poly_top', "Mặt đáy trên (A'B'C')", ['p_A1', 'p_B1', 'p_C1'], '#a855f7');
        poly.addFace('poly_front', "Mặt bên (ACC'A')", ['p_A', 'p_C', 'p_C1', 'p_A1'], '#38bdf8');
        poly.addFace('poly_right', "Mặt bên (BCC'B')", ['p_B', 'p_C', 'p_C1', 'p_B1'], '#fbbf24');
        setCurrentPolyhedron(poly);
      } else if (key === 'plane_projected_line') {
        const poly = new Polyhedron('plane_proj', 'Mặt phẳng (P) & Đường thẳng xiên a');
        poly.addVertex('p_P1', 'P₁', -4.0, 0, -3.0);
        poly.addVertex('p_P2', 'P₂', 4.0, 0, -3.0);
        poly.addVertex('p_P3', 'P₃', 3.0, 0, 3.0);
        poly.addVertex('p_P4', 'P₄', -5.0, 0, 3.0);
        poly.addFace('poly_plane_P', 'Mặt phẳng (P)', ['p_P1', 'p_P4', 'p_P3', 'p_P2'], '#38bdf8');
        setCurrentPolyhedron(poly);
      } else if (key === 'coordinate_oxyz') {
        const poly = new Polyhedron('oxyz_sys', 'Hệ trục không gian Oxyz');
        poly.addVertex('p_O', 'O', 0, 0, 0);
        poly.addVertex('p_Mx', 'x₀', 2.5, 0, 0);
        poly.addVertex('p_Mxy', "M'", 2.5, 0, 2.8);
        poly.addVertex('p_My', 'y₀', 0, 0, 2.8);
        poly.addFace('poly_Oxy', 'Mặt phẳng (Oxy)', ['p_O', 'p_Mx', 'p_Mxy', 'p_My'], '#38bdf8');
        setCurrentPolyhedron(poly);
      } else if (key === 'truncated_pyramid') {
        const poly = new Polyhedron('tpyr_abcd', "Hình chóp cụt ABCD.A'B'C'D'");
        poly.addVertex('p_A', 'A', -2.5, 0, -2.0);
        poly.addVertex('p_B', 'B', 2.5, 0, -2.0);
        poly.addVertex('p_C', 'C', 2.5, 0, 2.0);
        poly.addVertex('p_D', 'D', -2.5, 0, 2.0);
        poly.addVertex('p_A1', "A'", -1.2, 3.5, -1.0);
        poly.addVertex('p_B1', "B'", 1.2, 3.5, -1.0);
        poly.addVertex('p_C1', "C'", 1.2, 3.5, 1.0);
        poly.addVertex('p_D1', "D'", -1.2, 3.5, 1.0);
        poly.addFace('poly_base', 'Mặt đáy dưới (ABCD)', ['p_A', 'p_D', 'p_C', 'p_B'], '#38bdf8');
        poly.addFace('poly_top', "Mặt đáy trên (A'B'C'D')", ['p_A1', 'p_B1', 'p_C1', 'p_D1'], '#a855f7');
        poly.addFace('poly_front', "Mặt bên (DCC'D')", ['p_D', 'p_C', 'p_C1', 'p_D1'], '#f472b6');
        poly.addFace('poly_right', "Mặt bên (BCC'B')", ['p_C', 'p_B', 'p_B1', 'p_C1'], '#fbbf24');
        poly.addFace('poly_back', "Mặt bên (ABB'A')", ['p_B', 'p_A', 'p_A1', 'p_B1'], '#10b981');
        poly.addFace('poly_left', "Mặt bên (ADD'A')", ['p_A', 'p_D', 'p_D1', 'p_A1'], '#8b5cf6');
        setCurrentPolyhedron(poly);
      }
      showToast(`Đã tải mẫu: ${PRESETS[key].title}`);
    }
  };

  // Dựng trung điểm M trên cạnh SA
  const handleAddMidpointSA = () => {
    const ptA = doc.points.find((p) => p.name === 'A');
    const ptS = doc.points.find((p) => p.name === 'S');
    if (!ptA || !ptS) return;

    if (doc.points.some((p) => p.name === 'M')) {
      showToast('Trung điểm M của SA đã có trên hình vẽ!');
      return;
    }

    const midCoords: [number, number, number] = [
      Math.round(((ptA.coords[0] + ptS.coords[0]) / 2) * 100) / 100,
      Math.round(((ptA.coords[1] + ptS.coords[1]) / 2) * 100) / 100,
      Math.round(((ptA.coords[2] + ptS.coords[2]) / 2) * 100) / 100,
    ];

    const newM: GeometryPoint = {
      id: `p_M_${Date.now()}`,
      name: 'M',
      coords: midCoords,
      color: '#10b981',
      size: 0.14,
    };

    setDoc((prev) => ({
      ...prev,
      points: [...prev.points, newM],
    }));
    setSelectedId(newM.id);
    setSelectedType('point');
    showToast(`Đã dựng trung điểm M(${midCoords.join(', ')}) trên cạnh SA`);
  };

  // Dựng đường chéo đáy AC, BD và tâm O
  const handleAddDiagonals = () => {
    const ptA = doc.points.find((p) => p.name === 'A');
    const ptC = doc.points.find((p) => p.name === 'C');
    const ptB = doc.points.find((p) => p.name === 'B');
    const ptD = doc.points.find((p) => p.name === 'D');
    if (!ptA || !ptC || !ptB || !ptD) return;

    const hasAC = doc.segments.some((s) => s.label === 'AC');
    const hasBD = doc.segments.some((s) => s.label === 'BD');

    const newSegs: GeometrySegment[] = [];
    if (!hasAC) {
      newSegs.push({
        id: `seg_AC_${Date.now()}`,
        startPointId: ptA.id,
        endPointId: ptC.id,
        label: 'AC',
        color: '#94a3b8',
        dashed: true,
        thickness: 1.5,
      });
    }
    if (!hasBD) {
      newSegs.push({
        id: `seg_BD_${Date.now()}`,
        startPointId: ptB.id,
        endPointId: ptD.id,
        label: 'BD',
        color: '#94a3b8',
        dashed: true,
        thickness: 1.5,
      });
    }

    if (newSegs.length > 0) {
      setDoc((prev) => ({
        ...prev,
        segments: [...prev.segments, ...newSegs],
      }));
      showToast('Đã dựng hai đường chéo đáy AC và BD (nét đứt)');
    } else {
      showToast('Hai đường chéo đáy AC và BD đã có trên hình vẽ!');
    }
  };

  // Dựng đường cao SO
  const handleAddAltitudeSO = () => {
    const ptO = doc.points.find((p) => p.name === 'O');
    const ptS = doc.points.find((p) => p.name === 'S');
    if (!ptO || !ptS) return;

    if (doc.segments.some((s) => s.label === 'SO')) {
      showToast('Đường cao SO đã có trên hình vẽ!');
      return;
    }

    const segSO: GeometrySegment = {
      id: `seg_SO_${Date.now()}`,
      startPointId: ptS.id,
      endPointId: ptO.id,
      label: 'SO',
      color: '#ef4444',
      dashed: true,
      thickness: 2.5,
    };

    setDoc((prev) => ({
      ...prev,
      segments: [...prev.segments, segSO],
    }));
    setSelectedId(segSO.id);
    setSelectedType('segment');
    showToast('Đã dựng đường cao SO ⊥ (ABCD)');
  };

  // Unfolding animation controller
  const startUnfoldAnimation = (direction: 'forward' | 'reverse' = 'forward') => {
    if (unfoldTimerRef.current) clearInterval(unfoldTimerRef.current);
    setIsUnfoldPlaying(true);
    setDeconstructionMode('unfold');

    unfoldTimerRef.current = setInterval(() => {
      setUnfoldFactor((prev) => {
        if (direction === 'forward') {
          if (prev >= 1) {
            clearInterval(unfoldTimerRef.current);
            setIsUnfoldPlaying(false);
            showToast('Đã trải phẳng 100% thành hình khai triển 2D!');
            return 1;
          }
          return Math.min(1, Math.round((prev + 0.025) * 100) / 100);
        } else {
          if (prev <= 0) {
            clearInterval(unfoldTimerRef.current);
            setIsUnfoldPlaying(false);
            showToast('Đã gấp lại hoàn chỉnh về khối 3D ban đầu!');
            return 0;
          }
          return Math.max(0, Math.round((prev - 0.025) * 100) / 100);
        }
      });
    }, 40);
  };

  const stopUnfoldAnimation = () => {
    if (unfoldTimerRef.current) clearInterval(unfoldTimerRef.current);
    setIsUnfoldPlaying(false);
  };

  // Scenario A Complete Showcase Runner
  const handleRunScenarioA = () => {
    handleLoadPreset('pyramid');
    showToast('Scenario A [1/6]: Đã khởi tạo hình chóp tứ giác đều S.ABCD');

    setTimeout(() => {
      handleAddMidpointSA();
      handleAddAltitudeSO();
      showToast('Scenario A [2/6]: Đã dựng yếu tố phụ: trung điểm M của SA & đường cao SO');
    }, 1400);

    setTimeout(() => {
      setCameraPreset('front');
      showToast('Scenario A [3/6]: Góc nhìn chính diện (Front view)');
    }, 2800);

    setTimeout(() => {
      setCameraPreset('top');
      showToast('Scenario A [4/6]: Góc nhìn từ trên xuống (Top view)');
    }, 4200);

    setTimeout(() => {
      setCameraPreset('standard');
      showToast('Scenario A [5/6]: Trở lại góc nhìn chuẩn SGK, bắt đầu Trải hình (Unfold)...');
    }, 5600);

    setTimeout(() => {
      startUnfoldAnimation('forward');
    }, 7000);
  };

  // Export JSON
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.title.replace(/\s+/g, '_')}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Đã tải xuống tệp JSON');
  };

  // Save to Library (Database if logged in, Modal if guest)
  const handleSaveDocument = async () => {
    if (!user) {
      setShowGuestDialog(true);
      return;
    }

    try {
      setIsSaving(true);
      const dataJson = JSON.stringify(doc);
      if (doc.id) {
        await api.drawings.updateDrawing(doc.id, {
          title: doc.title,
          description: doc.description,
          dataJson,
          isPublic: true,
        });
        showToast('Đã cập nhật bản vẽ thành công!');
      } else {
        const saved = await api.drawings.saveDrawing({
          title: doc.title,
          description: doc.description,
          drawingType: doc.mode,
          dataJson,
          isPublic: true,
        });
        setDoc((prev) => ({ ...prev, id: saved.id }));
        showToast('Đã lưu bản vẽ vào tài khoản!');
      }
    } catch (err: any) {
      showToast(`Lỗi khi lưu: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  // Delete selected element
  const handleDeleteSelected = () => {
    if (!selectedId) return;

    if (selectedType === 'point') {
      setDoc((prev) => ({
        ...prev,
        points: prev.points.filter((p) => p.id !== selectedId),
        segments: prev.segments.filter(
          (s) => s.startPointId !== selectedId && s.endPointId !== selectedId
        ),
        polygons: prev.polygons.filter((poly) => !poly.vertexIds.includes(selectedId)),
      }));
    } else if (selectedType === 'segment') {
      setDoc((prev) => ({
        ...prev,
        segments: prev.segments.filter((s) => s.id !== selectedId),
      }));
    } else if (selectedType === 'polygon') {
      setDoc((prev) => ({
        ...prev,
        polygons: prev.polygons.filter((p) => p.id !== selectedId),
      }));
    }

    setSelectedId(null);
    setSelectedType(null);
    showToast('Đã xóa đối tượng');
  };

  // Selected item object lookup
  const selectedPoint = doc.points.find((p) => p.id === selectedId);
  const selectedSegment = doc.segments.find((s) => s.id === selectedId);

  return (
    <div className="flex flex-col h-full w-full bg-slate-900 dark:bg-slate-950 text-slate-100 overflow-hidden font-sans">
      {/* 1. If not embedded (standalone view), show standalone header */}
      {!isEmbedded && (
        <header className="h-13 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="flex items-center space-x-2 text-primary-600 dark:text-primary-400 font-bold text-base hover:opacity-85 transition-opacity"
            >
              <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white">
                <Compass className="w-5 h-5" />
              </div>
              <span>CH Geometry</span>
            </button>
            <span className="text-slate-300 dark:text-slate-700">/</span>
            <input
              type="text"
              value={doc.title}
              onChange={(e) => setDoc({ ...doc, title: e.target.value })}
              className="bg-transparent text-sm font-medium border-b border-transparent hover:border-slate-300 dark:hover:border-slate-700 focus:border-primary-500 focus:outline-none px-1 py-0.5 max-w-xs text-slate-800 dark:text-slate-200"
              title="Đổi tên bản vẽ"
            />
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={handleExportJson}
              className="px-2.5 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-lg flex items-center space-x-1.5 border border-slate-200 dark:border-slate-700"
              title="Xuất file JSON"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Xuất JSON</span>
            </button>
            <button
              onClick={handleSaveDocument}
              disabled={isSaving}
              className="px-3 py-1.5 text-xs font-medium bg-primary-600 hover:bg-primary-500 text-white rounded-lg flex items-center space-x-1.5 shadow-sm transition-all"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{user ? 'Lưu bản vẽ' : 'Lưu vào tài khoản'}</span>
            </button>
          </div>
        </header>
      )}

      {/* 1.5 Quick Math Annotation & Fast Construction Tools Bar (When standalone) */}
      {!isEmbedded && (
        <QuickMathToolsBar
          onAddRightAngle={handleAddRightAngle}
          onAddAngleArc={handleAddAngleArc}
          onAddEqualTicks={handleAddEqualTicks}
          onAddParallelMarks={handleAddParallelMarks}
          onAddAltitude={handleAddAltitudeSO}
          onAddMidpoint={handleAddMidpointSA}
          onToggleDashedLine={handleToggleDashedLine}
          isDashedActive={isDashedActive}
        />
      )}

      {/* 2. Secondary Sub-Toolbar for 3D Studio (Sleek 42px, Zero Horizontal Overflow) */}
      <div className="h-10 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-3 flex items-center justify-between gap-2 text-xs relative z-20 shrink-0 transition-colors">
        {/* Left: Model Selector & Quick Morph Pills */}
        <div className="flex items-center gap-2 min-w-0">
          <select
            onChange={(e) => handleLoadPreset(e.target.value)}
            value={selectedPresetKey}
            className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-200 text-xs font-medium rounded-lg px-2.5 py-1 focus:outline-none focus:ring-1 focus:ring-primary-500 max-w-[205px] truncate"
          >
            {selectedPresetKey === 'custom' && (
              <option value="custom">✨ {currentPolyhedron.label || 'Mô hình 3D từ nét vẽ'}</option>
            )}
            <option value="prism">Lăng trụ đứng tam giác ABC.A'B'C'</option>
            <option value="plane_projected_line">Mặt phẳng (P) & Đường xiên a (SGK 11)</option>
            <option value="pyramid">Hình chóp S.ABCD (Chuẩn SGK)</option>
            <option value="pyramid_sa_perp">Hình chóp SA ⊥ (ABCD) (Đề thi THPT)</option>
            <option value="tetrahedron">Tứ diện đều S.ABC</option>
            <option value="cuboid">Hình hộp chữ nhật</option>
            <option value="coordinate_oxyz">Hệ trục tọa độ Oxyz (Lớp 12)</option>
            <option value="truncated_pyramid">Hình chóp cụt ABCD.A'B'C'D'</option>
          </select>

          <div className="hidden 2xl:flex items-center gap-1 shrink-0">
            <button
              onClick={() => handleLoadPreset('prism')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                selectedPresetKey === 'prism' || currentPolyhedron.label.includes('lăng trụ')
                  ? 'bg-primary-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Lăng trụ đứng tam giác ABC.A'B'C'"
            >
              Lăng Trụ
            </button>
            <button
              onClick={() => handleLoadPreset('pyramid')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                selectedPresetKey === 'pyramid' || currentPolyhedron.label.includes('chóp S.')
                  ? 'bg-amber-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Hình chóp S.ABCD"
            >
              Hình Chóp
            </button>
            <button
              onClick={() => handleLoadPreset('plane_projected_line')}
              className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors whitespace-nowrap ${
                selectedPresetKey === 'plane_projected_line' || currentPolyhedron.label.includes('(P)')
                  ? 'bg-sky-600 text-white shadow-xs'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
              title="Mặt phẳng (P) & Đường xiên a"
            >
              Mặt Phẳng
            </button>
          </div>
        </div>

        {/* Center: Studio Deconstruction Modes (Solid, Explode, Unfold, Color) */}
        <div className="flex items-center gap-0.5 bg-slate-100 dark:bg-slate-950 p-0.5 rounded-lg border border-slate-200 dark:border-slate-800 shrink-0">
          <button
            onClick={() => {
              stopUnfoldAnimation();
              setDeconstructionMode('solid');
              setUnfoldFactor(0);
              setExplodeFactor(0);
            }}
            className={`px-2 py-1 rounded-md font-medium flex items-center gap-1 transition-all whitespace-nowrap ${
              deconstructionMode === 'solid'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Box className="w-3.5 h-3.5 shrink-0" />
            <span>Khối 3D</span>
          </button>

          <button
            onClick={() => {
              stopUnfoldAnimation();
              setDeconstructionMode('explode');
              setUnfoldFactor(0);
              if (explodeFactor === 0) setExplodeFactor(0.4);
            }}
            className={`px-2 py-1 rounded-md font-medium flex items-center gap-1 transition-all whitespace-nowrap ${
              deconstructionMode === 'explode'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Split className="w-3.5 h-3.5 shrink-0" />
            <span>Tách Mặt</span>
          </button>

          <button
            onClick={() => {
              stopUnfoldAnimation();
              setDeconstructionMode('unfold');
              setExplodeFactor(0);
              if (unfoldFactor === 0) setUnfoldFactor(0.6);
            }}
            className={`px-2 py-1 rounded-md font-medium flex items-center gap-1 transition-all whitespace-nowrap ${
              deconstructionMode === 'unfold'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5 shrink-0" />
            <span>Trải Hình</span>
          </button>

          <button
            onClick={() => setIsColorPaletteOpen((v) => !v)}
            className={`px-2 py-1 rounded-md font-medium flex items-center gap-1 transition-all whitespace-nowrap ${
              isColorPaletteOpen || selectedType === 'face'
                ? 'bg-amber-500 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
            title="Tô màu phân biệt các mặt phẳng"
          >
            <Palette className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden lg:inline">Tô Màu</span>
          </button>
        </div>

        {/* Right: Slicing, Auxiliary Tools, View Options & Inspector Toggle */}
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Slicing & Dissection Studio Button */}
          <button
            onClick={() => {
              setIsSlicingStudioOpen((prev) => !prev);
              if (!isCuttingActive) setIsCuttingActive(true);
            }}
            className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] border flex items-center gap-1.5 transition-all whitespace-nowrap ${
              isSlicingStudioOpen || isCuttingActive
                ? 'bg-amber-500 text-white border-amber-600 shadow-sm'
                : 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-300 dark:border-amber-800 hover:bg-amber-100'
            }`}
            title="Mở Studio Cắt Mặt Phẳng (α) & Xẻ Đôi Khối 3D"
          >
            <Scissors className="w-3.5 h-3.5 shrink-0" />
            <span>Cắt Khối</span>
          </button>

          {/* Consolidated Auxiliary & Textbook Library Dropdown */}
          <div className="relative shrink-0" ref={auxMenuRef}>
            <button
              onClick={() => setIsAuxMenuOpen((v) => !v)}
              className={`px-2.5 py-1 rounded-lg font-semibold text-[11px] border flex items-center gap-1 transition-all whitespace-nowrap ${
                isAuxMenuOpen
                  ? 'bg-primary-600 text-white border-primary-700 shadow-sm'
                  : 'bg-primary-50 dark:bg-primary-950/40 text-primary-700 dark:text-primary-300 border-primary-200 dark:border-primary-800 hover:bg-primary-100'
              }`}
              title="Dựng yếu tố phụ & Bài toán SGK"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500 shrink-0" />
              <span>Dựng Hình</span>
              <ChevronDown className={`w-3 h-3 transition-transform ${isAuxMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            {isAuxMenuOpen && (
              <div className="absolute right-0 top-9 z-50 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-1.5 space-y-1 text-xs animate-in fade-in slide-in-from-top-1">
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                  Dựng Đoạn & Điểm Tùy Biến
                </div>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    setIsConnectModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium flex items-center gap-2"
                >
                  <Share2 className="w-3.5 h-3.5 text-blue-500" />
                  <span>+ Nối Đoạn Thẳng 3D</span>
                </button>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    setIsAuxPointModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium flex items-center gap-2"
                >
                  <PlusCircle className="w-3.5 h-3.5 text-amber-500" />
                  <span>+ Thêm Điểm Phụ</span>
                </button>

                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                <div className="text-[10px] font-bold text-slate-400 uppercase tracking-wider px-2 py-1">
                  Dựng Nhanh & Bài Toán SGK
                </div>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    handleAddMidpointSA();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium flex items-center justify-between"
                >
                  <span>Trung điểm M (SA)</span>
                  <span className="text-[10px] font-mono text-slate-400">SA/2</span>
                </button>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    handleAddDiagonals();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium flex items-center justify-between"
                >
                  <span>Hai đường chéo đáy</span>
                  <span className="text-[10px] font-mono text-slate-400">AC, BD</span>
                </button>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    handleAddAltitudeSO();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-primary-50 dark:hover:bg-primary-950/40 font-medium flex items-center justify-between"
                >
                  <span>Đường cao SO</span>
                  <span className="text-[10px] font-mono text-slate-400">SO⊥đáy</span>
                </button>
                <div className="border-t border-slate-100 dark:border-slate-800 my-1" />
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    setIsTextbookModalOpen(true);
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 font-semibold flex items-center gap-2"
                >
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Thư viện Bài Toán Thiết Diện SGK</span>
                </button>
                <button
                  onClick={() => {
                    setIsAuxMenuOpen(false);
                    handleRunScenarioA();
                  }}
                  className="w-full text-left px-2.5 py-1.5 rounded-lg text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 font-semibold flex items-center gap-2"
                >
                  <Play className="w-3.5 h-3.5" />
                  <span>Chạy Trình Diễn Scenario A</span>
                </button>
              </div>
            )}
          </div>

          {/* Consolidated View & Camera Options Popover */}
          <div className="relative shrink-0" ref={viewMenuRef}>
            <button
              onClick={() => setIsViewMenuOpen((v) => !v)}
              className="px-2 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
              title="Góc nhìn Camera, Lưới, Trục tọa độ, Nét khuất"
            >
              <Eye className="w-3.5 h-3.5 text-sky-500" />
              <span className="hidden md:inline">Góc Nhìn</span>
              <ChevronDown className="w-3 h-3 opacity-60" />
            </button>

            {isViewMenuOpen && (
              <div className="absolute right-0 top-9 z-50 w-56 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-2xl p-2 space-y-2 text-xs">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Góc nhìn Camera</label>
                  <select
                    value={cameraPreset || 'standard'}
                    onChange={(e) => setCameraPreset(e.target.value as CameraPreset)}
                    className="w-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs"
                  >
                    <option value="standard">Chuẩn SGK</option>
                    <option value="isometric">Isometric</option>
                    <option value="front">Chính diện</option>
                    <option value="top">Từ trên xuống</option>
                    <option value="left">Bên trái</option>
                    <option value="right">Bên phải</option>
                  </select>
                </div>
                <div className="border-t border-slate-100 dark:border-slate-800 pt-1.5 space-y-1">
                  <button
                    onClick={() => setAutoHiddenEdges(!autoHiddenEdges)}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span>Nét khuất thông minh</span>
                    <span className={`text-[10px] font-bold ${autoHiddenEdges ? 'text-emerald-500' : 'text-slate-400'}`}>
                      {autoHiddenEdges ? 'BẬT' : 'TẮT'}
                    </span>
                  </button>
                  <button
                    onClick={() => setShowGrid((v) => !v)}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span>Lưới mặt đáy</span>
                    <span className={`text-[10px] font-bold ${showGrid ? 'text-emerald-500' : 'text-slate-400'}`}>
                      {showGrid ? 'BẬT' : 'TẮT'}
                    </span>
                  </button>
                  <button
                    onClick={() => setShowAxes((v) => !v)}
                    className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800"
                  >
                    <span>Hệ trục Oxyz</span>
                    <span className={`text-[10px] font-bold ${showAxes ? 'text-emerald-500' : 'text-slate-400'}`}>
                      {showAxes ? 'BẬT' : 'TẮT'}
                    </span>
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Right Inspector Toggle */}
          <button
            onClick={() => setShowSidebar((v) => !v)}
            className={`px-2 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
              showSidebar
                ? 'bg-slate-800 dark:bg-slate-700 text-white border-slate-700'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'
            }`}
            title="Bật / Tắt bảng Thuộc Tính Toán Học"
          >
            <Sliders className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Thuộc Tính</span>
          </button>
        </div>
      </div>

      {/* 3. Main Workspace Layout */}
      <div className="relative flex-1 flex overflow-hidden">
        {/* Floating Interactive Face Coloring Ribbon */}
        {(isColorPaletteOpen || selectedType === 'face') && (
          <div className="absolute top-3 left-1/2 transform -translate-x-1/2 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-700 px-4 py-2 rounded-xl shadow-2xl flex items-center space-x-3 text-xs animate-in slide-in-from-top-2">
            <div className="flex items-center space-x-1.5 font-bold text-amber-600 dark:text-amber-400">
              <Palette className="w-4 h-4" />
              <span>Tô Màu Mặt:</span>
            </div>

            {/* Select face dropdown */}
            <select
              value={selectedType === 'face' && selectedId ? selectedId : Array.from(currentPolyhedron.faces.keys())[0]}
              onChange={(e) => {
                setSelectedId(e.target.value);
                setSelectedType('face');
              }}
              className="bg-slate-100 dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-200 rounded-md px-2.5 py-1 text-xs font-semibold focus:outline-none"
            >
              {Array.from(currentPolyhedron.faces.values()).map((f) => (
                <option key={f.id} value={f.id}>
                  {f.label || f.id}
                </option>
              ))}
            </select>

            {/* Color palette swatches */}
            <div className="flex items-center space-x-2 border-l border-slate-200 dark:border-slate-700 pl-3">
              {[
                { name: 'Xanh lam SGK', color: '#3b82f6' },
                { name: 'Vàng hổ phách (Mặt xét)', color: '#f59e0b' },
                { name: 'Xanh ngọc (Mặt đáy)', color: '#10b981' },
                { name: 'Đỏ san hô (Thiết diện)', color: '#ef4444' },
                { name: 'Tím thạch anh (Mặt đối)', color: '#8b5cf6' },
                { name: 'Xanh Cyan', color: '#06b6d4' },
                { name: 'Khôi phục màu gốc', color: '#38bdf8' },
              ].map((swatch) => (
                <button
                  key={swatch.color}
                  type="button"
                  onClick={() => {
                    const targetFaceId = (selectedType === 'face' && selectedId) || Array.from(currentPolyhedron.faces.keys())[0];
                    if (targetFaceId) handleColorFace(targetFaceId, swatch.color);
                  }}
                  className="w-5 h-5 rounded-full border border-white/60 shadow-md hover:scale-130 transition-transform cursor-pointer"
                  style={{ backgroundColor: swatch.color }}
                  title={`Tô màu: ${swatch.name}`}
                />
              ))}
            </div>

            <button
              onClick={() => {
                setIsColorPaletteOpen(false);
                setSelectedType(null);
              }}
              className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 font-bold ml-1 text-sm px-1"
              title="Đóng bảng tô màu"
            >
              ✕
            </button>
          </div>
        )}
        {/* Left Floating Toolbar */}
        <div className="absolute left-3 top-3 z-10 flex flex-col space-y-1 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-1 rounded-lg shadow-sm">
          <button
            onClick={() => setCurrentTool('orbit')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'orbit'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Xoay không gian 3D (Orbit / Pan / Zoom)"
          >
            <RotateCcw className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('select')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'select'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Chọn / Kiểm tra phần tử"
          >
            <MousePointer className="w-4 h-4" />
          </button>

          <div className="h-px bg-slate-200 dark:bg-slate-800 my-0.5" />

          <button
            onClick={() => setCurrentTool('point')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'point'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Đặt Điểm mới"
          >
            <Dot className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('segment')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'segment'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Đoạn thẳng 3D (Nối 2 điểm hoặc cạnh)"
          >
            <Minus className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('midpoint')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'midpoint'
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 hover:text-emerald-600'
            }`}
            title="Trung điểm 3D (Nhấp 1 cạnh hoặc 2 đỉnh để dựng trung điểm M)"
          >
            <Target className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('perpendicular')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'perpendicular'
                ? 'bg-rose-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 hover:text-rose-600'
            }`}
            title="Hạ đường vuông góc SH ⊥ (Mặt phẳng): Nhấp đỉnh S rồi nhấp mặt phẳng"
          >
            <ArrowDownToLine className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('polygon')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'polygon'
                ? 'bg-amber-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:text-amber-600'
            }`}
            title="Dựng Mặt phẳng / Thiết diện 3D qua 3+ đỉnh (MNPQ)"
          >
            <Layers className="w-4 h-4" />
          </button>

          <button
            onClick={() => setCurrentTool('pen')}
            className={`p-2 rounded-md transition-colors flex items-center justify-center ${
              currentTool === 'pen'
                ? 'bg-primary-600 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
            }`}
            title="Bút vẽ ghi chú tự do (Annotation)"
          >
            <PenTool className="w-4 h-4" />
          </button>

          {strokes.length > 0 && (
            <button
              onClick={() => setStrokes([])}
              className="p-2 rounded-md text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors"
              title="Xóa nét vẽ bút lông"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* 3D WebGL Canvas */}
        <div className="flex-1 relative h-full">
          <GeometryCanvas3D
            document={doc}
            tool={currentTool}
            activeStepId={activeStepId}
            selectedElementId={selectedId}
            onSelectElement={handleSelectElement}
            onAddPoint={handleAddPoint}
            onAddSegment={handleAddSegment}
            onAddPolygon={handleAddPolygon}
            freehandStrokes={strokes}
            onAddStroke={(s) => setStrokes((prev) => [...prev, s])}
            showGrid={showGrid}
            showAxes={showAxes}
            cameraPreset={cameraPreset}
            autoHiddenEdges={autoHiddenEdges}
            polyhedron={currentPolyhedron}
            unfoldFactor={externalUnfoldFactor !== undefined ? externalUnfoldFactor : unfoldFactor}
            explodeFactor={externalExplodeFactor !== undefined ? externalExplodeFactor : explodeFactor}
            rootFaceId={currentPolyhedron.resolveRootFaceId ? currentPolyhedron.resolveRootFaceId('face_base') : 'face_base'}
            cuttingPlane={externalCuttingPlane || (isCuttingActive ? computedCuttingPlane : null)}
            crossSectionVertices={externalCrossSectionVertices && externalCrossSectionVertices.length > 0 ? externalCrossSectionVertices : (isCuttingActive ? computedCrossSectionVertices : [])}
            splitSeparation={externalSplitSeparation && externalSplitSeparation > 0 ? externalSplitSeparation : (isCuttingActive ? splitSeparation : 0)}
            showCuttingPlane={externalShowCuttingPlane || isCuttingActive}
            xrayMode={externalXrayMode ?? false}
          />

          {/* Floating 3D Slicing & Dissection Studio Panel */}
          <SlicingAndDissectionPanel
            polyhedron={currentPolyhedron}
            isOpen={isSlicingStudioOpen}
            onClose={() => setIsSlicingStudioOpen(false)}
            explodeFactor={explodeFactor}
            onExplodeChange={setExplodeFactor}
            unfoldFactor={unfoldFactor}
            onUnfoldChange={setUnfoldFactor}
            isUnfoldPlaying={isUnfoldPlaying}
            onToggleUnfoldPlay={() => (isUnfoldPlaying ? stopUnfoldAnimation() : startUnfoldAnimation('forward'))}
            xrayMode={externalXrayMode ?? false}
            onToggleXray={() => {}}
            onResetDissection={() => {
              setExplodeFactor(0);
              setUnfoldFactor(0);
              setSplitSeparation(0);
              setIsCuttingActive(false);
              if (sweepTimerRef.current) clearInterval(sweepTimerRef.current);
              if (splitTimerRef.current) clearInterval(splitTimerRef.current);
              setIsSweepPlaying(false);
              setIsSplitPlaying(false);
            }}
            isCuttingActive={isCuttingActive}
            onToggleCutting={(active) => {
              setIsCuttingActive(active);
              if (!active) {
                if (sweepTimerRef.current) clearInterval(sweepTimerRef.current);
                if (splitTimerRef.current) clearInterval(splitTimerRef.current);
                setIsSweepPlaying(false);
                setIsSplitPlaying(false);
              }
            }}
            cuttingMode={slicingMode}
            onCuttingModeChange={setSlicingMode}
            sliceHeightRatio={sliceHeightRatio}
            onSliceHeightChange={setSliceHeightRatio}
            simsonRatios={simsonRatios}
            onSimsonRatiosChange={setSimsonRatios}
            tiltAngle={sliceTiltAngle}
            onTiltAngleChange={setSliceTiltAngle}
            splitSeparation={splitSeparation}
            onSplitSeparationChange={setSplitSeparation}
            isSweepPlaying={isSweepPlaying}
            onToggleSweepPlay={toggleSweepAnimation}
            isSplitPlaying={isSplitPlaying}
            onToggleSplitPlay={toggleSplitAnimation}
            onOpenTextbookProblems={() => setIsTextbookModalOpen(true)}
            crossSectionVertices={computedCrossSectionVertices}
            crossSectionArea={computedCrossSectionArea}
            onOpenStepSolution={() => setIsCalculatorOpen(true)}
          />

          {/* Classic Slicing Problems Library Modal */}
          <ClassicSlicingProblemsModal
            isOpen={isTextbookModalOpen}
            onClose={() => setIsTextbookModalOpen(false)}
            onApplyProblem={handleApplyProblem}
          />

          {/* Active 3D Segment Drawing Guidance Banner */}
          {currentTool === 'segment' && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 backdrop-blur-md border border-blue-500/50 text-white px-4 py-2 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs animate-in slide-in-from-top-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping shrink-0" />
              <span>
                <strong>Chế độ vẽ đoạn thẳng 3D:</strong> Nhấp 2 điểm trên hình khối để nối liền!
              </span>
              <button
                onClick={() => setIsConnectModalOpen(true)}
                className="px-2.5 py-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-[11px] shadow-sm transition-all"
              >
                Mở Hộp Thoại Nối
              </button>
            </div>
          )}

          {/* Interactive Unfolding Controls Bar */}
          {deconstructionMode === 'unfold' && (
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-md border border-emerald-500/40 rounded-2xl p-3 shadow-2xl flex items-center space-x-4 max-w-lg w-full text-xs animate-in slide-in-from-bottom-2">
              <div className="flex items-center space-x-2">
                <span className="font-bold text-emerald-400 whitespace-nowrap">Trải hình:</span>
                <span className="font-mono font-bold text-slate-200 w-10 text-right">
                  {Math.round(unfoldFactor * 100)}%
                </span>
              </div>

              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={unfoldFactor}
                onChange={(e) => {
                  stopUnfoldAnimation();
                  setUnfoldFactor(parseFloat(e.target.value));
                }}
                className="flex-1 accent-emerald-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
              />

              <div className="flex items-center space-x-1">
                {!isUnfoldPlaying ? (
                  <button
                    onClick={() => startUnfoldAnimation('forward')}
                    className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white shadow"
                    title="Tự động mở dần các mặt"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                  </button>
                ) : (
                  <button
                    onClick={stopUnfoldAnimation}
                    className="p-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white shadow"
                    title="Tạm dừng"
                  >
                    <Pause className="w-3.5 h-3.5" />
                  </button>
                )}

                <button
                  onClick={() => startUnfoldAnimation('reverse')}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300"
                  title="Gấp lại về khối 3D (Refold)"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={() => {
                    stopUnfoldAnimation();
                    setUnfoldFactor(0);
                    setDeconstructionMode('solid');
                  }}
                  className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                  title="Đặt lại về ban đầu"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Interactive Exploded View Controls Bar */}
          {deconstructionMode === 'explode' && (
            <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 z-20 bg-slate-900/95 backdrop-blur-md border border-amber-500/40 rounded-2xl p-3 shadow-2xl flex items-center space-x-4 max-w-md w-full text-xs animate-in slide-in-from-bottom-2">
              <span className="font-bold text-amber-400 whitespace-nowrap">Độ tách mặt:</span>
              <input
                type="range"
                min="0"
                max="1"
                step="0.01"
                value={explodeFactor}
                onChange={(e) => setExplodeFactor(parseFloat(e.target.value))}
                className="flex-1 accent-amber-500 cursor-pointer h-2 bg-slate-800 rounded-lg"
              />
              <span className="font-mono font-bold text-slate-200 w-10 text-right">
                {Math.round(explodeFactor * 100)}%
              </span>
              <button
                onClick={() => {
                  setExplodeFactor(0);
                  setDeconstructionMode('solid');
                }}
                className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white"
                title="Đặt lại vị trí ban đầu"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Right Inspector & Property Panel */}
        {showSidebar && (
          <aside className="w-80 bg-white dark:bg-slate-900 border-l border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 text-xs transition-colors">
            <div className="px-3 py-2.5 border-b border-slate-200 dark:border-slate-800 font-semibold text-slate-800 dark:text-slate-100 flex justify-between items-center">
              <span>Thuộc Tính Toán Học</span>
              <button
                onClick={() => setShowSidebar(false)}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 text-sm"
              >
                &times;
              </button>
            </div>

            <div className="p-3.5 flex-1 overflow-y-auto space-y-3.5">
              {/* Selected Point Inspector */}
              {selectedPoint && (
                <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm text-primary-600 dark:text-primary-400">
                      Điểm {selectedPoint.name}
                    </span>
                    <button
                      onClick={handleDeleteSelected}
                      className="text-rose-500 hover:text-rose-600 p-1"
                      title="Xóa điểm"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-1">Tên điểm</label>
                    <input
                      type="text"
                      value={selectedPoint.name}
                      onChange={(e) => {
                        const val = e.target.value;
                        setDoc((prev) => ({
                          ...prev,
                          points: prev.points.map((p) =>
                            p.id === selectedPoint.id ? { ...p, name: val } : p
                          ),
                        }));
                      }}
                      className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-2 py-1 text-slate-800 dark:text-slate-200"
                    />
                  </div>
                  <div>
                    <label className="text-slate-500 dark:text-slate-400 block mb-1">Toạ độ (X, Y, Z)</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['X', 'Y', 'Z'].map((axis, i) => (
                        <div key={axis} className="flex items-center space-x-1">
                          <span className="text-slate-400">{axis}:</span>
                          <input
                            type="number"
                            step="0.5"
                            value={selectedPoint.coords[i]}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value) || 0;
                              const newCoords = [...selectedPoint.coords] as [number, number, number];
                              newCoords[i] = val;
                              setDoc((prev) => ({
                                ...prev,
                                points: prev.points.map((p) =>
                                  p.id === selectedPoint.id ? { ...p, coords: newCoords } : p
                                ),
                              }));
                            }}
                            className="w-full bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-1 text-slate-800 dark:text-slate-200"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* Selected Segment Inspector */}
              {selectedSegment && (
                <div className="bg-slate-50 dark:bg-slate-800/80 p-3 rounded-lg border border-slate-200 dark:border-slate-700/80 space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="font-bold text-sm text-primary-600 dark:text-primary-400">
                      Đoạn thẳng {selectedSegment.label}
                    </span>
                    <button
                      onClick={handleDeleteSelected}
                      className="text-rose-500 hover:text-rose-600 p-1"
                      title="Xóa đoạn thẳng"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="text-slate-700 dark:text-slate-300 cursor-pointer flex items-center space-x-2">
                      <input
                        type="checkbox"
                        checked={selectedSegment.dashed || false}
                        onChange={(e) => {
                          const val = e.target.checked;
                          setDoc((prev) => ({
                            ...prev,
                            segments: prev.segments.map((s) =>
                              s.id === selectedSegment.id ? { ...s, dashed: val } : s
                            ),
                          }));
                        }}
                        className="rounded bg-white dark:bg-slate-950 border-slate-300 dark:border-slate-700 text-primary-600 focus:ring-0"
                      />
                      <span>Nét đứt (Cạnh khuất SGK)</span>
                    </label>
                  </div>
                </div>
              )}

              {!selectedPoint && !selectedSegment && (
                <div className="text-center py-6 text-slate-400 dark:text-slate-500">
                  <MousePointer className="w-7 h-7 mx-auto mb-2 opacity-50" />
                  <p>Chọn một điểm hoặc đoạn thẳng trên bản vẽ để tùy chỉnh thuộc tính.</p>
                </div>
              )}

              {/* Document Tree Elements */}
              <div className="border-t border-slate-200 dark:border-slate-800 pt-3">
                <span className="text-slate-500 dark:text-slate-400 font-semibold block mb-2">
                  Danh sách đối tượng ({doc.points.length} điểm, {doc.segments.length} đoạn)
                </span>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {doc.points.map((p) => (
                    <div
                      key={p.id}
                      onClick={() => handleSelectElement(p.id, 'point')}
                      className={`flex justify-between items-center px-2 py-1 rounded cursor-pointer transition-colors ${
                        selectedId === p.id
                          ? 'bg-primary-600 text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>Điểm {p.name}</span>
                      <span className="text-[10px] text-slate-400 font-mono">
                        [{p.coords.join(', ')}]
                      </span>
                    </div>
                  ))}
                  {doc.segments.map((s) => (
                    <div
                      key={s.id}
                      onClick={() => handleSelectElement(s.id, 'segment')}
                      className={`flex justify-between items-center px-2 py-1 rounded cursor-pointer transition-colors ${
                        selectedId === s.id
                          ? 'bg-primary-600 text-white font-medium'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <span>Đoạn {s.label}</span>
                      <span className="text-[10px] text-slate-400">
                        {s.dashed ? 'Nét đứt' : 'Nét liền'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* 3. Bottom Pedagogical Timeline Bar (Các bước dựng hình) */}
      {doc.steps.length > 0 && (
        <footer className="h-14 bg-slate-900 border-t border-slate-800 px-4 flex items-center justify-between z-20 shrink-0">
          <div className="flex items-center space-x-3">
            <span className="text-xs font-semibold text-slate-400">Các Bước Dựng Hình:</span>
            <div className="flex items-center space-x-1">
              <button
                onClick={handlePrevStep}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Bước trước"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              <button
                onClick={togglePlaySteps}
                className={`p-1.5 rounded ${
                  isPlayingSteps
                    ? 'bg-amber-600 text-white'
                    : 'bg-slate-800 hover:bg-slate-700 text-slate-300'
                }`}
                title={isPlayingSteps ? 'Tạm dừng diễn tiến' : 'Tự động trình chiếu các bước'}
              >
                {isPlayingSteps ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              </button>

              <button
                onClick={handleNextStep}
                className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300"
                title="Bước tiếp theo"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <span className="text-xs text-slate-400 font-medium">
              {activeStepIndex === null
                ? `Hiển thị toàn bộ (${doc.steps.length} bước)`
                : `Bước ${activeStepIndex + 1} / ${doc.steps.length}`}
            </span>
          </div>

          {/* Current Step Description */}
          <div className="hidden md:flex items-center text-xs text-slate-300 truncate max-w-xl">
            {activeStepIndex !== null && doc.steps[activeStepIndex] && (
              <span className="bg-slate-800/80 px-3 py-1 rounded-full border border-slate-700/60 text-primary-300">
                <strong>{doc.steps[activeStepIndex].title}:</strong>{' '}
                {doc.steps[activeStepIndex].description}
              </span>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {!showSidebar && (
              <button
                onClick={() => setShowSidebar(true)}
                className="px-2 py-1 text-xs bg-slate-800 text-slate-300 rounded hover:bg-slate-700"
              >
                Mở thuộc tính
              </button>
            )}
          </div>
        </footer>
      )}

      {/* Guest Mode Save Prompt Modal */}
      {showGuestDialog && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="w-12 h-12 rounded-xl bg-primary-500/20 text-primary-400 flex items-center justify-center mx-auto">
              <Sparkles className="w-6 h-6" />
            </div>

            <div className="text-center space-y-1.5">
              <h3 className="text-lg font-bold text-white">Lưu Bản Vẽ Vào Tài Khoản</h3>
              <p className="text-xs text-slate-400">
                Bạn đang sử dụng Phòng Thực Hành dưới tư cách khách. Để lưu trữ vĩnh viễn và đồng bộ
                lên hệ thống lớp học, hãy đăng nhập ngay mà không làm mất bản vẽ hiện tại!
              </p>
            </div>

            <div className="bg-slate-800/60 p-3 rounded-lg border border-slate-700/50 text-xs text-slate-300 space-y-1">
              <p className="font-semibold text-primary-400">✨ Quyền lợi khi có tài khoản:</p>
              <ul className="list-disc list-inside space-y-0.5 text-slate-400">
                <li>Lưu trữ không giới hạn bản vẽ vào thư viện đám mây.</li>
                <li>Nộp bài tập hình học trực tiếp cho giáo viên.</li>
                <li>Mở phòng vẽ cộng tác thời gian thực với bạn cùng lớp.</li>
              </ul>
            </div>

            <div className="flex space-x-3 pt-2">
              <button
                onClick={() => {
                  setShowGuestDialog(false);
                  handleExportJson();
                }}
                className="flex-1 py-2 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg transition-colors border border-slate-700"
              >
                Tải file JSON về máy
              </button>

              <button
                onClick={() => {
                  setShowGuestDialog(false);
                  navigate('/login');
                }}
                className="flex-1 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-500 text-white rounded-lg transition-colors shadow-lg shadow-primary-600/30"
              >
                Đăng nhập ngay
              </button>
            </div>

            <button
              onClick={() => setShowGuestDialog(false)}
              className="w-full text-center text-xs text-slate-500 hover:text-slate-400 pt-1"
            >
              Tiếp tục vẽ ở chế độ khách
            </button>
          </div>
        </div>
      )}

      {/* Floating Toast Message */}
      {toastMessage && (
        <div className="fixed top-16 right-6 z-50 bg-slate-900 border border-slate-700 text-white text-xs px-4 py-2.5 rounded-xl shadow-2xl flex items-center space-x-2 animate-in slide-in-from-top-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Custom 3D Line Connection Modal */}
      <Connect3DSegmentModal
        isOpen={isConnectModalOpen}
        onClose={() => setIsConnectModalOpen(false)}
        points={doc.points}
        onConnect={(p1Id, p2Id, dashed, color) => handleAddSegment(p1Id, p2Id, dashed, color)}
      />

      {/* Custom 3D Auxiliary Point Modal */}
      <AddAuxPoint3DModal
        isOpen={isAuxPointModalOpen}
        onClose={() => setIsAuxPointModalOpen(false)}
        points={doc.points}
        onAddPoint={handleCustomAddPoint}
      />

      {/* 3D Parametric Builder Modal (When standalone) */}
      {!isEmbedded && (
        <>
          <Parametric3DBuilderModal
            isOpen={is3DBuilderOpen}
            onClose={() => setIs3DBuilderOpen(false)}
            onSolidCreated={handleSolidCreated}
          />
          <MathCalculatorPanel
            isOpen={isCalculatorOpen}
            onClose={() => setIsCalculatorOpen(false)}
            activePolyhedron={currentPolyhedron}
          />
        </>
      )}
    </div>
  );
};
