// ==============================================================================
// CH EdTech — Drawing & Vector Geometry Store (Zustand)
// ==============================================================================

import { create } from 'zustand';
import {
  DrawingToolType,
  AnyDrawingObject,
  DrawingLayer,
  DrawingDocument,
  StrokeStyle,
  FillStyle,
  SketchRecognitionResult,
  BezierNode,
  NodeType,
  Vector2D,
  ShapeObject,
} from '../core/drawing/types';
import { computeBoundingBox } from '../core/drawing/algorithms';
import { extrudeProfile } from '../core/modeling3d/SketchTo3D';
import { extractSketchGeometry, buildCustomSolidFromVertices } from '../core/modeling3d/TrueSketchTo3D';
import {
  constructAltitude,
  constructMedian,
  constructAngleBisector,
  constructCircumcircle,
  constructIncircle,
} from '../core/drawing/geometricHelpers';
import { Polyhedron } from '@ch-edtech/geometry-core';

export interface BoardTab {
  id: string;
  name: string;
  document: DrawingDocument;
}

interface DrawingState {
  // Document state
  document: DrawingDocument;
  boards: BoardTab[];
  activeBoardId: string;
  isAutoSaved: boolean;
  activeTool: DrawingToolType;
  stroke: StrokeStyle;
  fill: FillStyle;
  zoom: number;
  pan: Vector2D;
  snapToGrid: boolean;
  snapToGeometry: boolean;
  gridSize: number;
  canvasBackground: 'technical' | 'dotted' | 'plain' | 'dark';
  polygonSides: number;

  // Active Recognition Toast / Suggestion
  activeRecognition: SketchRecognitionResult | null;
  recognizedStrokeId: string | null;
  autoShape: boolean;
  isLive3DSplit: boolean;
  strokePattern: 'solid' | 'dashed' | 'dashdot';
  penPreset: 'ballpoint' | 'fountain' | 'chalk' | 'highlighter';

  // 3D Extrusion Output
  activeExtrudedPolyhedron: Polyhedron | null;

  // Undo / Redo stacks
  undoStack: Array<Record<string, AnyDrawingObject>>;
  redoStack: Array<Record<string, AnyDrawingObject>>;

  // Actions
  setTool: (tool: DrawingToolType) => void;
  setStroke: (updates: Partial<StrokeStyle>) => void;
  setPenPreset: (preset: 'ballpoint' | 'fountain' | 'chalk' | 'highlighter') => void;
  setFill: (updates: Partial<FillStyle>) => void;
  setAutoShape: (enabled: boolean) => void;
  setLive3DSplit: (enabled: boolean) => void;
  setStrokePattern: (pattern: 'solid' | 'dashed' | 'dashdot') => void;
  setZoom: (zoom: number | ((prev: number) => number)) => void;
  setPan: (pan: Vector2D | ((prev: Vector2D) => Vector2D)) => void;
  setSnapToGrid: (enabled: boolean) => void;
  setSnapToGeometry: (enabled: boolean) => void;
  setCanvasBackground: (bg: 'technical' | 'dotted' | 'plain' | 'dark') => void;
  setBoardColor: (hex?: string) => void;
  setPolygonSides: (sides: number) => void;
  setTitle: (title: string) => void;
  loadTemplate: (templateName: 'triangle_inscribed' | 'pyramid_net' | 'bezier_curve') => void;

  // Object CRUD
  addObject: (obj: AnyDrawingObject) => void;
  updateObject: (id: string, updates: Partial<AnyDrawingObject>) => void;
  removeObject: (id: string) => void;
  selectObject: (id: string | null, multiSelect?: boolean) => void;
  clearSelection: () => void;

  // Node Editing
  selectNode: (selection: { objectId: string; nodeId: string; handle?: 'anchor' | 'in' | 'out' } | null) => void;
  updateNode: (objectId: string, nodeId: string, updates: Partial<BezierNode>) => void;
  convertNodeType: (objectId: string, nodeId: string, type: NodeType) => void;
  deleteNode: (objectId: string, nodeId: string) => void;

  // Sketch Recognition
  setRecognitionPrompt: (result: SketchRecognitionResult | null, strokeId?: string | null) => void;
  acceptSketchRecognition: () => void;
  acceptSketchRecognitionForStroke: (recognition: SketchRecognitionResult, strokeId: string) => AnyDrawingObject | null;
  dismissSketchRecognition: () => void;

  // 3D Modeling Action
  extrudeSelected: (height?: number, solidType?: 'pyramid' | 'prism' | 'plane' | 'custom_wireframe') => Polyhedron | null;
  setActiveExtrudedPolyhedron: (poly: Polyhedron | null) => void;

  // History
  undo: () => void;
  redo: () => void;
  commitHistory: () => void;

  // Document Helpers
  resetDocument: () => void;
  exportDocumentJson: () => string;
  importDocumentJson: (jsonStr: string) => void;

  // Multi-Board Management & Auto-Save
  addBoard: () => void;
  addCustomBoard: (name: string, doc: DrawingDocument) => void;
  switchBoard: (boardId: string) => void;
  deleteBoard: (boardId: string) => void;
  renameBoard: (boardId: string, name: string) => void;

  // Fast Geometry Construction Helpers
  addAltitudeToSelected: () => ShapeObject[] | null;
  addMedianToSelected: () => ShapeObject | null;
  addBisectorToSelected: () => ShapeObject | null;
  addCircumcircleToSelected: () => ShapeObject | null;
  addIncircleToSelected: () => ShapeObject | null;
}

const INITIAL_LAYER: DrawingLayer = {
  id: 'layer_1',
  name: 'Lớp Chính 1',
  visible: true,
  locked: false,
  opacity: 1.0,
  objectIds: [],
};

const INITIAL_DOC: DrawingDocument = {
  id: 'doc_' + Date.now(),
  title: 'Bản Dựng Toán Học & Phác Thảo',
  version: '2.0',
  layers: [INITIAL_LAYER],
  objects: {},
  activeLayerId: 'layer_1',
  selectedIds: [],
  activeNodeId: null,
  workplane: 'XY',
};

const STORAGE_BOARDS_KEY = 'ch_edtech_drawing_boards_v2';

function loadInitialBoards(): { boards: BoardTab[]; activeBoardId: string; activeDoc: DrawingDocument } {
  try {
    const raw = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_BOARDS_KEY) : null;
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.boards && Array.isArray(parsed.boards) && parsed.boards.length > 0) {
        // Sanitize objects to ensure all objects have valid stroke properties
        parsed.boards.forEach((b: any) => {
          if (b.document && b.document.objects) {
            Object.values(b.document.objects).forEach((obj: any) => {
              if (!obj.stroke) {
                obj.stroke = {
                  color: obj.fillColor || '#0284c7',
                  width: 2,
                  opacity: 1,
                  lineCap: 'round',
                  lineJoin: 'round',
                };
              }
            });
          }
        });

        const activeId = parsed.activeBoardId || parsed.boards[0].id;
        const activeTab = parsed.boards.find((b: any) => b.id === activeId) || parsed.boards[0];
        return {
          boards: parsed.boards,
          activeBoardId: activeTab.id,
          activeDoc: activeTab.document || INITIAL_DOC,
        };
      }
    }
  } catch (e) {
    console.warn('Failed to load boards from localStorage', e);
  }
  const defaultBoard: BoardTab = {
    id: 'board_1',
    name: 'Bảng 1',
    document: INITIAL_DOC,
  };
  return {
    boards: [defaultBoard],
    activeBoardId: 'board_1',
    activeDoc: INITIAL_DOC,
  };
}

function sanitizeBoardsForStorage(boards: BoardTab[]): BoardTab[] {
  return boards.map((b) => {
    const doc = b.document;
    if (!doc || !doc.objects) return b;
    const cleanObjects: Record<string, AnyDrawingObject> = {};
    for (const [id, obj] of Object.entries(doc.objects)) {
      if (obj.type === 'freehand_stroke') {
        const raw = obj.rawPoints || [];
        const step = raw.length > 100 ? Math.ceil(raw.length / 100) : 1;
        cleanObjects[id] = {
          ...obj,
          rawPoints: raw.filter((_, idx) => idx % step === 0),
          smoothedPoints: (obj.smoothedPoints || []).slice(0, 120),
        };
      } else {
        cleanObjects[id] = obj;
      }
    }
    return {
      ...b,
      document: {
        ...doc,
        objects: cleanObjects,
      },
    };
  });
}

let persistTimer: any = null;
function schedulePersistBoards(boards: BoardTab[], activeBoardId: string) {
  if (typeof window === 'undefined') return;
  clearTimeout(persistTimer);
  persistTimer = setTimeout(() => {
    try {
      const sanitized = sanitizeBoardsForStorage(boards);
      localStorage.setItem(STORAGE_BOARDS_KEY, JSON.stringify({ boards: sanitized, activeBoardId, updatedAt: Date.now() }));
    } catch (e) {
      console.warn('Could not persist boards to localStorage:', e);
    }
  }, 100);
}

const initialSaved = loadInitialBoards();

export const useDrawingStore = create<DrawingState>((set, get) => ({
  document: initialSaved.activeDoc,
  boards: initialSaved.boards,
  activeBoardId: initialSaved.activeBoardId,
  isAutoSaved: true,
  activeTool: 'pen',
  stroke: {
    color: '#38bdf8',
    width: 3,
    opacity: 1.0,
    lineCap: 'round',
    lineJoin: 'round',
  },
  fill: {
    color: '#0284c7',
    opacity: 0.15,
    enabled: false,
  },
  zoom: 1.0,
  pan: { x: 0, y: 0 },
  snapToGrid: false,
  snapToGeometry: true,
  gridSize: 20,
  canvasBackground: 'technical',
  polygonSides: 5,

  activeRecognition: null,
  recognizedStrokeId: null,
  autoShape: true,
  isLive3DSplit: true,
  strokePattern: 'solid',
  penPreset: 'ballpoint',
  activeExtrudedPolyhedron: null,

  undoStack: [],
  redoStack: [],

  setTool: (tool) => set({ activeTool: tool }),
  setStroke: (updates) => set((state) => ({ stroke: { ...state.stroke, ...updates } })),
  setPenPreset: (penPreset) =>
    set((state) => ({
      penPreset,
      stroke: {
        ...state.stroke,
        penPreset,
        opacity: penPreset === 'highlighter' ? 0.35 : 1.0,
      },
    })),
  setFill: (updates) => set((state) => ({ fill: { ...state.fill, ...updates } })),
  setAutoShape: (enabled) => set({ autoShape: enabled }),
  setLive3DSplit: (enabled) => set({ isLive3DSplit: enabled }),
  setStrokePattern: (pattern) => {
    let dashArray: number[] | undefined = undefined;
    if (pattern === 'dashed') dashArray = [8, 6];
    else if (pattern === 'dashdot') dashArray = [10, 4, 2, 4];
    set((state) => ({
      strokePattern: pattern,
      stroke: { ...state.stroke, dashArray },
    }));
  },
  setZoom: (zoom) =>
    set((state) => ({
      zoom: typeof zoom === 'function' ? Math.max(0.1, Math.min(5.0, zoom(state.zoom))) : Math.max(0.1, Math.min(5.0, zoom)),
    })),
  setPan: (pan) =>
    set((state) => ({
      pan: typeof pan === 'function' ? pan(state.pan) : pan,
    })),
  setSnapToGrid: (enabled) => set({ snapToGrid: enabled }),
  setSnapToGeometry: (enabled) => set({ snapToGeometry: enabled }),
  setCanvasBackground: (canvasBackground) => set({ canvasBackground }),
  setBoardColor: (hex) =>
    set((state) => {
      const nextDoc = { ...state.document, boardColor: hex };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: nextDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return { document: nextDoc, boards: nextBoards };
    }),
  setPolygonSides: (polygonSides) => set({ polygonSides }),
  setTitle: (title) =>
    set((state) => {
      const nextDoc = { ...state.document, title };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, name: title || b.name, document: nextDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return { document: nextDoc, boards: nextBoards };
    }),

  loadTemplate: (templateName) => {
    get().commitHistory();
    if (templateName === 'triangle_inscribed') {
      const pA = { x: 350, y: 480 };
      const pB = { x: 650, y: 480 };
      const pC = { x: 500, y: 220 };
      const cO = { x: 500, y: 390 };

      const triObj: AnyDrawingObject = {
        id: `tpl_tri_${Date.now()}`,
        name: 'Tam giác ABC',
        layerId: 'layer_1',
        visible: true,
        locked: false,
        zIndex: 1,
        type: 'bezier_path',
        stroke: { color: '#0284c7', width: 2.5, opacity: 1, lineCap: 'round', lineJoin: 'round' },
        fill: { color: '#38bdf8', opacity: 0.1, enabled: true },
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        isClosed: true,
        nodes: [
          { id: 'n_a', x: pA.x, y: pA.y, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
          { id: 'n_b', x: pB.x, y: pB.y, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
          { id: 'n_c', x: pC.x, y: pC.y, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
        ],
      };
      triObj.boundingBox = computeBoundingBox(triObj);

      const circleObj: AnyDrawingObject = {
        id: `tpl_circ_${Date.now()}`,
        name: 'Đường tròn ngoại tiếp (O)',
        layerId: 'layer_1',
        visible: true,
        locked: false,
        zIndex: 2,
        type: 'shape',
        shapeType: 'circle',
        stroke: { color: '#f59e0b', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' },
        fill: { color: '#f59e0b', opacity: 0.05, enabled: true },
        transform: { x: cO.x, y: cO.y, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { radius: 175 },
      };
      circleObj.boundingBox = computeBoundingBox(circleObj);

      set((state) => ({
        document: {
          ...state.document,
          title: 'Bài mẫu: Tam giác nội tiếp đường tròn',
          objects: {
            [triObj.id]: triObj,
            [circleObj.id]: circleObj,
          },
          selectedIds: [triObj.id],
        },
      }));
    } else if (templateName === 'bezier_curve') {
      const bObj: AnyDrawingObject = {
        id: `tpl_bez_${Date.now()}`,
        name: 'Đường cong Bézier đối xứng',
        layerId: 'layer_1',
        visible: true,
        locked: false,
        zIndex: 1,
        type: 'bezier_path',
        stroke: { color: '#8b5cf6', width: 3, opacity: 1, lineCap: 'round', lineJoin: 'round' },
        fill: { color: '#a78bfa', opacity: 0.15, enabled: true },
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        isClosed: true,
        nodes: [
          { id: 'nb_1', x: 400, y: 400, handleIn: { x: -60, y: 40 }, handleOut: { x: 60, y: -40 }, type: 'smooth' },
          { id: 'nb_2', x: 600, y: 300, handleIn: { x: -50, y: -50 }, handleOut: { x: 50, y: 50 }, type: 'smooth' },
          { id: 'nb_3', x: 550, y: 500, handleIn: { x: 40, y: 60 }, handleOut: { x: -40, y: -60 }, type: 'symmetric' },
        ],
      };
      bObj.boundingBox = computeBoundingBox(bObj);

      set((state) => ({
        document: {
          ...state.document,
          title: 'Bài mẫu: Đường cong Bézier tham số',
          objects: { [bObj.id]: bObj },
          selectedIds: [bObj.id],
        },
      }));
    }
  },

  commitHistory: () => {
    const currentObjects = { ...get().document.objects };
    set((state) => ({
      undoStack: [...state.undoStack.slice(-40), currentObjects],
      redoStack: [],
    }));
  },

  addObject: (obj) => {
    get().commitHistory();
    const box = computeBoundingBox(obj);
    const finalized = { ...obj, boundingBox: box };

    set((state) => {
      const newDoc: DrawingDocument = {
        ...state.document,
        objects: {
          ...state.document.objects,
          [finalized.id]: finalized,
        },
        selectedIds: [finalized.id],
      };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: newDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return {
        document: newDoc,
        boards: nextBoards,
        isAutoSaved: true,
      };
    });
  },

  updateObject: (id, updates) => {
    set((state) => {
      const existing = state.document.objects[id];
      if (!existing) return state;
      const updated = { ...existing, ...updates } as AnyDrawingObject;
      updated.boundingBox = computeBoundingBox(updated);
      const newDoc: DrawingDocument = {
        ...state.document,
        objects: {
          ...state.document.objects,
          [id]: updated,
        },
      };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: newDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return {
        document: newDoc,
        boards: nextBoards,
        isAutoSaved: true,
      };
    });
  },

  removeObject: (id) => {
    get().commitHistory();
    set((state) => {
      const copy = { ...state.document.objects };
      delete copy[id];
      const newDoc: DrawingDocument = {
        ...state.document,
        objects: copy,
        selectedIds: state.document.selectedIds.filter((sid) => sid !== id),
        activeNodeId: state.document.activeNodeId?.objectId === id ? null : state.document.activeNodeId,
      };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: newDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return {
        document: newDoc,
        boards: nextBoards,
        isAutoSaved: true,
      };
    });
  },

  selectObject: (id, multiSelect = false) => {
    set((state) => {
      if (!id) {
        return { document: { ...state.document, selectedIds: [], activeNodeId: null } };
      }
      if (multiSelect) {
        const exists = state.document.selectedIds.includes(id);
        const newSel = exists
          ? state.document.selectedIds.filter((sid) => sid !== id)
          : [...state.document.selectedIds, id];
        return { document: { ...state.document, selectedIds: newSel } };
      }
      return { document: { ...state.document, selectedIds: [id], activeNodeId: null } };
    });
  },

  clearSelection: () => {
    set((state) => ({
      document: {
        ...state.document,
        selectedIds: [],
        activeNodeId: null,
      },
    }));
  },

  selectNode: (selection) => {
    set((state) => ({
      document: {
        ...state.document,
        activeNodeId: selection,
      },
    }));
  },

  updateNode: (objectId, nodeId, updates) => {
    set((state) => {
      const obj = state.document.objects[objectId];
      if (!obj || obj.type !== 'bezier_path') return state;

      const newNodes = obj.nodes.map((n) => {
        if (n.id !== nodeId) return n;
        const updated = { ...n, ...updates };

        // Maintain tangent constraints based on NodeType
        if (updated.type === 'smooth') {
          // If handleOut moved, align handleIn
          if (updates.handleOut) {
            const magIn = Math.hypot(n.handleIn.x, n.handleIn.y) || 20;
            const magOut = Math.hypot(updated.handleOut.x, updated.handleOut.y) || 1;
            updated.handleIn = {
              x: (-updated.handleOut.x / magOut) * magIn,
              y: (-updated.handleOut.y / magOut) * magIn,
            };
          }
        } else if (updated.type === 'symmetric') {
          if (updates.handleOut) {
            updated.handleIn = {
              x: -updated.handleOut.x,
              y: -updated.handleOut.y,
            };
          }
        }
        return updated;
      });

      const updatedObj = { ...obj, nodes: newNodes };
      updatedObj.boundingBox = computeBoundingBox(updatedObj);

      return {
        document: {
          ...state.document,
          objects: {
            ...state.document.objects,
            [objectId]: updatedObj,
          },
        },
      };
    });
  },

  convertNodeType: (objectId, nodeId, type) => {
    get().updateNode(objectId, nodeId, { type });
  },

  deleteNode: (objectId, nodeId) => {
    get().commitHistory();
    set((state) => {
      const obj = state.document.objects[objectId];
      if (!obj || obj.type !== 'bezier_path') return state;
      if (obj.nodes.length <= 2) return state; // Keep at least 2 nodes

      const newNodes = obj.nodes.filter((n) => n.id !== nodeId);
      const updatedObj = { ...obj, nodes: newNodes };
      updatedObj.boundingBox = computeBoundingBox(updatedObj);

      return {
        document: {
          ...state.document,
          objects: {
            ...state.document.objects,
            [objectId]: updatedObj,
          },
          activeNodeId: null,
        },
      };
    });
  },

  setRecognitionPrompt: (result, strokeId = null) => {
    set({
      activeRecognition: result,
      recognizedStrokeId: strokeId || null,
    });
  },

  acceptSketchRecognition: () => {
    const { activeRecognition, recognizedStrokeId, document } = get();
    if (!activeRecognition || !recognizedStrokeId) return;

    const stroke = document.objects[recognizedStrokeId];
    if (!stroke || stroke.type !== 'freehand_stroke') return;

    get().commitHistory();

    const box = stroke.boundingBox || computeBoundingBox(stroke);
    const newId = `recognized_${Date.now()}`;

    let converted: AnyDrawingObject;

    if (activeRecognition.type === 'circle') {
      converted = {
        id: newId,
        name: `Đường tròn ${box.width / 2}px`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'circle',
        stroke: { ...stroke.stroke, color: '#38bdf8', width: 2.5 },
        fill: { color: '#0284c7', opacity: 0.1, enabled: true },
        transform: { x: box.centerX, y: box.centerY, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { radius: box.width / 2 },
      };
    } else if (activeRecognition.type === 'rect') {
      converted = {
        id: newId,
        name: `Hình chữ nhật ${Math.round(box.width)}x${Math.round(box.height)}`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'rect',
        stroke: { ...stroke.stroke, color: '#10b981', width: 2.5 },
        fill: { color: '#059669', opacity: 0.1, enabled: true },
        transform: { x: box.minX, y: box.minY, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { width: box.width, height: box.height },
      };
    } else if (activeRecognition.type === 'triangle') {
      converted = {
        id: newId,
        name: `Tam giác ABC`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'bezier_path',
        stroke: { ...stroke.stroke, color: '#f59e0b', width: 2.5 },
        fill: { color: '#d97706', opacity: 0.15, enabled: true },
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        isClosed: true,
        nodes: [
          { id: 'n1', x: box.centerX, y: box.minY, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
          { id: 'n2', x: box.maxX, y: box.maxY, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
          { id: 'n3', x: box.minX, y: box.maxY, handleIn: { x: 0, y: 0 }, handleOut: { x: 0, y: 0 }, type: 'corner' },
        ],
      };
    } else {
      // Segment
      const pts = stroke.rawPoints;
      converted = {
        id: newId,
        name: `Đoạn thẳng AB`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'line',
        stroke: { ...stroke.stroke, color: '#6366f1', width: 2.5 },
        transform: { x: pts[0].x, y: pts[0].y, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { x2: pts[pts.length - 1].x, y2: pts[pts.length - 1].y },
      };
    }

    converted.boundingBox = computeBoundingBox(converted);

    set((state) => {
      const objects = { ...state.document.objects };
      delete objects[recognizedStrokeId]; // Replace raw freehand with geometric shape
      objects[newId] = converted;
      const newDoc = {
        ...state.document,
        objects,
        selectedIds: [newId],
      };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: newDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);

      return {
        document: newDoc,
        boards: nextBoards,
        activeRecognition: null,
        recognizedStrokeId: null,
      };
    });
  },

  acceptSketchRecognitionForStroke: (recognition, strokeId) => {
    const { document } = get();
    const stroke = document.objects[strokeId];
    if (!stroke || stroke.type !== 'freehand_stroke') return null;

    get().commitHistory();

    const box = stroke.boundingBox || computeBoundingBox(stroke);
    const newId = `recognized_${Date.now()}`;
    let converted: AnyDrawingObject;

    const strokeProps = stroke.stroke || {
      color: '#38bdf8',
      width: 2.5,
      opacity: 1,
      lineCap: 'round',
      lineJoin: 'round',
    };

    const candidates: Vector2D[] = [];
    Object.values(document.objects).forEach((o) => {
      if (o.id === strokeId) return;
      if (o.type === 'shape' && o.shapeType === 'line') {
        candidates.push({ x: o.transform.x, y: o.transform.y });
        candidates.push({ x: o.params.x2 ?? o.transform.x, y: o.params.y2 ?? o.transform.y });
      } else if (o.type === 'shape' && o.params.vertices) {
        candidates.push(...o.params.vertices);
      } else if (o.type === 'shape' && (o.shapeType === 'rect' || o.shapeType === 'rounded_rect')) {
        const rx = o.transform.x;
        const ry = o.transform.y;
        const rw = o.params.width || 0;
        const rh = o.params.height || 0;
        candidates.push({ x: rx, y: ry }, { x: rx + rw, y: ry }, { x: rx + rw, y: ry + rh }, { x: rx, y: ry + rh });
      }
    });

    const snapToCorner = (pt: Vector2D) => {
      let best = pt;
      let minD = 38;
      candidates.forEach((c) => {
        const d = Math.hypot(c.x - pt.x, c.y - pt.y);
        if (d < minD) {
          minD = d;
          best = c;
        }
      });
      return best;
    };

    if (recognition.type === 'circle') {
      converted = {
        id: newId,
        name: `Đường tròn ${Math.round(box.width / 2)}px`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'circle',
        strokePattern: stroke.strokePattern,
        stroke: { ...strokeProps, color: strokeProps.color || '#38bdf8', width: strokeProps.width || 2.5 },
        fill: { color: strokeProps.color || '#0284c7', opacity: 0.1, enabled: true },
        transform: { x: box.centerX, y: box.centerY, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { radius: box.width / 2 },
      };
    } else if (recognition.type === 'rect') {
      converted = {
        id: newId,
        name: `Hình chữ nhật ${Math.round(box.width)}x${Math.round(box.height)}`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'rect',
        strokePattern: stroke.strokePattern,
        stroke: { ...strokeProps, color: strokeProps.color || '#10b981', width: strokeProps.width || 2.5 },
        fill: { color: strokeProps.color || '#059669', opacity: 0.1, enabled: true },
        transform: { x: box.minX, y: box.minY, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { width: box.width, height: box.height },
      };
    } else if (recognition.type === 'triangle' || recognition.type === 'polygon') {
      const detected = recognition.detectedVertices;
      const rawVerts =
        detected && detected.length >= 3
          ? detected
          : recognition.type === 'triangle'
          ? [
              { x: box.centerX, y: box.minY },
              { x: box.maxX, y: box.maxY },
              { x: box.minX, y: box.maxY },
            ]
          : [
              { x: box.minX + box.width * 0.18, y: box.minY },
              { x: box.maxX, y: box.minY },
              { x: box.maxX - box.width * 0.18, y: box.maxY },
              { x: box.minX, y: box.maxY },
            ];
      const verts = rawVerts.map(snapToCorner);
      const labels = verts.map((_, idx) => String.fromCharCode(65 + (idx % 26)));
      converted = {
        id: newId,
        name: verts.length === 3 ? `Tam giác ABC` : verts.length === 4 ? `Tứ giác ABCD` : `Đa giác ${verts.length} đỉnh`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'polygon',
        strokePattern: stroke.strokePattern,
        stroke: { ...strokeProps, color: strokeProps.color || '#0284c7', width: strokeProps.width || 2.5 },
        fill: { color: strokeProps.color || '#0284c7', opacity: 0.1, enabled: true },
        transform: { x: verts[0].x, y: verts[0].y, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { vertices: verts, sides: verts.length, vertexLabels: labels },
      };
    } else {
      // Straight Segment: weld endpoints onto nearby existing vertices within 28px!
      const pts = stroke.rawPoints || [{ x: box.minX, y: box.minY }, { x: box.maxX, y: box.maxY }];
      const p1 = snapToCorner({ x: pts[0]?.x ?? box.minX, y: pts[0]?.y ?? box.minY });
      const p2 = snapToCorner({ x: pts[pts.length - 1]?.x ?? box.maxX, y: pts[pts.length - 1]?.y ?? box.maxY });

      converted = {
        id: newId,
        name: `Đoạn thẳng`,
        layerId: stroke.layerId,
        visible: true,
        locked: false,
        zIndex: stroke.zIndex,
        type: 'shape',
        shapeType: 'line',
        strokePattern: stroke.strokePattern,
        stroke: { ...strokeProps, color: strokeProps.color || '#38bdf8', width: strokeProps.width || 2.5 },
        transform: { x: p1.x, y: p1.y, scaleX: 1, scaleY: 1, rotation: 0 },
        params: { x2: p2.x, y2: p2.y, dashed: stroke.strokePattern === 'dashed' || (strokeProps.dashArray && strokeProps.dashArray.length > 0) },
      };
    }

    converted.boundingBox = computeBoundingBox(converted);

    set((state) => {
      const objects = { ...state.document.objects };
      delete objects[strokeId];
      objects[newId] = converted;
      const newDoc = {
        ...state.document,
        objects,
      };
      const nextBoards = state.boards.map((b) =>
        b.id === state.activeBoardId ? { ...b, document: newDoc } : b
      );
      schedulePersistBoards(nextBoards, state.activeBoardId);
      return {
        document: newDoc,
        boards: nextBoards,
        activeRecognition: null,
        recognizedStrokeId: null,
      };
    });

    return converted;
  },

  dismissSketchRecognition: () => {
    set({
      activeRecognition: null,
      recognizedStrokeId: null,
    });
  },

  extrudeSelected: (height = 4.5, solidType?: 'pyramid' | 'prism' | 'plane' | 'custom_wireframe') => {
    const { document } = get();
    const allObjects = Object.values(document.objects);
    if (allObjects.length === 0) {
      return null;
    }

    // 1. Extract exact user-drawn 2D topology & graph
    const geom = extractSketchGeometry(allObjects);
    if (geom.vertices && geom.vertices.length >= 3) {
      const solid = buildCustomSolidFromVertices(geom, solidType, height);
      set({ activeExtrudedPolyhedron: solid });
      return solid;
    }

    // 2. Otherwise single closed 2D shape profile extrusion
    let selId = document.selectedIds[0];
    if (!selId) {
      selId = allObjects[allObjects.length - 1]?.id;
      if (selId) {
        set((state) => ({
          document: { ...state.document, selectedIds: [selId] },
        }));
      }
    }
    if (!selId) return null;
    const obj = document.objects[selId];
    if (!obj) return null;

    let profilePts: Vector2D[] = [];

    if (obj.type === 'bezier_path') {
      profilePts = obj.nodes.map((n) => ({ x: n.x, y: n.y }));
    } else if (obj.type === 'shape') {
      const box = obj.boundingBox || computeBoundingBox(obj);
      if (obj.shapeType === 'rect') {
        profilePts = [
          { x: box.minX, y: box.minY },
          { x: box.maxX, y: box.minY },
          { x: box.maxX, y: box.maxY },
          { x: box.minX, y: box.maxY },
        ];
      } else if (obj.shapeType === 'circle' || obj.shapeType === 'ellipse') {
        const segs = 16;
        const rx = box.width / 2;
        const ry = box.height / 2;
        for (let i = 0; i < segs; i++) {
          const a = (i / segs) * Math.PI * 2;
          profilePts.push({
            x: box.centerX + rx * Math.cos(a),
            y: box.centerY + ry * Math.sin(a),
          });
        }
      } else if (obj.shapeType === 'polygon' || (obj as any).shapeType === 'triangle') {
        profilePts = [
          { x: box.centerX, y: box.minY },
          { x: box.maxX, y: box.maxY },
          { x: box.minX, y: box.maxY },
        ];
      } else if (obj.shapeType === 'line') {
        // Fallback: If only 1 line was drawn, create textbook pyramid rather than flat sheet
        const solid = Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, height);
        (solid as any).label = '✨ Hình chóp S.ABCD (Khối Đa Diện Hoàn Chỉnh)';
        set({ activeExtrudedPolyhedron: solid });
        return solid;
      } else {
        profilePts = [
          { x: box.minX, y: box.minY },
          { x: box.maxX, y: box.minY },
          { x: box.maxX, y: box.maxY },
          { x: box.minX, y: box.maxY },
        ];
      }
    } else if (obj.type === 'freehand_stroke') {
      const raw = obj.smoothedPoints && obj.smoothedPoints.length >= 3 ? obj.smoothedPoints : obj.rawPoints;
      if (raw.length > 20) {
        const step = Math.ceil(raw.length / 16);
        profilePts = raw.filter((_, idx) => idx % step === 0).map((p) => ({ x: p.x, y: p.y }));
      } else {
        profilePts = raw.map((p) => ({ x: p.x, y: p.y }));
      }
      if (profilePts.length >= 3) {
        const first = profilePts[0];
        const last = profilePts[profilePts.length - 1];
        if (Math.hypot(first.x - last.x, first.y - last.y) > 10) {
          profilePts.push({ x: first.x, y: first.y });
        }
      }
    }

    if (profilePts.length < 3) {
      const solid = Polyhedron.createRegularSquarePyramid('pyr_s_abcd', 4, height);
      (solid as any).label = '✨ Hình chóp S.ABCD (Chuẩn SGK)';
      set({ activeExtrudedPolyhedron: solid });
      return solid;
    }

    const solid = extrudeProfile(profilePts, {
      height,
      workplane: 'XZ',
      label: `Khối 3D (${obj.name || 'Vừa vẽ'})`,
      color: '#38bdf8',
    });

    set({ activeExtrudedPolyhedron: solid });
    return solid;
  },

  setActiveExtrudedPolyhedron: (poly) => {
    set({ activeExtrudedPolyhedron: poly });
  },

  undo: () => {
    const { undoStack, document, redoStack, boards, activeBoardId } = get();
    if (undoStack.length === 0) return;

    const previousObjects = undoStack[undoStack.length - 1];
    const newUndo = undoStack.slice(0, -1);
    const newDoc = {
      ...document,
      objects: previousObjects,
      selectedIds: [],
      activeNodeId: null,
    };
    const nextBoards = boards.map((b) => (b.id === activeBoardId ? { ...b, document: newDoc } : b));
    schedulePersistBoards(nextBoards, activeBoardId);

    set({
      undoStack: newUndo,
      redoStack: [...redoStack, { ...document.objects }],
      document: newDoc,
      boards: nextBoards,
    });
  },

  redo: () => {
    const { redoStack, document, undoStack, boards, activeBoardId } = get();
    if (redoStack.length === 0) return;

    const nextObjects = redoStack[redoStack.length - 1];
    const newRedo = redoStack.slice(0, -1);
    const newDoc = {
      ...document,
      objects: nextObjects,
    };
    const nextBoards = boards.map((b) => (b.id === activeBoardId ? { ...b, document: newDoc } : b));
    schedulePersistBoards(nextBoards, activeBoardId);

    set({
      undoStack: [...undoStack, { ...document.objects }],
      redoStack: newRedo,
      document: newDoc,
      boards: nextBoards,
    });
  },

  resetDocument: () => {
    const { boards, activeBoardId } = get();
    const newDoc = {
      ...INITIAL_DOC,
      id: 'doc_' + Date.now(),
    };
    const nextBoards = boards.map((b) => (b.id === activeBoardId ? { ...b, document: newDoc } : b));
    schedulePersistBoards(nextBoards, activeBoardId);

    set({
      document: newDoc,
      boards: nextBoards,
      undoStack: [],
      redoStack: [],
      activeRecognition: null,
      recognizedStrokeId: null,
      activeExtrudedPolyhedron: null,
    });
  },

  exportDocumentJson: () => {
    return JSON.stringify(get().document, null, 2);
  },

  importDocumentJson: (jsonStr: string) => {
    try {
      const parsed = JSON.parse(jsonStr);
      if (parsed.objects && parsed.layers) {
        set({
          document: parsed,
          undoStack: [],
          redoStack: [],
        });
      }
    } catch (e) {
      console.error('Invalid document JSON', e);
    }
  },

  // Multi-Board Management & Auto-Save
  addBoard: () => {
    const current = get();
    const nextNum = current.boards.length + 1;
    const newBoardId = `board_${Date.now()}`;
    const newDoc: DrawingDocument = {
      ...INITIAL_DOC,
      id: `doc_${Date.now()}`,
      title: `Bản Dựng ${nextNum}`,
      objects: {},
      selectedIds: [],
    };
    const newBoard: BoardTab = {
      id: newBoardId,
      name: `Bảng ${nextNum}`,
      document: newDoc,
    };
    const nextBoards = [...current.boards, newBoard];
    schedulePersistBoards(nextBoards, newBoardId);
    set({
      boards: nextBoards,
      activeBoardId: newBoardId,
      document: newDoc,
      undoStack: [],
      redoStack: [],
      activeRecognition: null,
      recognizedStrokeId: null,
      isAutoSaved: true,
    });
  },

  addCustomBoard: (name: string, doc: DrawingDocument) => {
    const current = get();
    const newBoardId = `board_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
    const newBoard: BoardTab = {
      id: newBoardId,
      name,
      document: doc,
    };
    const nextBoards = [...current.boards, newBoard];
    schedulePersistBoards(nextBoards, newBoardId);
    set({
      boards: nextBoards,
      activeBoardId: newBoardId,
      document: doc,
      undoStack: [],
      redoStack: [],
      activeRecognition: null,
      recognizedStrokeId: null,
      isAutoSaved: true,
    });
  },

  switchBoard: (boardId: string) => {
    const current = get();
    if (boardId === current.activeBoardId) return;
    const targetBoard = current.boards.find((b) => b.id === boardId);
    if (!targetBoard) return;

    // Save current document to active board
    const updatedBoards = current.boards.map((b) =>
      b.id === current.activeBoardId ? { ...b, document: current.document } : b
    );
    schedulePersistBoards(updatedBoards, boardId);

    set({
      boards: updatedBoards,
      activeBoardId: boardId,
      document: targetBoard.document,
      undoStack: [],
      redoStack: [],
      activeRecognition: null,
      recognizedStrokeId: null,
      isAutoSaved: true,
    });
  },

  deleteBoard: (boardId: string) => {
    const current = get();
    if (current.boards.length <= 1) return;
    const nextBoards = current.boards.filter((b) => b.id !== boardId);
    const nextActiveId = current.activeBoardId === boardId ? nextBoards[0].id : current.activeBoardId;
    const nextActiveDoc = nextBoards.find((b) => b.id === nextActiveId)!.document;
    schedulePersistBoards(nextBoards, nextActiveId);

    set({
      boards: nextBoards,
      activeBoardId: nextActiveId,
      document: nextActiveDoc,
      undoStack: [],
      redoStack: [],
      isAutoSaved: true,
    });
  },

  renameBoard: (boardId: string, name: string) => {
    const current = get();
    const nextBoards = current.boards.map((b) => (b.id === boardId ? { ...b, name } : b));
    schedulePersistBoards(nextBoards, current.activeBoardId);
    set({ boards: nextBoards });
  },

  // Instant Geometric Construction Helpers
  addAltitudeToSelected: () => {
    const current = get();
    const selId = current.document.selectedIds[0];
    let targetObj: ShapeObject | null = null;
    if (selId && current.document.objects[selId]?.type === 'shape') {
      targetObj = current.document.objects[selId] as ShapeObject;
    } else {
      targetObj =
        (Object.values(current.document.objects).find(
          (o) => o.type === 'shape' && (o.shapeType === 'polygon' || (o.shapeType as any) === 'triangle')
        ) as ShapeObject) || null;
    }

    if (!targetObj || !targetObj.params.vertices || targetObj.params.vertices.length < 3) return null;
    const verts = targetObj.params.vertices;
    const labels = targetObj.params.vertexLabels || ['A', 'B', 'C'];
    const res = constructAltitude(verts[0], verts[1], verts[2], labels[0], 'H', targetObj.stroke);

    current.commitHistory();
    current.addObject(res.altitudeSegment);
    current.addObject(res.rightAngleMarker);
    return [res.altitudeSegment, res.rightAngleMarker];
  },

  addMedianToSelected: () => {
    const current = get();
    const selId = current.document.selectedIds[0];
    let targetObj: ShapeObject | null = null;
    if (selId && current.document.objects[selId]?.type === 'shape') {
      targetObj = current.document.objects[selId] as ShapeObject;
    } else {
      targetObj =
        (Object.values(current.document.objects).find(
          (o) => o.type === 'shape' && (o.shapeType === 'polygon' || (o.shapeType as any) === 'triangle')
        ) as ShapeObject) || null;
    }

    if (!targetObj || !targetObj.params.vertices || targetObj.params.vertices.length < 3) return null;
    const verts = targetObj.params.vertices;
    const labels = targetObj.params.vertexLabels || ['A', 'B', 'C'];
    const res = constructMedian(verts[0], verts[1], verts[2], labels[0], 'M');

    current.commitHistory();
    current.addObject(res.medianSegment);
    return res.medianSegment;
  },

  addBisectorToSelected: () => {
    const current = get();
    const selId = current.document.selectedIds[0];
    let targetObj: ShapeObject | null = null;
    if (selId && current.document.objects[selId]?.type === 'shape') {
      targetObj = current.document.objects[selId] as ShapeObject;
    } else {
      targetObj =
        (Object.values(current.document.objects).find(
          (o) => o.type === 'shape' && (o.shapeType === 'polygon' || (o.shapeType as any) === 'triangle')
        ) as ShapeObject) || null;
    }

    if (!targetObj || !targetObj.params.vertices || targetObj.params.vertices.length < 3) return null;
    const verts = targetObj.params.vertices;
    const labels = targetObj.params.vertexLabels || ['A', 'B', 'C'];
    const res = constructAngleBisector(verts[0], verts[1], verts[2], labels[0], 'D');

    current.commitHistory();
    current.addObject(res.bisectorSegment);
    return res.bisectorSegment;
  },

  addCircumcircleToSelected: () => {
    const current = get();
    const selId = current.document.selectedIds[0];
    let targetObj: ShapeObject | null = null;
    if (selId && current.document.objects[selId]?.type === 'shape') {
      targetObj = current.document.objects[selId] as ShapeObject;
    } else {
      targetObj =
        (Object.values(current.document.objects).find(
          (o) => o.type === 'shape' && (o.shapeType === 'polygon' || (o.shapeType as any) === 'triangle')
        ) as ShapeObject) || null;
    }

    if (!targetObj || !targetObj.params.vertices || targetObj.params.vertices.length < 3) return null;
    const verts = targetObj.params.vertices;
    const res = constructCircumcircle(verts[0], verts[1], verts[2]);
    if (!res) return null;

    current.commitHistory();
    current.addObject(res.circleObject);
    return res.circleObject;
  },

  addIncircleToSelected: () => {
    const current = get();
    const selId = current.document.selectedIds[0];
    let targetObj: ShapeObject | null = null;
    if (selId && current.document.objects[selId]?.type === 'shape') {
      targetObj = current.document.objects[selId] as ShapeObject;
    } else {
      targetObj =
        (Object.values(current.document.objects).find(
          (o) => o.type === 'shape' && (o.shapeType === 'polygon' || (o.shapeType as any) === 'triangle')
        ) as ShapeObject) || null;
    }

    if (!targetObj || !targetObj.params.vertices || targetObj.params.vertices.length < 3) return null;
    const verts = targetObj.params.vertices;
    const res = constructIncircle(verts[0], verts[1], verts[2]);
    if (!res) return null;

    current.commitHistory();
    current.addObject(res.circleObject);
    return res.circleObject;
  },
}));

if (typeof window !== 'undefined') {
  (window as any).__CH_DRAWING_STORE__ = useDrawingStore;
}

