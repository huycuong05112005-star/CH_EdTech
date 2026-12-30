import { create } from 'zustand';
import { WorkspaceMode } from '../pages/workspace/WorkspaceModes';
import { Tool2D, PointElement2D, SegmentElement2D, LineElement2D, CircleElement2D, ArcElement2D, PolygonElement2D } from '../pages/workspace/GeometryCanvas2D';

export interface MathFunctionItem {
  id: string;
  name: string;
  expression: string;
  color: string;
  visible: boolean;
}

export interface WorkspaceSceneData {
  version: string;
  timestamp: string;
  mode: WorkspaceMode;
  points: PointElement2D[];
  segments: SegmentElement2D[];
  lines: LineElement2D[];
  circles: CircleElement2D[];
  arcs: ArcElement2D[];
  polygons: PolygonElement2D[];
  parameters: Record<string, number>;
  functions: MathFunctionItem[];
}

interface WorkspaceState {
  // Mode & Tools
  mode: WorkspaceMode;
  tool2D: Tool2D;
  toolStatus: string;
  active3DPreset?: string;
  isTopMenusHidden: boolean;
  setMode: (mode: WorkspaceMode) => void;
  setTool2D: (tool: Tool2D) => void;
  setToolStatus: (status: string) => void;
  setActive3DPreset: (preset: string) => void;
  setTopMenusHidden: (hidden: boolean) => void;
  toggleTopMenus: () => void;

  // Global Algebra Parameters (e.g. a = 1, m = 2) shared with Graphing & 2D Geometry
  parameters: Record<string, number>;
  setParameter: (name: string, value: number) => void;
  removeParameter: (name: string) => void;

  // Global Functions (e.g. f(x) = x^2 - 4)
  functions: MathFunctionItem[];
  addFunction: (fn: MathFunctionItem) => void;
  updateFunction: (id: string, updates: Partial<MathFunctionItem>) => void;
  removeFunction: (id: string) => void;

  // Selected Elements (for inspection, property adjustment, deletion)
  selectedIds: string[];
  selectElement: (id: string, multiSelect?: boolean) => void;
  clearSelection: () => void;

  // Import / Export (.chmath JSON)
  exportScene: () => WorkspaceSceneData;
  importScene: (data: Partial<WorkspaceSceneData>) => void;
}

export const useWorkspaceStore = create<WorkspaceState>((set, get) => ({
  mode: 'freeform-draw',
  tool2D: 'select',
  toolStatus: '',
  active3DPreset: undefined,
  isTopMenusHidden: false,
  setMode: (mode) => set({ mode }),
  setTool2D: (tool2D) => set({ tool2D }),
  setToolStatus: (toolStatus) => set({ toolStatus }),
  setActive3DPreset: (active3DPreset) => set({ active3DPreset }),
  setTopMenusHidden: (isTopMenusHidden) => set({ isTopMenusHidden }),
  toggleTopMenus: () => set((s) => ({ isTopMenusHidden: !s.isTopMenusHidden })),

  parameters: {
    a: 1,
    b: 0,
    c: -1,
    m: 2,
  },
  setParameter: (name, value) =>
    set((state) => ({
      parameters: { ...state.parameters, [name]: value },
    })),
  removeParameter: (name) =>
    set((state) => {
      const copy = { ...state.parameters };
      delete copy[name];
      return { parameters: copy };
    }),

  functions: [
    { id: 'f1', name: 'f(x)', expression: 'x^2 - 2*x - 1', color: '#3b82f6', visible: true },
    { id: 'f2', name: 'g(x)', expression: 'sin(x)', color: '#10b981', visible: false },
  ],
  addFunction: (fn) =>
    set((state) => ({
      functions: [...state.functions, fn],
    })),
  updateFunction: (id, updates) =>
    set((state) => ({
      functions: state.functions.map((fn) => (fn.id === id ? { ...fn, ...updates } : fn)),
    })),
  removeFunction: (id) =>
    set((state) => ({
      functions: state.functions.filter((fn) => fn.id !== id),
    })),

  selectedIds: [],
  selectElement: (id, multiSelect = false) =>
    set((state) => ({
      selectedIds: multiSelect
        ? state.selectedIds.includes(id)
          ? state.selectedIds.filter((item) => item !== id)
          : [...state.selectedIds, id]
        : [id],
    })),
  clearSelection: () => set({ selectedIds: [] }),

  exportScene: () => {
    const s = get();
    return {
      version: '1.0.0',
      timestamp: new Date().toISOString(),
      mode: s.mode,
      points: [],
      segments: [],
      lines: [],
      circles: [],
      arcs: [],
      polygons: [],
      parameters: s.parameters,
      functions: s.functions,
    };
  },
  importScene: (data) => {
    set((state) => ({
      mode: data.mode || state.mode,
      parameters: data.parameters || state.parameters,
      functions: data.functions || state.functions,
    }));
  },
}));

if (typeof window !== 'undefined') {
  (window as any).__CH_WORKSPACE_STORE__ = useWorkspaceStore;
}

