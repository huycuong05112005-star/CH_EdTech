// ==============================================================================
// CH EdTech — High-Performance Multi-Lesson Notebook Engine & Cached Paper Renderer
// Supports multi-lesson & multi-page notebooks, 6 cached CanvasPattern paper styles,
// and midpoint quadratic Bézier smooth ink rendering.
// ==============================================================================

export type PaperStyle = 'chalkboard' | 'white' | 'dot' | 'grid' | 'lined' | 'oxy';

export interface WhiteboardElement {
  id: string;
  type: 'freehand' | 'highlighter' | 'line' | 'plane' | 'rect' | 'circle' | 'text';
  points: { x: number; y: number }[];
  color: string;
  lineWidth: number;
  isDashed: boolean;
  fillColor?: string;
  fillOpacity?: number;
  text?: string;
  label?: string;
  fontSize?: number;
}

export interface NotebookPage {
  id: string;
  title: string;
  paperStyle: PaperStyle;
  elements: WhiteboardElement[];
}

export interface NotebookLesson {
  id: string;
  title: string;
  updatedAt: number;
  pages: NotebookPage[];
  activePageId: string;
}

export interface NotebookState {
  lessons: NotebookLesson[];
  activeLessonId: string;
}

const STORAGE_NOTEBOOK_KEY = 'ch_edtech_notebook_v3';
const LEGACY_WHITEBOARD_KEY = 'ch_edtech_whiteboard_elements_v2';

export function createBlankPage(index: number, paperStyle: PaperStyle = 'chalkboard'): NotebookPage {
  return {
    id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: `Trang ${index}`,
    paperStyle,
    elements: [],
  };
}

export function createDefaultLesson(title: string, paperStyle: PaperStyle = 'chalkboard', initialElements: WhiteboardElement[] = []): NotebookLesson {
  const firstPage: NotebookPage = {
    id: `page_${Date.now()}`,
    title: 'Trang 1',
    paperStyle,
    elements: initialElements,
  };
  return {
    id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title,
    updatedAt: Date.now(),
    pages: [firstPage],
    activePageId: firstPage.id,
  };
}

export function loadNotebookState(): NotebookState {
  try {
    const raw = localStorage.getItem(STORAGE_NOTEBOOK_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as NotebookState;
      if (parsed?.lessons?.length > 0) return parsed;
    }
    const legacy = localStorage.getItem(LEGACY_WHITEBOARD_KEY);
    const legacyElems = legacy ? (JSON.parse(legacy) as WhiteboardElement[]) : [];
    const lesson1 = createDefaultLesson('Bài 1: Hình Học Không Gian', 'chalkboard', Array.isArray(legacyElems) ? legacyElems : []);
    const lesson2 = createDefaultLesson('Bài 2: Hàm Số & Đạo Hàm', 'grid');
    return {
      lessons: [lesson1, lesson2],
      activeLessonId: lesson1.id,
    };
  } catch {
    const lesson1 = createDefaultLesson('Bài 1: Ghi Chép & Dựng Hình', 'chalkboard');
    return { lessons: [lesson1], activeLessonId: lesson1.id };
  }
}

export function persistNotebookState(state: NotebookState) {
  try {
    localStorage.setItem(STORAGE_NOTEBOOK_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota warnings
  }
}

const patternCache = new Map<string, CanvasPattern | null>();

function getPaperTilePattern(ctx: CanvasRenderingContext2D, style: PaperStyle): CanvasPattern | null {
  const cached = patternCache.get(style);
  if (cached !== undefined) return cached;

  const tile = document.createElement('canvas');
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  if (style === 'chalkboard') {
    tile.width = 36;
    tile.height = 36;
    tctx.fillStyle = '#0f172a';
    tctx.fillRect(0, 0, 36, 36);
    tctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
    tctx.fillRect(17, 17, 2, 2);
  } else if (style === 'dot') {
    tile.width = 28;
    tile.height = 28;
    tctx.fillStyle = '#fafaf9';
    tctx.fillRect(0, 0, 28, 28);
    tctx.fillStyle = '#cbd5e1';
    tctx.beginPath();
    tctx.arc(14, 14, 1.3, 0, Math.PI * 2);
    tctx.fill();
  } else if (style === 'grid' || style === 'oxy') {
    tile.width = 32;
    tile.height = 32;
    tctx.fillStyle = '#ffffff';
    tctx.fillRect(0, 0, 32, 32);
    tctx.strokeStyle = '#e2e8f0';
    tctx.lineWidth = 1;
    tctx.beginPath();
    tctx.moveTo(31.5, 0);
    tctx.lineTo(31.5, 32);
    tctx.moveTo(0, 31.5);
    tctx.lineTo(32, 31.5);
    tctx.stroke();
  } else if (style === 'lined') {
    tile.width = 32;
    tile.height = 36;
    tctx.fillStyle = '#fffdf7';
    tctx.fillRect(0, 0, 32, 36);
    tctx.strokeStyle = '#cbd5e1';
    tctx.lineWidth = 1;
    tctx.beginPath();
    tctx.moveTo(0, 35.5);
    tctx.lineTo(32, 35.5);
    tctx.stroke();
  } else {
    return null;
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  patternCache.set(style, pattern);
  return pattern;
}

/**
 * Draw notebook paper background in O(1) GPU pattern fill.
 */
export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: PaperStyle
) {
  if (style === 'white') {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    return;
  }

  const pat = getPaperTilePattern(ctx, style);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(0, 0, width, height);
  } else {
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, width, height);
  }

  // Optional left notebook margin line for lined paper
  if (style === 'lined') {
    ctx.save();
    ctx.strokeStyle = 'rgba(244, 63, 94, 0.35)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(76, 0);
    ctx.lineTo(76, height);
    ctx.stroke();
    ctx.restore();
  }

  // Optional centered Oxy axes for Cartesian graphing style
  if (style === 'oxy') {
    const cx = Math.round(width / 2);
    const cy = Math.round(height / 2);
    ctx.save();
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, cy);
    ctx.lineTo(width, cy);
    ctx.moveTo(cx, 0);
    ctx.lineTo(cx, height);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('O', cx - 14, cy + 16);
    ctx.fillText('x', width - 18, cy - 8);
    ctx.fillText('y', cx + 8, 18);
    ctx.restore();
  }
}

/**
 * Draw midpoint-smoothed quadratic Bézier ink path for zero-jaggedness writing.
 */
export function strokeSmoothQuadraticPath(
  ctx: CanvasRenderingContext2D,
  pts: { x: number; y: number }[]
) {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = (pts[i].x + pts[i + 1].x) * 0.5;
    const midY = (pts[i].y + pts[i + 1].y) * 0.5;
    ctx.quadraticCurveTo(pts[i].x, pts[i].y, midX, midY);
  }
  const last = pts[pts.length - 1];
  ctx.lineTo(last.x, last.y);
  ctx.stroke();
}

export function getDefaultInkForPaper(style: PaperStyle): string {
  return style === 'chalkboard' ? '#ffffff' : '#0f172a';
}
