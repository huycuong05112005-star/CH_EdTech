// ==============================================================================
// CH EdTech — High-Performance Multi-Lesson Notebook Engine & Cached Paper Renderer
// Supports multi-lesson & multi-page notebooks, .chnote import/export,
// variable-width calligraphy/ballpoint/chalk/highlighter inks, hit-testing,
// and 6 cached CanvasPattern paper styles.
// ==============================================================================

export type PaperStyle = 'chalkboard' | 'white' | 'dot' | 'grid' | 'lined' | 'oxy';

export type PenPreset = 'ballpoint' | 'fountain' | 'chalk' | 'highlighter';

export interface InkPoint {
  x: number;
  y: number;
  /** Optional stylus/velocity pressure in [0.2, 1.5] */
  p?: number;
}

export interface WhiteboardElement {
  id: string;
  type: 'freehand' | 'highlighter' | 'line' | 'arrow' | 'plane' | 'rect' | 'circle' | 'text' | 'image';
  points: InkPoint[];
  color: string;
  lineWidth: number;
  isDashed: boolean;
  penPreset?: PenPreset;
  opacity?: number;
  fillColor?: string;
  fillOpacity?: number;
  text?: string;
  label?: string;
  fontSize?: number;
  /** Embedded data URL for images and imported PDF pages */
  imageDataUrl?: string;
  imageWidth?: number;
  imageHeight?: number;
  /** Locked background PDF/worksheet image so eraser preserves it */
  locked?: boolean;
}

export interface NotebookPage {
  id: string;
  title: string;
  paperStyle: PaperStyle;
  boardColor?: string;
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

export interface ChNoteFilePayload {
  format: 'ch-edtech-notebook';
  version: 2;
  exportedAt: string;
  lesson: NotebookLesson;
}

const STORAGE_NOTEBOOK_KEY = 'ch_edtech_notebook_v3';
const LEGACY_WHITEBOARD_KEY = 'ch_edtech_whiteboard_elements_v2';

export function createBlankPage(
  index: number,
  paperStyle: PaperStyle = 'chalkboard',
  title?: string
): NotebookPage {
  return {
    id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    title: title || `Trang ${index}`,
    paperStyle,
    elements: [],
  };
}

export function createDefaultLesson(
  title: string,
  paperStyle: PaperStyle = 'chalkboard',
  initialElements: WhiteboardElement[] = []
): NotebookLesson {
  const firstPage: NotebookPage = {
    id: `page_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
    title: 'Trang 1',
    paperStyle,
    elements: initialElements,
  };
  return {
    id: `lesson_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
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
    const lesson1 = createDefaultLesson(
      'Bài 1: Hình Học Không Gian',
      'chalkboard',
      Array.isArray(legacyElems) ? legacyElems : []
    );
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

export function persistNotebookState(state: NotebookState): boolean {
  try {
    localStorage.setItem(STORAGE_NOTEBOOK_KEY, JSON.stringify(state));
    return true;
  } catch {
    // Ignore localStorage quota exceeded when large PDFs are attached
    return false;
  }
}

/**
 * Serialize the active lesson as a portable `.chnote` file and trigger browser download.
 */
export function exportLessonToChNote(lesson: NotebookLesson): void {
  const payload: ChNoteFilePayload = {
    format: 'ch-edtech-notebook',
    version: 2,
    exportedAt: new Date().toISOString(),
    lesson,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const safeName = (lesson.title || 'bai_giang')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${safeName}.chnote`;
  a.click();
  URL.revokeObjectURL(url);
}

/**
 * Parse and validate an imported `.chnote` / `.json` lesson file, assigning fresh IDs.
 */
export function parseChNoteFile(rawJson: string, fallbackTitle: string): NotebookLesson {
  const parsed = JSON.parse(rawJson) as Partial<ChNoteFilePayload> & Partial<NotebookLesson>;
  const sourceLesson = parsed.lesson && Array.isArray(parsed.lesson.pages) ? parsed.lesson : parsed;
  if (!sourceLesson || !Array.isArray(sourceLesson.pages) || sourceLesson.pages.length === 0) {
    throw new Error('File không đúng định dạng Sổ Tay CH EdTech (.chnote).');
  }

  const stamp = Date.now();
  const newPages: NotebookPage[] = sourceLesson.pages.map((p, idx) => ({
    id: `page_${stamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`,
    title: typeof p.title === 'string' && p.title.trim() ? p.title : `Trang ${idx + 1}`,
    paperStyle: (['chalkboard', 'white', 'dot', 'grid', 'lined', 'oxy'].includes(p.paperStyle as string)
      ? p.paperStyle
      : 'white') as PaperStyle,
    elements: Array.isArray(p.elements) ? p.elements : [],
  }));

  return {
    id: `lesson_${stamp}_${Math.random().toString(36).slice(2, 6)}`,
    title: (typeof sourceLesson.title === 'string' && sourceLesson.title.trim()) || fallbackTitle,
    updatedAt: stamp,
    pages: newPages,
    activePageId: newPages[0].id,
  };
}

const patternCache = new Map<string, CanvasPattern | null>();

/**
 * Determine whether a hex color (#rrggbb) is visually dark so ink & grid lines auto-contrast.
 */
export function isDarkHexColor(hex?: string | null): boolean {
  if (!hex || !hex.startsWith('#')) return false;
  const clean = hex.slice(1);
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return false;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

export const BOARD_COLOR_PRESETS: { hex: string; label: string }[] = [
  { hex: '#0f172a', label: 'Bảng đen than' },
  { hex: '#14452f', label: 'Bảng xanh trường học' },
  { hex: '#0b2545', label: 'Bảng xanh navy' },
  { hex: '#ffffff', label: 'Bảng trắng tinh' },
  { hex: '#fef9ef', label: 'Giấy kem dịu mắt' },
];

function resolveBoardBgColor(style: PaperStyle, customBgColor?: string): string {
  if (customBgColor) return customBgColor;
  if (style === 'chalkboard') return '#0f172a';
  if (style === 'dot') return '#fafaf9';
  if (style === 'lined') return '#fffdf7';
  return '#ffffff';
}

function getPaperTilePattern(
  ctx: CanvasRenderingContext2D,
  style: PaperStyle,
  customBgColor?: string
): CanvasPattern | null {
  const bgHex = resolveBoardBgColor(style, customBgColor);
  const cacheKey = `${style}__${bgHex}`;
  const cached = patternCache.get(cacheKey);
  if (cached !== undefined) return cached;

  const isDark = isDarkHexColor(bgHex);
  const tile = document.createElement('canvas');
  const tctx = tile.getContext('2d');
  if (!tctx) return null;

  if (style === 'chalkboard') {
    tile.width = 36;
    tile.height = 36;
    tctx.fillStyle = bgHex;
    tctx.fillRect(0, 0, 36, 36);
    tctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.07)' : 'rgba(15, 23, 42, 0.08)';
    tctx.fillRect(17, 17, 2, 2);
  } else if (style === 'dot') {
    tile.width = 28;
    tile.height = 28;
    tctx.fillStyle = bgHex;
    tctx.fillRect(0, 0, 28, 28);
    tctx.fillStyle = isDark ? 'rgba(255, 255, 255, 0.22)' : '#cbd5e1';
    tctx.beginPath();
    tctx.arc(14, 14, 1.3, 0, Math.PI * 2);
    tctx.fill();
  } else if (style === 'grid' || style === 'oxy') {
    tile.width = 32;
    tile.height = 32;
    tctx.fillStyle = bgHex;
    tctx.fillRect(0, 0, 32, 32);
    tctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.11)' : '#e2e8f0';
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
    tctx.fillStyle = bgHex;
    tctx.fillRect(0, 0, 32, 36);
    tctx.strokeStyle = isDark ? 'rgba(255, 255, 255, 0.14)' : '#cbd5e1';
    tctx.lineWidth = 1;
    tctx.beginPath();
    tctx.moveTo(0, 35.5);
    tctx.lineTo(32, 35.5);
    tctx.stroke();
  } else {
    return null;
  }

  const pattern = ctx.createPattern(tile, 'repeat');
  patternCache.set(cacheKey, pattern);
  return pattern;
}

/**
 * Draw notebook paper background in O(1) GPU pattern fill with optional custom board color.
 */
export function drawPaperBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  style: PaperStyle,
  customBgColor?: string,
  panX = 0,
  panY = 0,
  zoom = 1
) {
  const bgHex = resolveBoardBgColor(style, customBgColor);
  const isDark = isDarkHexColor(bgHex);

  ctx.fillStyle = bgHex;
  ctx.fillRect(0, 0, width, height);

  if (style === 'white') return;

  const visLeft = -panX / zoom;
  const visTop = -panY / zoom;
  const visW = width / zoom;
  const visH = height / zoom;

  ctx.save();
  ctx.translate(panX, panY);
  ctx.scale(zoom, zoom);

  const pat = getPaperTilePattern(ctx, style, bgHex);
  if (pat) {
    ctx.fillStyle = pat;
    ctx.fillRect(visLeft - 64, visTop - 64, visW + 128, visH + 128);
  }

  if (style === 'lined') {
    ctx.strokeStyle = isDark ? 'rgba(251, 113, 133, 0.45)' : 'rgba(244, 63, 94, 0.35)';
    ctx.lineWidth = 1.5 / zoom;
    ctx.beginPath();
    ctx.moveTo(76, visTop);
    ctx.lineTo(76, visTop + visH);
    ctx.stroke();
  }

  if (style === 'oxy') {
    const cx = Math.round(width / 2);
    const cy = Math.round(height / 2);
    ctx.strokeStyle = isDark ? 'rgba(226, 232, 240, 0.6)' : '#475569';
    ctx.lineWidth = 1.5 / zoom;
    ctx.beginPath();
    ctx.moveTo(visLeft, cy);
    ctx.lineTo(visLeft + visW, cy);
    ctx.moveTo(cx, visTop);
    ctx.lineTo(cx, visTop + visH);
    ctx.stroke();
    ctx.fillStyle = isDark ? '#e2e8f0' : '#334155';
    ctx.font = `bold ${Math.max(11, Math.round(12 / zoom))}px sans-serif`;
    ctx.fillText('O', cx - 14 / zoom, cy + 16 / zoom);
    ctx.fillText('x', visLeft + visW - 18 / zoom, cy - 8 / zoom);
    ctx.fillText('y', cx + 8 / zoom, visTop + 18 / zoom);
  }
  ctx.restore();
}

/**
 * Draw midpoint-smoothed quadratic Bézier ink path for zero-jaggedness writing.
 */
export function strokeSmoothQuadraticPath(
  ctx: CanvasRenderingContext2D,
  pts: InkPoint[]
) {
  if (pts.length === 0) return;
  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x, pts[0].y, Math.max(1, ctx.lineWidth / 2), 0, Math.PI * 2);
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

/**
 * Flexible ink stroke renderer supporting ballpoint, fountain (pressure/velocity),
 * chalk texture, and translucent highlighter.
 */
export function renderFlexibleInkStroke(
  ctx: CanvasRenderingContext2D,
  pts: InkPoint[],
  baseWidth: number,
  preset: PenPreset = 'ballpoint',
  color: string,
  isDashed: boolean
) {
  if (pts.length === 0) return;
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.setLineDash(isDashed ? [8, 6] : []);

  if (preset === 'highlighter') {
    ctx.globalAlpha = Math.min(ctx.globalAlpha, 0.34);
    ctx.lineWidth = baseWidth * 3.4;
    strokeSmoothQuadraticPath(ctx, pts);
    return;
  }

  if (preset === 'chalk') {
    ctx.globalAlpha = ctx.globalAlpha * 0.88;
    ctx.shadowColor = color;
    ctx.shadowBlur = 1.6;
    ctx.lineWidth = baseWidth * 1.15;
    strokeSmoothQuadraticPath(ctx, pts);
    ctx.shadowBlur = 0;
    return;
  }

  if (preset === 'fountain' && pts.length >= 3 && !isDashed) {
    // Expressive calligraphy strokes: thin on fast sweeps, thick on slow turns/pressure
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b = pts[i];
      const dist = Math.hypot(b.x - a.x, b.y - a.y);
      const pressure = b.p ?? Math.max(0.5, Math.min(1.42, 1.32 - dist / 26));
      ctx.lineWidth = Math.max(1, baseWidth * pressure);
      ctx.beginPath();
      if (i >= 2) {
        const prev = pts[i - 2];
        const m1x = (prev.x + a.x) * 0.5;
        const m1y = (prev.y + a.y) * 0.5;
        const m2x = (a.x + b.x) * 0.5;
        const m2y = (a.y + b.y) * 0.5;
        ctx.moveTo(m1x, m1y);
        ctx.quadraticCurveTo(a.x, a.y, m2x, m2y);
      } else {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
      ctx.stroke();
    }
    return;
  }

  ctx.lineWidth = baseWidth;
  strokeSmoothQuadraticPath(ctx, pts);
}

/**
 * Draw arrow head cleanly at segment end `(p1 -> p2)`.
 */
export function drawArrowHead(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  size = 12
) {
  const angle = Math.atan2(y2 - y1, x2 - x1);
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle - Math.PI / 6), y2 - size * Math.sin(angle - Math.PI / 6));
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - size * Math.cos(angle + Math.PI / 6), y2 - size * Math.sin(angle + Math.PI / 6));
  ctx.stroke();
}

function pointToSegmentDist(px: number, py: number, x1: number, y1: number, x2: number, y2: number): number {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq < 1e-6) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

/**
 * Accurate segment-aware hit testing so erasing or selecting touches any part of a stroke or shape.
 */
export function hitTestElement(elem: WhiteboardElement, x: number, y: number, radius = 16): boolean {
  if (elem.points.length === 0) return false;
  if (elem.type === 'image') {
    const p = elem.points[0];
    const w = elem.imageWidth || 300;
    const h = elem.imageHeight || 200;
    return x >= p.x && x <= p.x + w && y >= p.y && y <= p.y + h;
  }
  if (elem.type === 'text') {
    const p = elem.points[0];
    const textW = Math.max(60, (elem.text?.length || 4) * ((elem.fontSize || 17) * 0.55));
    const textH = (elem.text?.split('\n').length || 1) * ((elem.fontSize || 17) + 6);
    return x >= p.x - 10 && x <= p.x + textW + 10 && y >= p.y - (elem.fontSize || 17) - 6 && y <= p.y + textH;
  }
  if (elem.type === 'rect' && elem.points.length >= 2) {
    const [a, b] = elem.points;
    const x1 = Math.min(a.x, b.x), x2 = Math.max(a.x, b.x);
    const y1 = Math.min(a.y, b.y), y2 = Math.max(a.y, b.y);
    return (
      pointToSegmentDist(x, y, x1, y1, x2, y1) <= radius ||
      pointToSegmentDist(x, y, x2, y1, x2, y2) <= radius ||
      pointToSegmentDist(x, y, x2, y2, x1, y2) <= radius ||
      pointToSegmentDist(x, y, x1, y2, x1, y1) <= radius
    );
  }
  if (elem.type === 'circle' && elem.points.length >= 2) {
    const [c, e] = elem.points;
    const r = Math.hypot(e.x - c.x, e.y - c.y);
    return Math.abs(Math.hypot(x - c.x, y - c.y) - r) <= radius;
  }
  if (elem.type === 'plane' && elem.points.length >= 3) {
    for (let i = 0; i < elem.points.length; i++) {
      const a = elem.points[i];
      const b = elem.points[(i + 1) % elem.points.length];
      if (pointToSegmentDist(x, y, a.x, a.y, b.x, b.y) <= radius) return true;
    }
    return false;
  }
  if (elem.points.length === 1) {
    return Math.hypot(x - elem.points[0].x, y - elem.points[0].y) <= radius;
  }
  for (let i = 1; i < elem.points.length; i++) {
    const a = elem.points[i - 1];
    const b = elem.points[i];
    if (pointToSegmentDist(x, y, a.x, a.y, b.x, b.y) <= radius + elem.lineWidth * 0.5) return true;
  }
  return false;
}

export interface ElementBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
}

export function getElementBounds(elem: WhiteboardElement): ElementBounds {
  if (elem.points.length === 0) {
    return { minX: 0, minY: 0, maxX: 0, maxY: 0, width: 0, height: 0 };
  }
  if (elem.type === 'image') {
    const p = elem.points[0];
    const w = elem.imageWidth || 300;
    const h = elem.imageHeight || 200;
    return { minX: p.x, minY: p.y, maxX: p.x + w, maxY: p.y + h, width: w, height: h };
  }
  if (elem.type === 'text') {
    const p = elem.points[0];
    const fSize = elem.fontSize || 18;
    const lines = (elem.text || '').split('\n');
    const maxLen = Math.max(2, ...lines.map((l) => l.length));
    const w = Math.max(48, maxLen * fSize * 0.58);
    const h = lines.length * (fSize + 6);
    return {
      minX: p.x - 4,
      minY: p.y - fSize,
      maxX: p.x + w + 4,
      maxY: p.y + h - fSize + 6,
      width: w + 8,
      height: h + 6,
    };
  }
  if (elem.type === 'circle' && elem.points.length >= 2) {
    const [c, e] = elem.points;
    const r = Math.hypot(e.x - c.x, e.y - c.y);
    return {
      minX: c.x - r,
      minY: c.y - r,
      maxX: c.x + r,
      maxY: c.y + r,
      width: r * 2,
      height: r * 2,
    };
  }
  const xs = elem.points.map((p) => p.x);
  const ys = elem.points.map((p) => p.y);
  const minX = Math.min(...xs);
  const minY = Math.min(...ys);
  const maxX = Math.max(...xs);
  const maxY = Math.max(...ys);
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
  };
}

export function getGroupBounds(elems: WhiteboardElement[]): ElementBounds | null {
  if (elems.length === 0) return null;
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const el of elems) {
    const b = getElementBounds(el);
    if (b.minX < minX) minX = b.minX;
    if (b.minY < minY) minY = b.minY;
    if (b.maxX > maxX) maxX = b.maxX;
    if (b.maxY > maxY) maxY = b.maxY;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Math.max(4, maxX - minX),
    height: Math.max(4, maxY - minY),
  };
}

export function marqueeIntersectsElement(
  elem: WhiteboardElement,
  box: { minX: number; minY: number; maxX: number; maxY: number }
): boolean {
  if (elem.locked) return false;
  const b = getElementBounds(elem);
  if (b.maxX < box.minX || b.minX > box.maxX || b.maxY < box.minY || b.minY > box.maxY) {
    return false;
  }
  if (elem.type === 'freehand' || elem.type === 'highlighter') {
    return elem.points.some(
      (p) => p.x >= box.minX && p.x <= box.maxX && p.y >= box.minY && p.y <= box.maxY
    );
  }
  return true;
}

export function translateElement(elem: WhiteboardElement, dx: number, dy: number): WhiteboardElement {
  return {
    ...elem,
    points: elem.points.map((pt) => ({ ...pt, x: pt.x + dx, y: pt.y + dy })),
  };
}

export function scaleElementFromCenter(
  elem: WhiteboardElement,
  factor: number,
  cx: number,
  cy: number
): WhiteboardElement {
  const scaledPts = elem.points.map((pt) => ({
    ...pt,
    x: cx + (pt.x - cx) * factor,
    y: cy + (pt.y - cy) * factor,
  }));
  if (elem.type === 'text') {
    return {
      ...elem,
      points: scaledPts,
      fontSize: Math.max(10, Math.min(72, Math.round((elem.fontSize || 18) * factor))),
    };
  }
  if (elem.type === 'image') {
    return {
      ...elem,
      points: scaledPts,
      imageWidth: Math.max(40, Math.round((elem.imageWidth || 300) * factor)),
      imageHeight: Math.max(40, Math.round((elem.imageHeight || 200) * factor)),
    };
  }
  return { ...elem, points: scaledPts };
}

export function getDefaultInkForPaper(style: PaperStyle, customBgColor?: string): string {
  const bg = resolveBoardBgColor(style, customBgColor);
  return isDarkHexColor(bg) ? '#ffffff' : '#0f172a';
}
