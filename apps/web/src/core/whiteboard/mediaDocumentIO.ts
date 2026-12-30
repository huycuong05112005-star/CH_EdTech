// ==============================================================================
// CH EdTech — PDF / Image Upload & Multi-Page PDF / Image Export Utilities
// Uses local bundled pdfjs-dist worker ('self' CSP-safe) and jsPDF for export.
// Validates file magic bytes before decoding to prevent MIME spoofing.
// ==============================================================================

import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { jsPDF } from 'jspdf';
import {
  NotebookLesson,
  NotebookPage,
  WhiteboardElement,
  createBlankPage,
  drawArrowHead,
  drawPaperBackground,
  renderFlexibleInkStroke,
  getElementBounds,
  getGroupBounds,
} from './notebookEngine';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

const MAX_UPLOAD_BYTES = 45 * 1024 * 1024; // 45 MB safety guard

async function readMagicBytes(file: File, len = 8): Promise<Uint8Array> {
  const buf = await file.slice(0, len).arrayBuffer();
  return new Uint8Array(buf);
}

export function isPdfMagic(bytes: Uint8Array): boolean {
  return bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46; // %PDF
}

export function isSupportedImageMagic(bytes: Uint8Array): boolean {
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47;
  const isJpg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  const isWebp =
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46;
  return isPng || isJpg || isGif || isWebp;
}

/**
 * Resize an uploaded image file to a crisp board-friendly data URL so strokes and exports stay fast.
 */
export async function importImageFile(
  file: File,
  targetCanvasWidth = 1100,
  targetCanvasHeight = 700
): Promise<{ dataUrl: string; width: number; height: number }> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Ảnh quá lớn (tối đa 45 MB).');
  }
  const bytes = await readMagicBytes(file, 8);
  if (!isSupportedImageMagic(bytes)) {
    throw new Error('Định dạng ảnh không hợp lệ (chỉ hỗ trợ PNG, JPG, GIF, WEBP).');
  }

  const rawUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const i = new Image();
    i.onload = () => resolve(i);
    i.onerror = () => reject(new Error('Ảnh bị hỏng hoặc không giải mã được.'));
    i.src = rawUrl;
  });

  const maxW = Math.min(1600, Math.max(680, targetCanvasWidth * 0.78));
  const maxH = Math.min(1200, Math.max(460, targetCanvasHeight * 0.82));
  const scale = Math.min(1, maxW / img.naturalWidth, maxH / img.naturalHeight);
  const w = Math.max(40, Math.round(img.naturalWidth * scale));
  const h = Math.max(40, Math.round(img.naturalHeight * scale));

  const off = document.createElement('canvas');
  off.width = Math.min(1600, img.naturalWidth);
  off.height = Math.round(off.width * (img.naturalHeight / img.naturalWidth));
  const octx = off.getContext('2d');
  if (!octx) return { dataUrl: rawUrl, width: w, height: h };
  octx.drawImage(img, 0, 0, off.width, off.height);
  const optimized = off.toDataURL('image/webp', 0.9);
  return { dataUrl: optimized, width: w, height: h };
}

/**
 * Render each page of an uploaded PDF file into crisp locked background WhiteboardPages.
 */
export async function importPdfToPages(
  file: File,
  canvasWidth = 1200,
  canvasHeight = 760,
  maxPages = 25
): Promise<NotebookPage[]> {
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File PDF vượt quá giới hạn 45 MB.');
  }
  const magic = await readMagicBytes(file, 8);
  if (!isPdfMagic(magic)) {
    throw new Error('File không đúng định dạng PDF (%PDF header không hợp lệ).');
  }

  const buffer = await file.arrayBuffer();
  const pdfDoc = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pageCount = Math.min(pdfDoc.numPages, maxPages);
  const pages: NotebookPage[] = [];

  for (let pNum = 1; pNum <= pageCount; pNum++) {
    const pdfPage = await pdfDoc.getPage(pNum);
    const baseViewport = pdfPage.getViewport({ scale: 1 });
    const renderScale = Math.min(2.0, Math.max(1.2, 1300 / baseViewport.width));
    const viewport = pdfPage.getViewport({ scale: renderScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(viewport.width);
    canvas.height = Math.round(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await pdfPage.render({
      canvasContext: ctx,
      viewport,
      canvas,
    }).promise;

    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    const fitScale = Math.min((canvasWidth * 0.84) / canvas.width, (canvasHeight * 0.86) / canvas.height);
    const drawW = Math.round(canvas.width * fitScale);
    const drawH = Math.round(canvas.height * fitScale);
    const x = Math.max(24, Math.round((canvasWidth - drawW) / 2));
    const y = Math.max(68, Math.round((canvasHeight - drawH) / 2));

    const nbPage = createBlankPage(pNum, 'white', `${file.name.replace(/\.pdf$/i, '')} · Tr.${pNum}`);
    nbPage.elements.push({
      id: `pdf_img_${Date.now()}_${pNum}`,
      type: 'image',
      points: [{ x, y }],
      color: '#0f172a',
      lineWidth: 1,
      isDashed: false,
      imageDataUrl: dataUrl,
      imageWidth: drawW,
      imageHeight: drawH,
      locked: true,
    });
    pages.push(nbPage);
  }

  return pages;
}

/**
 * Draw all elements of a NotebookPage cleanly onto any 2D context (live canvas or offscreen export).
 */
export function renderElementsToContext(
  ctx: CanvasRenderingContext2D,
  elements: WhiteboardElement[],
  imageCache: Map<string, HTMLImageElement>,
  onAsyncImageLoaded?: () => void,
  selectedIds: string[] = []
) {
  const selectedSet = new Set(selectedIds);
  elements.forEach((elem) => {
    ctx.save();
    if (elem.opacity !== undefined) ctx.globalAlpha = elem.opacity;

    if (elem.type === 'image' && elem.imageDataUrl && elem.points.length >= 1) {
      const p = elem.points[0];
      const w = elem.imageWidth || 320;
      const h = elem.imageHeight || 220;
      let img = imageCache.get(elem.imageDataUrl);
      if (!img) {
        img = new Image();
        img.src = elem.imageDataUrl;
        imageCache.set(elem.imageDataUrl, img);
        if (!img.complete && onAsyncImageLoaded) {
          img.onload = () => onAsyncImageLoaded();
        }
      }
      if (img.complete && img.naturalWidth > 0) {
        ctx.drawImage(img, p.x, p.y, w, h);
      } else {
        ctx.fillStyle = 'rgba(148, 163, 184, 0.16)';
        ctx.fillRect(p.x, p.y, w, h);
      }
      if (selectedSet.has(elem.id)) {
        ctx.strokeStyle = '#0ea5e9';
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeRect(p.x - 3, p.y - 3, w + 6, h + 6);
      }
      ctx.restore();
      return;
    }

    ctx.strokeStyle = elem.color;
    ctx.fillStyle = elem.fillColor || elem.color || 'transparent';
    ctx.lineWidth = elem.lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash(elem.isDashed ? [8, 6] : []);

    if (elem.type === 'freehand' || elem.type === 'highlighter') {
      const preset = elem.type === 'highlighter' ? 'highlighter' : elem.penPreset || 'ballpoint';
      renderFlexibleInkStroke(ctx, elem.points, elem.lineWidth, preset, elem.color, elem.isDashed);
    } else if (elem.type === 'line' || elem.type === 'arrow') {
      if (elem.points.length >= 2) {
        const [a, b] = elem.points;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
        if (elem.type === 'arrow') {
          ctx.setLineDash([]);
          drawArrowHead(ctx, a.x, a.y, b.x, b.y, Math.max(10, elem.lineWidth * 3.5));
        }
      }
    } else if (elem.type === 'plane') {
      if (elem.points.length >= 4) {
        ctx.beginPath();
        ctx.moveTo(elem.points[0].x, elem.points[0].y);
        ctx.lineTo(elem.points[1].x, elem.points[1].y);
        ctx.lineTo(elem.points[2].x, elem.points[2].y);
        ctx.lineTo(elem.points[3].x, elem.points[3].y);
        ctx.closePath();
        if (elem.fillOpacity && elem.fillOpacity > 0) {
          ctx.fillStyle = elem.color;
          ctx.globalAlpha = elem.fillOpacity;
          ctx.fill();
          ctx.globalAlpha = 1.0;
        }
        ctx.stroke();
        const bl = elem.points[3];
        ctx.beginPath();
        ctx.arc(bl.x, bl.y, 22, -0.9, 0);
        ctx.stroke();
        ctx.font = 'bold 15px sans-serif';
        ctx.fillStyle = elem.color;
        ctx.fillText(elem.label || '(P)', bl.x + 12, bl.y - 14);
      } else if (elem.points.length === 3) {
        ctx.beginPath();
        ctx.moveTo(elem.points[0].x, elem.points[0].y);
        ctx.lineTo(elem.points[1].x, elem.points[1].y);
        ctx.lineTo(elem.points[2].x, elem.points[2].y);
        ctx.closePath();
        ctx.stroke();
      }
    } else if (elem.type === 'rect') {
      if (elem.points.length >= 2) {
        const [p1, p2] = elem.points;
        ctx.strokeRect(
          Math.min(p1.x, p2.x),
          Math.min(p1.y, p2.y),
          Math.abs(p2.x - p1.x),
          Math.abs(p2.y - p1.y)
        );
      }
    } else if (elem.type === 'circle') {
      if (elem.points.length >= 2) {
        const [center, edge] = elem.points;
        const r = Math.hypot(edge.x - center.x, edge.y - center.y);
        ctx.beginPath();
        ctx.arc(center.x, center.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }
    } else if (elem.type === 'text') {
      const fSize = elem.fontSize || 18;
      ctx.font = `600 ${fSize}px system-ui, -apple-system, sans-serif`;
      ctx.fillStyle = elem.color;
      const lines = (elem.text || '').split('\n');
      lines.forEach((ln, li) => {
        ctx.fillText(ln, elem.points[0].x, elem.points[0].y + li * (fSize + 6));
      });
    }

    if (selectedSet.has(elem.id) && elem.points.length > 0) {
      const b = getElementBounds(elem);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 4]);
      ctx.strokeRect(b.minX - 6, b.minY - 6, Math.max(20, b.width + 12), Math.max(20, b.height + 12));
    }

    ctx.restore();
  });

  if (selectedIds.length > 1) {
    const groupBox = getGroupBounds(elements.filter((el) => selectedSet.has(el.id)));
    if (groupBox) {
      ctx.save();
      ctx.strokeStyle = '#0ea5e9';
      ctx.lineWidth = 1.8;
      ctx.setLineDash([7, 4]);
      ctx.fillStyle = 'rgba(14, 165, 233, 0.05)';
      ctx.fillRect(groupBox.minX - 10, groupBox.minY - 10, groupBox.width + 20, groupBox.height + 20);
      ctx.strokeRect(groupBox.minX - 10, groupBox.minY - 10, groupBox.width + 20, groupBox.height + 20);
      ctx.restore();
    }
  }
}

async function ensureImagesLoaded(elements: WhiteboardElement[], imageCache: Map<string, HTMLImageElement>) {
  const pending: Promise<void>[] = [];
  for (const elem of elements) {
    if (elem.type === 'image' && elem.imageDataUrl) {
      let img = imageCache.get(elem.imageDataUrl);
      if (!img) {
        img = new Image();
        img.src = elem.imageDataUrl;
        imageCache.set(elem.imageDataUrl, img);
      }
      if (!img.complete) {
        pending.push(
          new Promise((resolve) => {
            img!.onload = () => resolve();
            img!.onerror = () => resolve();
          })
        );
      }
    }
  }
  if (pending.length > 0) await Promise.all(pending);
}

/**
 * Export all pages of a NotebookLesson into a multi-page PDF file and trigger download.
 */
export async function exportLessonToPdf(
  lesson: NotebookLesson,
  width = 1280,
  height = 760,
  imageCache: Map<string, HTMLImageElement> = new Map()
): Promise<void> {
  const orientation = width >= height ? 'landscape' : 'portrait';
  const doc = new jsPDF({
    orientation,
    unit: 'px',
    format: [width, height],
    hotfixes: ['px_scaling'],
  });

  const off = document.createElement('canvas');
  off.width = width;
  off.height = height;
  const ctx = off.getContext('2d');
  if (!ctx) throw new Error('Không khởi tạo được canvas xuất PDF.');

  for (let i = 0; i < lesson.pages.length; i++) {
    const page = lesson.pages[i];
    await ensureImagesLoaded(page.elements, imageCache);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawPaperBackground(ctx, width, height, page.paperStyle, page.boardColor);
    renderElementsToContext(ctx, page.elements, imageCache);

    const imgData = off.toDataURL('image/jpeg', 0.92);
    if (i > 0) doc.addPage([width, height], orientation);
    doc.addImage(imgData, 'JPEG', 0, 0, width, height);
  }

  const safeName = (lesson.title || 'bai_giang')
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 60);
  doc.save(`${safeName}.pdf`);
}
