// ==============================================================================
// CH EdTech — Professional Vector Drawing & Mathematical Canvas Engine
// ==============================================================================

import React, { useRef, useState, useEffect, useCallback } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import { useThemeStore } from '../../store/themeStore';
import {
  Vector2D,
  PathPoint,
  BezierNode,
  FreehandStrokeObject,
  BezierPathObject,
  ShapeObject,
  ImageOverlayObject,
  TextObject,
} from '../../core/drawing/types';
import {
  smoothStrokePoints,
  computeBoundingBox,
  hitTestObject,
  recognizeSketch,
  distance,
} from '../../core/drawing/algorithms';
import {
  Sparkles,
  Check,
  X,
  Hand,
  ZoomIn,
  ZoomOut,
  Maximize2,
  RotateCw,
  Upload,
  Lock,
  Unlock,
  Copy,
} from 'lucide-react';
import { Smart3DReconstructionModal } from '../../components/workspace/Smart3DReconstructionModal';
import { extractShapesFromImageFile } from '../../core/modeling3d/ImageSketchExtractor';
import { renderFlexibleInkStroke, isDarkHexColor, PenPreset } from '../../core/whiteboard/notebookEngine';
import { importImageFile, importPdfToPages } from '../../core/whiteboard/mediaDocumentIO';

interface VectorDrawingCanvasProps {
  onOpen3D?: () => void;
}

export const VectorDrawingCanvas: React.FC<VectorDrawingCanvasProps> = ({ onOpen3D }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const {
    document,
    activeTool,
    stroke,
    fill,
    zoom,
    pan,
    snapToGrid,
    snapToGeometry,
    gridSize,
    canvasBackground,
    polygonSides,
    penPreset,
    commitHistory,
    activeRecognition,
    recognizedStrokeId,
    autoShape,
    setZoom,
    setPan,
    addObject,
    removeObject,
    updateObject,
    selectObject,
    clearSelection,
    selectNode,
    updateNode,
    setRecognitionPrompt,
    acceptSketchRecognition,
    acceptSketchRecognitionForStroke,
    dismissSketchRecognition,
  } = useDrawingStore();

  // Pointer state refs (to avoid re-renders during 60/120fps mouse movement)
  const isPointerDownRef = useRef(false);
  const currentPointsRef = useRef<PathPoint[]>([]);
  const startPointerRef = useRef<Vector2D>({ x: 0, y: 0 });
  const activeDragModeRef = useRef<'none' | 'draw' | 'pan' | 'marquee' | 'move_object' | 'move_node' | 'move_handle' | 'move_polygon_vertex' | 'shape_preview' | 'erase'>('none');
  const marqueeBoxRef = useRef<{ x1: number; y1: number; x2: number; y2: number } | null>(null);
  const draggedNodeRef = useRef<{ objectId: string; nodeId: string; handle: 'anchor' | 'in' | 'out' } | null>(null);
  const draggedVertexRef = useRef<{ objectId: string; vertexIndex: number } | null>(null);
  const lastPointerClientRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const cursorWorldRef = useRef<Vector2D>({ x: 0, y: 0 });
  const snapTargetRef = useRef<Vector2D | null>(null);
  const snapKindRef = useRef<'vertex' | 'midpoint' | 'grid' | null>(null);
  const polylinePointsRef = useRef<Vector2D[]>([]);
  const spacePressedRef = useRef(false);
  const isDirtyRef = useRef(true);
  const coordHudRef = useRef<HTMLDivElement>(null);
  const imageCacheRef = useRef<Map<string, HTMLImageElement>>(new Map());
  const textOpenedAtRef = useRef<number>(0);
  const [isSmart3DModalOpen, setIsSmart3DModalOpen] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [textDraft, setTextDraft] = useState<{ x: number; y: number; value: string; editingId?: string } | null>(null);

  const markDirty = useCallback(() => {
    isDirtyRef.current = true;
  }, []);

  useEffect(() => {
    if (typeof window !== 'undefined') {
      (window as any).__CH_VECTOR_CANVAS__ = canvasRef.current;
    }
    return () => {
      if (typeof window !== 'undefined' && (window as any).__CH_VECTOR_CANVAS__ === canvasRef.current) {
        (window as any).__CH_VECTOR_CANVAS__ = null;
      }
    };
  }, []);

  // Convert Screen (CSS pixels) to World (Canvas) Coordinates
  const screenToWorld = useCallback(
    (clientX: number, clientY: number): Vector2D => {
      const canvas = canvasRef.current;
      if (!canvas) return { x: 0, y: 0 };
      const rect = canvas.getBoundingClientRect();
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - pan.x) / zoom,
        y: (sy - pan.y) / zoom,
      };
    },
    [pan, zoom]
  );

  // Precision Snapping (Endpoints, Polygon Vertices, Midpoints, Grid, Shift-Angle Lock)
  const applySnapping = useCallback(
    (pt: Vector2D, shiftKey = false, anchorPt?: Vector2D): { point: Vector2D; kind: 'vertex' | 'midpoint' | 'grid' | null } => {
      let working = { ...pt };

      // 0. Shift-key 15-degree / Orthogonal / Isometric Angle Snap
      if (shiftKey && anchorPt) {
        const dx = working.x - anchorPt.x;
        const dy = working.y - anchorPt.y;
        const len = Math.hypot(dx, dy);
        if (len > 4) {
          const angle = Math.atan2(dy, dx);
          const step = Math.PI / 12; // 15 deg increments (0, 15, 30, 45, 60, 75, 90...)
          const snappedAngle = Math.round(angle / step) * step;
          working = {
            x: anchorPt.x + len * Math.cos(snappedAngle),
            y: anchorPt.y + len * Math.sin(snappedAngle),
          };
        }
      }

      // 1. Snap to existing geometry vertices, endpoints & midpoints
      if (snapToGeometry) {
        const snapRadius = 14 / zoom;
        let bestPt: Vector2D | null = null;
        let bestDist = snapRadius;
        let bestKind: 'vertex' | 'midpoint' | null = null;

        const checkCandidate = (cand: Vector2D, kind: 'vertex' | 'midpoint') => {
          const d = distance(working, cand);
          if (d < bestDist) {
            bestDist = d;
            bestPt = cand;
            bestKind = kind;
          }
        };

        for (const obj of Object.values(document.objects)) {
          if (!obj.visible) continue;
          if (obj.type === 'bezier_path') {
            for (const n of obj.nodes) checkCandidate({ x: n.x, y: n.y }, 'vertex');
          } else if (obj.type === 'freehand_stroke') {
            const pts = obj.smoothedPoints || obj.rawPoints;
            if (pts.length >= 2) {
              checkCandidate(pts[0], 'vertex');
              checkCandidate(pts[pts.length - 1], 'vertex');
              checkCandidate({ x: (pts[0].x + pts[pts.length - 1].x) / 2, y: (pts[0].y + pts[pts.length - 1].y) / 2 }, 'midpoint');
            }
          } else if (obj.type === 'shape') {
            if (obj.shapeType === 'line') {
              const p1 = { x: obj.transform.x, y: obj.transform.y };
              const p2 = { x: obj.params.x2 ?? obj.transform.x, y: obj.params.y2 ?? obj.transform.y };
              checkCandidate(p1, 'vertex');
              checkCandidate(p2, 'vertex');
              checkCandidate({ x: (p1.x + p2.x) / 2, y: (p1.y + p2.y) / 2 }, 'midpoint');
            } else if (obj.params.vertices && obj.params.vertices.length > 0) {
              const verts = obj.params.vertices;
              for (let i = 0; i < verts.length; i++) {
                const v1 = verts[i];
                const v2 = verts[(i + 1) % verts.length];
                checkCandidate(v1, 'vertex');
                checkCandidate({ x: (v1.x + v2.x) / 2, y: (v1.y + v2.y) / 2 }, 'midpoint');
              }
            } else if (obj.boundingBox) {
              const b = obj.boundingBox;
              checkCandidate({ x: b.minX, y: b.minY }, 'vertex');
              checkCandidate({ x: b.maxX, y: b.minY }, 'vertex');
              checkCandidate({ x: b.maxX, y: b.maxY }, 'vertex');
              checkCandidate({ x: b.minX, y: b.maxY }, 'vertex');
              checkCandidate({ x: b.centerX, y: b.centerY }, 'midpoint');
            }
          }
        }

        if (bestPt) {
          return { point: bestPt, kind: bestKind };
        }
      }

      // 2. Snap to Grid
      if (snapToGrid) {
        return {
          point: {
            x: Math.round(working.x / gridSize) * gridSize,
            y: Math.round(working.y / gridSize) * gridSize,
          },
          kind: 'grid',
        };
      }

      return { point: working, kind: null };
    },
    [snapToGrid, snapToGeometry, gridSize, zoom, document.objects]
  );

  // ---------------------------------------------------------------------------
  // Canvas Rendering Loop
  // ---------------------------------------------------------------------------
  const renderCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Draw Canvas Background (supports customizable boardColor & grid contrast)
    const defaultBg = canvasBackground === 'dark' || (canvasBackground !== 'plain' && isDark) ? '#020617' : '#ffffff';
    const bgEffective = document.boardColor || defaultBg;
    const effectiveDark = isDarkHexColor(bgEffective);
    ctx.fillStyle = bgEffective;
    ctx.fillRect(0, 0, width, height);

    // 2. Apply World Pan & Zoom Transform
    ctx.translate(pan.x, pan.y);
    ctx.scale(zoom, zoom);

    // 3. Draw Grid depending on canvasBackground
    const visibleLeft = -pan.x / zoom;
    const visibleTop = -pan.y / zoom;
    const visibleRight = (width - pan.x) / zoom;
    const visibleBottom = (height - pan.y) / zoom;

    const minorGrid = gridSize;
    const majorGrid = gridSize * 5;

    if (canvasBackground === 'dotted') {
      // Cached single-call pattern tile for Dotted Grid (eliminates thousands of arc() calls per frame)
      const tileSize = Math.max(8, minorGrid);
      const tile = window.document.createElement('canvas');
      tile.width = tileSize;
      tile.height = tileSize;
      const tctx = tile.getContext('2d');
      if (tctx) {
        tctx.fillStyle = effectiveDark ? 'rgba(255, 255, 255, 0.25)' : 'rgba(148, 163, 184, 0.6)';
        tctx.beginPath();
        tctx.arc(tileSize / 2, tileSize / 2, Math.max(0.8, 1.1 / zoom), 0, Math.PI * 2);
        tctx.fill();
        const pat = ctx.createPattern(tile, 'repeat');
        if (pat) {
          ctx.fillStyle = pat;
          const startX = Math.floor(visibleLeft / tileSize) * tileSize;
          const startY = Math.floor(visibleTop / tileSize) * tileSize;
          ctx.fillRect(
            startX,
            startY,
            visibleRight - startX + tileSize,
            visibleBottom - startY + tileSize
          );
        }
      }
    } else if (canvasBackground === 'technical' || canvasBackground === 'dark') {
      // Technical Millimeter Grid
      ctx.lineWidth = 1 / zoom;

      // Minor Grid Lines
      ctx.strokeStyle = effectiveDark ? 'rgba(255, 255, 255, 0.08)' : 'rgba(241, 245, 249, 0.9)';
      ctx.beginPath();
      const startX = Math.floor(visibleLeft / minorGrid) * minorGrid;
      const endX = Math.ceil(visibleRight / minorGrid) * minorGrid;
      for (let x = startX; x <= endX; x += minorGrid) {
        ctx.moveTo(x, visibleTop);
        ctx.lineTo(x, visibleBottom);
      }
      const startY = Math.floor(visibleTop / minorGrid) * minorGrid;
      const endY = Math.ceil(visibleBottom / minorGrid) * minorGrid;
      for (let y = startY; y <= endY; y += minorGrid) {
        ctx.moveTo(visibleLeft, y);
        ctx.lineTo(visibleRight, y);
      }
      ctx.stroke();

      // Major Grid Lines
      ctx.strokeStyle = effectiveDark ? 'rgba(255, 255, 255, 0.16)' : 'rgba(226, 232, 240, 0.8)';
      ctx.beginPath();
      const startMajorX = Math.floor(visibleLeft / majorGrid) * majorGrid;
      const endMajorX = Math.ceil(visibleRight / majorGrid) * majorGrid;
      for (let x = startMajorX; x <= endMajorX; x += majorGrid) {
        ctx.moveTo(x, visibleTop);
        ctx.lineTo(x, visibleBottom);
      }
      const startMajorY = Math.floor(visibleTop / majorGrid) * majorGrid;
      const endMajorY = Math.ceil(visibleBottom / majorGrid) * majorGrid;
      for (let y = startMajorY; y <= endMajorY; y += majorGrid) {
        ctx.moveTo(visibleLeft, y);
        ctx.lineTo(visibleRight, y);
      }
      ctx.stroke();
    }

    // World Origin Axes (Oxy)
    ctx.lineWidth = 1.5 / zoom;
    ctx.strokeStyle = effectiveDark ? 'rgba(226, 232, 240, 0.35)' : 'rgba(148, 163, 184, 0.7)';
    ctx.beginPath();
    ctx.moveTo(0, visibleTop);
    ctx.lineTo(0, visibleBottom);
    ctx.moveTo(visibleLeft, 0);
    ctx.lineTo(visibleRight, 0);
    ctx.stroke();

    // 4. Render All Drawing Objects
    const sortedObjects = Object.values(document.objects).sort((a, b) => a.zIndex - b.zIndex);

    sortedObjects.forEach((obj) => {
      if (!obj.visible) return;
      ctx.save();

      const objStroke = obj.stroke || { color: '#0284c7', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' };
      ctx.strokeStyle = objStroke.color;
      ctx.lineWidth = objStroke.width;
      ctx.lineCap = objStroke.lineCap || 'round';
      ctx.lineJoin = objStroke.lineJoin || 'round';
      ctx.globalAlpha = objStroke.opacity ?? 1;
      ctx.setLineDash(objStroke.dashArray || []);

      if (obj.type === 'image_overlay') {
        let img = imageCacheRef.current.get(obj.imageDataUrl);
        if (!img) {
          img = new Image();
          img.src = obj.imageDataUrl;
          imageCacheRef.current.set(obj.imageDataUrl, img);
          if (!img.complete) img.onload = () => markDirty();
        }
        if (img.complete && img.naturalWidth > 0) {
          ctx.drawImage(img, obj.transform.x, obj.transform.y, obj.width, obj.height);
        } else {
          ctx.fillStyle = 'rgba(148, 163, 184, 0.15)';
          ctx.fillRect(obj.transform.x, obj.transform.y, obj.width, obj.height);
        }
      } else if (obj.type === 'freehand_stroke') {
        const pts = obj.smoothedPoints || obj.rawPoints;
        if (pts.length > 0) {
          const preset: PenPreset =
            obj.tool === 'highlighter' ? 'highlighter' : objStroke.penPreset || 'ballpoint';
          const mappedPts = pts.map((pt) => ({
            x: pt.x,
            y: pt.y,
            p: (pt as PathPoint).pressure ? Math.max(0.45, Math.min(1.45, ((pt as PathPoint).pressure || 0.5) * 1.6)) : undefined,
          }));
          renderFlexibleInkStroke(
            ctx,
            mappedPts,
            objStroke.width,
            preset,
            objStroke.color,
            Boolean(objStroke.dashArray && objStroke.dashArray.length > 0)
          );
        }
      } else if (obj.type === 'bezier_path') {
        if (obj.nodes.length > 0) {
          ctx.beginPath();
          const start = obj.nodes[0];
          ctx.moveTo(start.x, start.y);

          for (let i = 0; i < obj.nodes.length - 1; i++) {
            const curr = obj.nodes[i];
            const next = obj.nodes[i + 1];
            const cp1x = curr.x + curr.handleOut.x;
            const cp1y = curr.y + curr.handleOut.y;
            const cp2x = next.x + next.handleIn.x;
            const cp2y = next.y + next.handleIn.y;
            ctx.bezierCurveTo(cp1x, cp1y, cp2x, cp2y, next.x, next.y);
          }

          if (obj.isClosed && obj.nodes.length > 2) {
            const last = obj.nodes[obj.nodes.length - 1];
            const first = obj.nodes[0];
            ctx.bezierCurveTo(
              last.x + last.handleOut.x,
              last.y + last.handleOut.y,
              first.x + first.handleIn.x,
              first.y + first.handleIn.y,
              first.x,
              first.y
            );
            ctx.closePath();
          }

          if (obj.fill?.enabled) {
            ctx.fillStyle = obj.fill.color;
            ctx.globalAlpha = obj.fill.opacity;
            ctx.fill();
            ctx.globalAlpha = obj.stroke.opacity;
          }
          ctx.stroke();
        }
      } else if (obj.type === 'shape') {
        const b = obj.boundingBox;
        if (b) {
          ctx.beginPath();
          if (obj.shapeType === 'rect') {
            ctx.rect(b.minX, b.minY, b.width, b.height);
          } else if (obj.shapeType === 'rounded_rect') {
            const r = Math.min(12, b.width / 4, b.height / 4);
            ctx.roundRect(b.minX, b.minY, b.width, b.height, r);
          } else if (obj.shapeType === 'circle') {
            ctx.arc(b.centerX, b.centerY, b.width / 2, 0, Math.PI * 2);
          } else if (obj.shapeType === 'ellipse') {
            ctx.ellipse(b.centerX, b.centerY, b.width / 2, b.height / 2, 0, 0, Math.PI * 2);
          } else if (obj.shapeType === 'line') {
            ctx.moveTo(obj.transform.x, obj.transform.y);
            ctx.lineTo(obj.params.x2 || obj.transform.x + 100, obj.params.y2 || obj.transform.y + 100);
          } else if (obj.shapeType === 'polygon') {
            const verts = obj.params.vertices || [];
            if (verts.length >= 3) {
              ctx.moveTo(verts[0].x, verts[0].y);
              for (let i = 1; i < verts.length; i++) {
                ctx.lineTo(verts[i].x, verts[i].y);
              }
              ctx.closePath();
            }
          }

          if (obj.fill?.enabled && obj.shapeType !== 'line') {
            ctx.fillStyle = obj.fill.color;
            ctx.globalAlpha = obj.fill.opacity;
            ctx.fill();
            ctx.globalAlpha = obj.stroke.opacity;
          }
          ctx.stroke();

          // Render polygon vertex nodes and label annotations (A, B, C, D, E...)
          if (obj.shapeType === 'polygon' && obj.params.vertices && obj.params.vertices.length >= 3) {
            const verts = obj.params.vertices;
            const labels = obj.params.vertexLabels || (obj.params as any).labels || ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
            const cx = verts.reduce((acc, v) => acc + v.x, 0) / verts.length;
            const cy = verts.reduce((acc, v) => acc + v.y, 0) / verts.length;

            verts.forEach((v, idx) => {
              // 1. Draw small clean vertex anchor circle
              ctx.save();
              ctx.fillStyle = '#ffffff';
              ctx.strokeStyle = obj.stroke?.color || '#0284c7';
              ctx.lineWidth = 1.8 / zoom;
              ctx.beginPath();
              ctx.arc(v.x, v.y, 4 / zoom, 0, Math.PI * 2);
              ctx.fill();
              ctx.stroke();

              // 2. Draw prominent vertex label (A, B, C...)
              const lbl = labels[idx] || `P${idx + 1}`;
              ctx.font = `bold ${Math.max(12, 13 / zoom)}px "Geist", "Inter", sans-serif`;
              ctx.fillStyle = effectiveDark ? '#f8fafc' : '#0f172a';
              const angle = Math.atan2(v.y - cy, v.x - cx);
              const textDist = 18 / zoom;
              ctx.textAlign = 'center';
              ctx.textBaseline = 'middle';
              ctx.fillText(lbl, v.x + Math.cos(angle) * textDist, v.y + Math.sin(angle) * textDist);
              ctx.restore();
            });
          }
        }
      } else if (obj.type === 'text') {
        ctx.save();
        ctx.globalAlpha = 1;
        const fSize = obj.fontSize || 16;
        ctx.font = `${obj.fontWeight || 'bold'} ${fSize}px ${obj.fontFamily || 'Inter, sans-serif'}`;
        ctx.fillStyle = effectiveDark && (obj.fillColor === '#0f172a' || !obj.fillColor) ? '#f8fafc' : (obj.fillColor || '#0f172a');
        ctx.textAlign = 'left';
        ctx.textBaseline = 'top';
        const lines = (obj.text || '').split('\n');
        lines.forEach((ln, li) => {
          ctx.fillText(ln, obj.transform.x, obj.transform.y + li * (fSize + 6));
        });
        ctx.restore();
      }

      ctx.restore();
    });

    // 5. Render Active Freehand Drawing Preview
    if (activeDragModeRef.current === 'draw' && currentPointsRef.current.length > 1) {
      ctx.save();
      ctx.globalAlpha = stroke.opacity;
      const previewPreset: PenPreset = activeTool === 'highlighter' ? 'highlighter' : penPreset;
      const mappedPts = currentPointsRef.current.map((pt) => ({
        x: pt.x,
        y: pt.y,
        p: pt.pressure ? Math.max(0.45, Math.min(1.45, pt.pressure * 1.6)) : undefined,
      }));
      renderFlexibleInkStroke(
        ctx,
        mappedPts,
        stroke.width,
        previewPreset,
        stroke.color,
        Boolean(stroke.dashArray && stroke.dashArray.length > 0)
      );
      ctx.restore();
    }

    // 5b. Render Active Geometric Shape Drag Preview + Dimension HUD
    if (activeDragModeRef.current === 'shape_preview') {
      const start = startPointerRef.current;
      const end = cursorWorldRef.current;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.setLineDash(stroke.dashArray || []);

      let hudText = '';
      if (activeTool === 'shape_rect') {
        const w = Math.abs(end.x - start.x);
        const h = Math.abs(end.y - start.y);
        ctx.strokeRect(Math.min(start.x, end.x), Math.min(start.y, end.y), w, h);
        hudText = `${Math.round(w)} × ${Math.round(h)}`;
      } else if (activeTool === 'shape_circle') {
        const r = distance(start, end);
        ctx.beginPath();
        ctx.arc(start.x, start.y, r, 0, Math.PI * 2);
        ctx.stroke();
        hudText = `R = ${Math.round(r)}`;
      } else if (activeTool === 'shape_triangle') {
        const w = end.x - start.x;
        ctx.beginPath();
        ctx.moveTo(start.x + w / 2, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.lineTo(start.x, end.y);
        ctx.closePath();
        ctx.stroke();
      } else if (activeTool === 'shape_line') {
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
        const len = Math.round(distance(start, end));
        const deg = Math.round((Math.atan2(start.y - end.y, end.x - start.x) * 180) / Math.PI);
        hudText = `${len}px • ${deg}°`;
      } else if (activeTool === 'shape_plane') {
        const w = Math.max(Math.abs(end.x - start.x), 30);
        const h = Math.max(Math.abs(end.y - start.y), 20);
        const skew = h * 0.55;
        const minX = Math.min(start.x, end.x);
        const minY = Math.min(start.y, end.y);
        ctx.beginPath();
        ctx.moveTo(minX + skew, minY);
        ctx.lineTo(minX + w + skew, minY);
        ctx.lineTo(minX + w, minY + h);
        ctx.lineTo(minX, minY + h);
        ctx.closePath();
        ctx.fillStyle = stroke.color;
        ctx.globalAlpha = 0.12;
        ctx.fill();
        ctx.globalAlpha = 1.0;
        ctx.stroke();
        hudText = `Mặt phẳng (P) ${Math.round(w)}×${Math.round(h)}`;
      } else if (activeTool === 'shape_polygon') {
        const sides = polygonSides || 5;
        const r = distance(start, end);
        if (r > 5) {
          ctx.beginPath();
          for (let i = 0; i < sides; i++) {
            const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
            const px = start.x + r * Math.cos(a);
            const py = start.y + r * Math.sin(a);
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.stroke();
          hudText = `${sides} cạnh • R=${Math.round(r)}`;
        }
      }

      if (hudText) {
        ctx.setLineDash([]);
        ctx.font = `600 ${11 / zoom}px Inter, system-ui, sans-serif`;
        const pad = 6 / zoom;
        const tw = ctx.measureText(hudText).width;
        const bx = end.x + 12 / zoom;
        const by = end.y - 20 / zoom;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.fillRect(bx, by, tw + pad * 2, 18 / zoom);
        ctx.fillStyle = '#38bdf8';
        ctx.fillText(hudText, bx + pad, by + 13 / zoom);
      }
      ctx.restore();
    }

    // 5c. Render Active Polyline (Đường gấp khúc / Đa giác tự do)
    if (activeTool === 'polyline' && polylinePointsRef.current.length > 0) {
      const pPts = polylinePointsRef.current;
      const cur = cursorWorldRef.current;
      ctx.save();
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.width;
      ctx.setLineDash(stroke.dashArray || []);
      ctx.beginPath();
      ctx.moveTo(pPts[0].x, pPts[0].y);
      for (let i = 1; i < pPts.length; i++) {
        ctx.lineTo(pPts[i].x, pPts[i].y);
      }
      ctx.lineTo(cur.x, cur.y);
      ctx.stroke();

      // Draw placed vertices
      ctx.setLineDash([]);
      pPts.forEach((pt, idx) => {
        ctx.fillStyle = idx === 0 ? '#10b981' : '#38bdf8';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 4.5 / zoom, 0, Math.PI * 2);
        ctx.fill();
      });

      const lastPt = pPts[pPts.length - 1];
      const len = Math.round(distance(lastPt, cur));
      const deg = Math.round((Math.atan2(lastPt.y - cur.y, cur.x - lastPt.x) * 180) / Math.PI);
      const hud = `${len}px • ${deg}° (Nhấp đúp để xong)`;
      ctx.font = `600 ${11 / zoom}px Inter, system-ui, sans-serif`;
      const tw = ctx.measureText(hud).width;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
      ctx.fillRect(cur.x + 12 / zoom, cur.y - 20 / zoom, tw + 12 / zoom, 18 / zoom);
      ctx.fillStyle = '#34d399';
      ctx.fillText(hud, cur.x + 18 / zoom, cur.y - 7 / zoom);
      ctx.restore();
    }

    // 6. Render Selection Gizmos & Bounding Box
    document.selectedIds.forEach((id) => {
      const obj = document.objects[id];
      if (!obj) return;
      const b = obj.boundingBox || computeBoundingBox(obj);

      // Render Bounding Box in Select Mode
      if (activeTool === 'select') {
        ctx.save();
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 1.5 / zoom;
        ctx.setLineDash([4 / zoom, 3 / zoom]);
        ctx.strokeRect(b.minX - 4 / zoom, b.minY - 4 / zoom, b.width + 8 / zoom, b.height + 8 / zoom);

        // 8 Corner / Edge Handles
        ctx.setLineDash([]);
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0284c7';
        ctx.lineWidth = 1.5 / zoom;
        const handleSize = 7 / zoom;

        const handles = [
          { x: b.minX - 4 / zoom, y: b.minY - 4 / zoom },
          { x: b.centerX, y: b.minY - 4 / zoom },
          { x: b.maxX + 4 / zoom, y: b.minY - 4 / zoom },
          { x: b.maxX + 4 / zoom, y: b.centerY },
          { x: b.maxX + 4 / zoom, y: b.maxY + 4 / zoom },
          { x: b.centerX, y: b.maxY + 4 / zoom },
          { x: b.minX - 4 / zoom, y: b.maxY + 4 / zoom },
          { x: b.minX - 4 / zoom, y: b.centerY },
        ];

        handles.forEach((h) => {
          ctx.fillRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
          ctx.strokeRect(h.x - handleSize / 2, h.y - handleSize / 2, handleSize, handleSize);
        });

        // Rotation Handle Knob
        const rotY = b.minY - 24 / zoom;
        ctx.beginPath();
        ctx.moveTo(b.centerX, b.minY - 4 / zoom);
        ctx.lineTo(b.centerX, rotY);
        ctx.stroke();

        ctx.beginPath();
        ctx.arc(b.centerX, rotY, handleSize / 1.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        ctx.restore();

        // Render draggable Polygon Vertex handles (Amber control rings for reshaping)
        if (obj.type === 'shape' && obj.shapeType === 'polygon' && obj.params.vertices) {
          ctx.save();
          obj.params.vertices.forEach((v) => {
            ctx.fillStyle = '#f59e0b';
            ctx.strokeStyle = '#ffffff';
            ctx.lineWidth = 2.5 / zoom;
            ctx.beginPath();
            ctx.arc(v.x, v.y, 6.5 / zoom, 0, Math.PI * 2);
            ctx.fill();
            ctx.stroke();

            // Outer subtle glow ring
            ctx.strokeStyle = 'rgba(245, 158, 11, 0.4)';
            ctx.lineWidth = 2 / zoom;
            ctx.beginPath();
            ctx.arc(v.x, v.y, 10 / zoom, 0, Math.PI * 2);
            ctx.stroke();
          });
          ctx.restore();
        }
      }

      // Render Bézier Nodes & Tangent Handles in Direct Select Mode
      if (activeTool === 'direct_select' && obj.type === 'bezier_path') {
        ctx.save();
        obj.nodes.forEach((n) => {
          const isNodeActive = document.activeNodeId?.nodeId === n.id;

          // Tangent lines
          if (n.handleIn.x !== 0 || n.handleIn.y !== 0) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 1 / zoom;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(n.x + n.handleIn.x, n.y + n.handleIn.y);
            ctx.stroke();

            // Tangent handle circular point
            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(n.x + n.handleIn.x, n.y + n.handleIn.y, 4 / zoom, 0, Math.PI * 2);
            ctx.fill();
          }

          if (n.handleOut.x !== 0 || n.handleOut.y !== 0) {
            ctx.strokeStyle = 'rgba(56, 189, 248, 0.7)';
            ctx.lineWidth = 1 / zoom;
            ctx.beginPath();
            ctx.moveTo(n.x, n.y);
            ctx.lineTo(n.x + n.handleOut.x, n.y + n.handleOut.y);
            ctx.stroke();

            ctx.fillStyle = '#38bdf8';
            ctx.beginPath();
            ctx.arc(n.x + n.handleOut.x, n.y + n.handleOut.y, 4 / zoom, 0, Math.PI * 2);
            ctx.fill();
          }

          // Anchor point square
          ctx.fillStyle = isNodeActive ? '#f59e0b' : '#ffffff';
          ctx.strokeStyle = '#0284c7';
          ctx.lineWidth = 1.5 / zoom;
          const aSize = 8 / zoom;
          ctx.fillRect(n.x - aSize / 2, n.y - aSize / 2, aSize, aSize);
          ctx.strokeRect(n.x - aSize / 2, n.y - aSize / 2, aSize, aSize);
        });
        ctx.restore();
      }
    });

    // 7. Render Snap Target Indicator (Vertex = Amber Ring, Midpoint = Emerald Diamond)
    if (snapTargetRef.current) {
      const st = snapTargetRef.current;
      const isMid = snapKindRef.current === 'midpoint';
      ctx.save();
      ctx.strokeStyle = isMid ? '#10b981' : '#f59e0b';
      ctx.fillStyle = isMid ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)';
      ctx.lineWidth = 2 / zoom;
      ctx.beginPath();
      if (isMid) {
        const r = 7 / zoom;
        ctx.moveTo(st.x, st.y - r);
        ctx.lineTo(st.x + r, st.y);
        ctx.lineTo(st.x, st.y + r);
        ctx.lineTo(st.x - r, st.y);
        ctx.closePath();
      } else {
        ctx.arc(st.x, st.y, 8 / zoom, 0, Math.PI * 2);
      }
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    // 8b. Render Marquee Box Selection overlay
    if (activeDragModeRef.current === 'marquee' && marqueeBoxRef.current) {
      const mb = marqueeBoxRef.current;
      const rx = Math.min(mb.x1, mb.x2);
      const ry = Math.min(mb.y1, mb.y2);
      const rw = Math.abs(mb.x2 - mb.x1);
      const rh = Math.abs(mb.y2 - mb.y1);
      ctx.save();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.14)';
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([6 / zoom, 4 / zoom]);
      ctx.fillRect(rx, ry, rw, rh);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.restore();
    }

    // 8. Render Eraser Circle Indicator
    if (activeTool === 'eraser') {
      const cur = cursorWorldRef.current;
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 1.5 / zoom;
      ctx.setLineDash([4 / zoom, 4 / zoom]);
      ctx.beginPath();
      ctx.arc(cur.x, cur.y, 18 / zoom, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  }, [
    isDark,
    pan,
    zoom,
    gridSize,
    canvasBackground,
    document.boardColor,
    polygonSides,
    penPreset,
    document.objects,
    document.selectedIds,
    document.activeNodeId,
    activeTool,
    stroke,
    markDirty,
  ]);

  // Mark canvas dirty whenever React dependencies change
  useEffect(() => {
    isDirtyRef.current = true;
  }, [renderCanvas]);

  // Dirty-flagged 120fps Request Animation Frame loop (Zero idle CPU!)
  useEffect(() => {
    let animId: number;
    const loop = () => {
      if (isDirtyRef.current || isPointerDownRef.current) {
        isDirtyRef.current = false;
        renderCanvas();
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [renderCanvas]);

  // Helper to commit an active Polyline as a polygon or connected segments
  const commitPolyline = useCallback(
    (closeShape = false) => {
      const pts = polylinePointsRef.current;
      if (pts.length < 2) {
        polylinePointsRef.current = [];
        markDirty();
        return;
      }
      const { stroke: st, fill: fl, strokePattern: rawPat, document: doc, addObject: addObj, selectObject: selObj } = useDrawingStore.getState();
      const pat: 'solid' | 'dashed' = rawPat === 'solid' ? 'solid' : 'dashed';
      const shapeId = `poly_${Date.now()}`;
      if (closeShape && pts.length >= 3) {
        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].slice(0, pts.length);
        addObj({
          id: shapeId,
          name: `Đa giác ${pts.length} đỉnh`,
          layerId: doc.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(doc.objects).length + 1,
          type: 'shape',
          shapeType: 'polygon',
          strokePattern: pat,
          stroke: { ...st },
          fill: { ...fl, enabled: true, opacity: 0.12 },
          transform: { x: pts[0].x, y: pts[0].y, scaleX: 1, scaleY: 1, rotation: 0 },
          params: { vertices: [...pts], vertexLabels: labels, sides: pts.length },
        });
        selObj(shapeId);
      } else {
        for (let i = 0; i < pts.length - 1; i++) {
          addObj({
            id: `${shapeId}_${i}`,
            name: `Đoạn thẳng ${i + 1}`,
            layerId: doc.activeLayerId,
            visible: true,
            locked: false,
            zIndex: Object.keys(doc.objects).length + 1 + i,
            type: 'shape',
            shapeType: 'line',
            strokePattern: pat,
            stroke: { ...st },
            transform: { x: pts[i].x, y: pts[i].y, scaleX: 1, scaleY: 1, rotation: 0 },
            params: { x2: pts[i + 1].x, y2: pts[i + 1].y },
          });
        }
      }
      polylinePointsRef.current = [];
      markDirty();
    },
    [markDirty]
  );

  // Global Keyboard Shortcuts (Undo, Redo, Delete, Tool Switch, Space-to-Pan, D-for-Dashed)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || (e.target as HTMLElement)?.isContentEditable) {
        return;
      }

      if (e.code === 'Space' && !e.repeat) {
        e.preventDefault();
        spacePressedRef.current = true;
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
        e.preventDefault();
        if (e.shiftKey) {
          useDrawingStore.getState().redo();
        } else {
          useDrawingStore.getState().undo();
        }
      } else if ((e.ctrlKey || e.metaKey) && (e.key === 'y' || e.key === 'Y')) {
        e.preventDefault();
        useDrawingStore.getState().redo();
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        const selIds = useDrawingStore.getState().document.selectedIds;
        if (selIds.length > 0) {
          e.preventDefault();
          selIds.forEach((id) => useDrawingStore.getState().removeObject(id));
          useDrawingStore.getState().clearSelection();
        }
      } else if (e.key === 'd' || e.key === 'D') {
        const curPattern = useDrawingStore.getState().strokePattern;
        useDrawingStore.getState().setStrokePattern(curPattern === 'dashed' ? 'solid' : 'dashed');
      } else if (e.key === 'Enter') {
        if (polylinePointsRef.current.length >= 2) {
          e.preventDefault();
          commitPolyline(false);
        }
      } else if (e.key === 'e' || e.key === 'E') {
        useDrawingStore.getState().setTool('eraser');
      } else if (e.key === 'p' || e.key === 'P') {
        useDrawingStore.getState().setTool('pen');
      } else if (e.key === 'v' || e.key === 'V') {
        useDrawingStore.getState().setTool('select');
      } else if (e.key === 'h' || e.key === 'H') {
        useDrawingStore.getState().setTool('hand');
      } else if (e.key === 'l' || e.key === 'L') {
        useDrawingStore.getState().setTool('shape_line');
      } else if (e.key === 'c' || e.key === 'C') {
        useDrawingStore.getState().setTool('shape_circle');
      } else if (e.key === 't' || e.key === 'T') {
        useDrawingStore.getState().setTool('shape_triangle');
      } else if (e.key === 'r' || e.key === 'R') {
        useDrawingStore.getState().setTool('shape_rect');
      } else if (e.key === '1') {
        useDrawingStore.getState().setTool('select');
      } else if (e.key === '2') {
        useDrawingStore.getState().setTool('pen');
      } else if (e.key === '3') {
        useDrawingStore.getState().setTool('polyline');
      } else if (e.key === '4') {
        useDrawingStore.getState().setTool('shape_line');
      } else if (e.key === '5') {
        useDrawingStore.getState().setTool('shape_triangle');
      } else if (e.key === '6') {
        useDrawingStore.getState().setTool('shape_rect');
      } else if (e.key === '7') {
        useDrawingStore.getState().setTool('shape_circle');
      } else if (e.key === '8') {
        useDrawingStore.getState().setTool('shape_plane');
      } else if (e.key === 'Escape') {
        if (polylinePointsRef.current.length > 0) {
          polylinePointsRef.current = [];
          markDirty();
        }
        useDrawingStore.getState().clearSelection();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spacePressedRef.current = false;
      }
    };

    const handlePasteImage = async (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of Array.from(items)) {
        if (item.type.startsWith('image/')) {
          const blob = item.getAsFile();
          if (!blob) continue;
          e.preventDefault();
          try {
            const state = useDrawingStore.getState();
            const shapes = await extractShapesFromImageFile(blob, state.document.activeLayerId);
            if (shapes.length > 0) {
              shapes.forEach((s) => state.addObject(s));
              state.setLive3DSplit(true);
              state.extrudeSelected(4.5);
              markDirty();
            }
          } catch (err) {
            console.warn('Paste image extraction failed:', err);
          }
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('paste', handlePasteImage);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('paste', handlePasteImage);
    };
  }, [commitPolyline, markDirty]);

  // ---------------------------------------------------------------------------
  // Pointer Event Handlers (Mouse, Stylus, Touch)
  // ---------------------------------------------------------------------------
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rawPos = screenToWorld(e.clientX, e.clientY);
    const snapRes = applySnapping(rawPos);
    const pos = snapRes.point;
    cursorWorldRef.current = pos;
    isPointerDownRef.current = true;
    startPointerRef.current = pos;
    lastPointerClientRef.current = { x: e.clientX, y: e.clientY };

    // Pan viewport if Hand Tool is active, Space is held, Middle / Right click, or Alt + click
    if (activeTool === 'hand' || spacePressedRef.current || e.buttons === 4 || e.buttons === 2 || (e.buttons === 1 && e.altKey)) {
      activeDragModeRef.current = 'pan';
      return;
    }

    // 0. Polyline / Connected Multi-Segment Tool
    if (activeTool === 'polyline') {
      const pPts = polylinePointsRef.current;
      // Check if clicking back on the first vertex to close polygon
      if (pPts.length >= 3 && distance(pos, pPts[0]) <= 14 / zoom) {
        commitPolyline(true);
      } else {
        polylinePointsRef.current = [...pPts, pos];
        markDirty();
      }
      isPointerDownRef.current = false;
      return;
    }

    // 1. Direct Selection Mode (Node Editing)
    if (activeTool === 'direct_select') {
      const selId = document.selectedIds[0];
      const obj = selId ? document.objects[selId] : null;

      if (obj && obj.type === 'bezier_path') {
        const clickTolerance = 12 / zoom;
        // Check tangent handles first
        for (const n of obj.nodes) {
          if (distance(pos, { x: n.x + n.handleIn.x, y: n.y + n.handleIn.y }) <= clickTolerance) {
            draggedNodeRef.current = { objectId: selId, nodeId: n.id, handle: 'in' };
            activeDragModeRef.current = 'move_handle';
            selectNode({ objectId: selId, nodeId: n.id, handle: 'in' });
            return;
          }
          if (distance(pos, { x: n.x + n.handleOut.x, y: n.y + n.handleOut.y }) <= clickTolerance) {
            draggedNodeRef.current = { objectId: selId, nodeId: n.id, handle: 'out' };
            activeDragModeRef.current = 'move_handle';
            selectNode({ objectId: selId, nodeId: n.id, handle: 'out' });
            return;
          }
        }

        // Check anchor points
        for (const n of obj.nodes) {
          if (distance(pos, { x: n.x, y: n.y }) <= clickTolerance) {
            draggedNodeRef.current = { objectId: selId, nodeId: n.id, handle: 'anchor' };
            activeDragModeRef.current = 'move_node';
            selectNode({ objectId: selId, nodeId: n.id, handle: 'anchor' });
            return;
          }
        }
      }

      // Hit test other objects to select for node editing
      let clickedId: string | null = null;
      for (const o of Object.values(document.objects)) {
        if (hitTestObject(pos, o, 10 / zoom)) {
          clickedId = o.id;
          break;
        }
      }
      selectObject(clickedId);
      return;
    }

    // 2. Object Selection Mode
    if (activeTool === 'select') {
      // First: Check if clicking on any vertex handle of a polygon (to reshape edges/corners freely)
      const hitTolerance = 14 / zoom;
      // Check selected polygons first
      for (const selId of document.selectedIds) {
        const obj = document.objects[selId];
        if (obj && obj.type === 'shape' && obj.shapeType === 'polygon' && obj.params.vertices) {
          for (let i = 0; i < obj.params.vertices.length; i++) {
            if (distance(pos, obj.params.vertices[i]) <= hitTolerance) {
              activeDragModeRef.current = 'move_polygon_vertex';
              draggedVertexRef.current = { objectId: selId, vertexIndex: i };
              return;
            }
          }
        }
      }
      // Check any polygon on the canvas
      for (const obj of Object.values(document.objects)) {
        if (obj.visible && obj.type === 'shape' && obj.shapeType === 'polygon' && obj.params.vertices) {
          for (let i = 0; i < obj.params.vertices.length; i++) {
            if (distance(pos, obj.params.vertices[i]) <= hitTolerance) {
              selectObject(obj.id);
              activeDragModeRef.current = 'move_polygon_vertex';
              draggedVertexRef.current = { objectId: obj.id, vertexIndex: i };
              return;
            }
          }
        }
      }

      let clickedId: string | null = null;
      const sortedHitCandidates = Object.values(document.objects).sort((a, b) => b.zIndex - a.zIndex);
      for (const o of sortedHitCandidates) {
        if (hitTestObject(pos, o, 10 / zoom)) {
          clickedId = o.id;
          break;
        }
      }

      if (clickedId && document.selectedIds.includes(clickedId) && !e.shiftKey) {
        activeDragModeRef.current = 'move_object';
        return;
      }

      if (clickedId) {
        selectObject(clickedId, e.shiftKey);
        activeDragModeRef.current = 'move_object';
        return;
      }

      // Check if clicking inside unified bounding box of multi-selection to drag entire group smoothly
      if (document.selectedIds.length > 1) {
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        document.selectedIds.forEach((sid) => {
          const sobj = document.objects[sid];
          if (!sobj) return;
          const b = sobj.boundingBox || computeBoundingBox(sobj);
          minX = Math.min(minX, b.minX);
          minY = Math.min(minY, b.minY);
          maxX = Math.max(maxX, b.maxX);
          maxY = Math.max(maxY, b.maxY);
        });
        if (pos.x >= minX - 10 && pos.x <= maxX + 10 && pos.y >= minY - 10 && pos.y <= maxY + 10) {
          activeDragModeRef.current = 'move_object';
          return;
        }
      }

      if (!e.shiftKey) clearSelection();
      // Empty space drag in Select mode -> Marquee Box Selection for text & shapes (use Space+Drag or Hand tool to pan)
      activeDragModeRef.current = 'marquee';
      marqueeBoxRef.current = { x1: pos.x, y1: pos.y, x2: pos.x, y2: pos.y };
      markDirty();
      return;
    }

    // 2c. Text Tool (Click to place text or math note)
    if (activeTool === 'text') {
      e.preventDefault();
      isPointerDownRef.current = false;
      if (textDraft) {
        if (textDraft.value.trim()) {
          const tObj: TextObject = {
            id: `txt_${Date.now()}`,
            name: textDraft.value.trim().slice(0, 24),
            layerId: document.activeLayerId,
            visible: true,
            locked: false,
            zIndex: Object.keys(document.objects).length + 1,
            type: 'text',
            stroke: { ...stroke },
            fillColor: stroke.color,
            text: textDraft.value.trim(),
            fontSize: 18,
            fontFamily: 'Inter, system-ui, sans-serif',
            transform: { x: textDraft.x, y: textDraft.y, scaleX: 1, scaleY: 1, rotation: 0 },
          };
          addObject(tObj);
        }
      }
      textOpenedAtRef.current = Date.now();
      setTextDraft({ x: pos.x, y: pos.y, value: '' });
      return;
    }

    // 2b. Eraser Tool (Click to erase - preserves locked PDF/image backgrounds)
    if (activeTool === 'eraser') {
      activeDragModeRef.current = 'erase';
      const tolerance = 24 / zoom;
      for (const o of Object.values(document.objects)) {
        if (!o.locked && hitTestObject(pos, o, tolerance)) {
          removeObject(o.id);
          break;
        }
      }
      return;
    }

    // 3. Freehand Drawing Tools (Pen, Pencil, Brush, Marker, Highlighter)
    if (
      activeTool === 'pen' ||
      activeTool === 'pencil' ||
      activeTool === 'brush' ||
      activeTool === 'marker' ||
      activeTool === 'highlighter' ||
      activeTool === 'technical_pen'
    ) {
      activeDragModeRef.current = 'draw';
      currentPointsRef.current = [
        {
          x: pos.x,
          y: pos.y,
          pressure: e.pressure || 0.5,
          time: Date.now(),
        },
      ];
      return;
    }

    // 4. Shape Tools (Rectangle, Circle, Line)
    if (activeTool.startsWith('shape_')) {
      activeDragModeRef.current = 'shape_preview';
      return;
    }

    // 5. Bézier Pen Tool
    if (activeTool === 'bezier_pen') {
      const selId = document.selectedIds[0];
      const existingObj = selId ? document.objects[selId] : null;

      if (existingObj && existingObj.type === 'bezier_path') {
        const newNode: BezierNode = {
          id: `node_${Date.now()}`,
          x: pos.x,
          y: pos.y,
          handleIn: { x: -20, y: 0 },
          handleOut: { x: 20, y: 0 },
          type: 'smooth',
        };
        const updatedNodes = [...existingObj.nodes, newNode];
        updateObject(selId, { nodes: updatedNodes });
      } else {
        const newBezier: BezierPathObject = {
          id: `bezier_${Date.now()}`,
          name: 'Đường cong Bézier',
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'bezier_path',
          stroke: { ...stroke },
          fill: { ...fill },
          transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
          isClosed: false,
          nodes: [
            {
              id: `node_${Date.now()}`,
              x: pos.x,
              y: pos.y,
              handleIn: { x: 0, y: 0 },
              handleOut: { x: 25, y: 0 },
              type: 'smooth',
            },
          ],
        };
        addObject(newBezier);
      }
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rawPos = screenToWorld(e.clientX, e.clientY);
    const anchor =
      activeDragModeRef.current === 'shape_preview'
        ? startPointerRef.current
        : activeTool === 'polyline' && polylinePointsRef.current.length > 0
        ? polylinePointsRef.current[polylinePointsRef.current.length - 1]
        : undefined;
    const snapRes = applySnapping(rawPos, e.shiftKey, anchor);
    const pos = snapRes.point;
    cursorWorldRef.current = pos;

    if (snapRes.kind === 'vertex' || snapRes.kind === 'midpoint') {
      snapTargetRef.current = pos;
      snapKindRef.current = snapRes.kind;
    } else {
      snapTargetRef.current = null;
      snapKindRef.current = null;
    }

    if (coordHudRef.current) {
      const snapTag = snapRes.kind === 'midpoint' ? ' • Trung điểm' : snapRes.kind === 'vertex' ? ' • Bắt điểm' : '';
      coordHudRef.current.textContent = `x: ${Math.round(pos.x)}  y: ${Math.round(pos.y)}${snapTag}`;
    }
    markDirty();

    if (!isPointerDownRef.current) return;

    // Marquee Box Selection drag
    if (activeDragModeRef.current === 'marquee' && marqueeBoxRef.current) {
      marqueeBoxRef.current.x2 = pos.x;
      marqueeBoxRef.current.y2 = pos.y;
      markDirty();
      return;
    }

    // Viewport Panning (Kéo di chuyển không gian vẽ mượt mà trên mọi thiết bị)
    if (activeDragModeRef.current === 'pan') {
      const dx = e.clientX - lastPointerClientRef.current.x;
      const dy = e.clientY - lastPointerClientRef.current.y;
      lastPointerClientRef.current = { x: e.clientX, y: e.clientY };
      setPan((prev) => ({
        x: prev.x + dx,
        y: prev.y + dy,
      }));
      return;
    }

    // Continuous Erasing on Drag (preserves locked PDF/image backgrounds)
    if (activeDragModeRef.current === 'erase') {
      const tolerance = 24 / zoom;
      for (const o of Object.values(document.objects)) {
        if (!o.locked && hitTestObject(pos, o, tolerance)) {
          removeObject(o.id);
          break;
        }
      }
      return;
    }

    // Freehand Drawing Recording (uses getCoalescedEvents for silky 120Hz+ hardware ink)
    if (activeDragModeRef.current === 'draw') {
      const nativeEvt = e.nativeEvent as PointerEvent & { getCoalescedEvents?: () => PointerEvent[] };
      const coalesced = typeof nativeEvt.getCoalescedEvents === 'function' ? nativeEvt.getCoalescedEvents() : null;
      if (coalesced && coalesced.length > 0) {
        const now = Date.now();
        for (const ce of coalesced) {
          const wp = screenToWorld(ce.clientX, ce.clientY);
          currentPointsRef.current.push({
            x: wp.x,
            y: wp.y,
            pressure: ce.pressure || e.pressure || 0.5,
            time: now,
          });
        }
      } else {
        currentPointsRef.current.push({
          x: pos.x,
          y: pos.y,
          pressure: e.pressure || 0.5,
          time: Date.now(),
        });
      }
      return;
    }

    // Real-time Reshaping: Move single Polygon Vertex
    if (activeDragModeRef.current === 'move_polygon_vertex' && draggedVertexRef.current) {
      const { objectId, vertexIndex } = draggedVertexRef.current;
      const obj = document.objects[objectId];
      if (obj && obj.type === 'shape' && obj.params.vertices) {
        const newVerts = [...obj.params.vertices];
        newVerts[vertexIndex] = { x: pos.x, y: pos.y };
        const updatedObj: ShapeObject = {
          ...obj,
          params: {
            ...obj.params,
            vertices: newVerts,
          },
        };
        updateObject(objectId, {
          params: updatedObj.params,
          boundingBox: computeBoundingBox(updatedObj),
        });
      }
      return;
    }

    // Moving Bounding Box / Object
    if (activeDragModeRef.current === 'move_object') {
      const dx = pos.x - startPointerRef.current.x;
      const dy = pos.y - startPointerRef.current.y;
      document.selectedIds.forEach((id) => {
        const obj = document.objects[id];
        if (!obj || obj.locked) return;

        if (obj.type === 'freehand_stroke') {
          const pts = obj.rawPoints.map((p) => ({ ...p, x: p.x + dx, y: p.y + dy }));
          updateObject(id, { rawPoints: pts, smoothedPoints: smoothStrokePoints(pts) });
        } else if (obj.type === 'bezier_path') {
          const nodes = obj.nodes.map((n) => ({ ...n, x: n.x + dx, y: n.y + dy }));
          updateObject(id, { nodes });
        } else if (obj.type === 'shape') {
          if (obj.shapeType === 'polygon' && obj.params.vertices) {
            const newVerts = obj.params.vertices.map((v) => ({ x: v.x + dx, y: v.y + dy }));
            const updatedObj: ShapeObject = {
              ...obj,
              transform: {
                ...obj.transform,
                x: obj.transform.x + dx,
                y: obj.transform.y + dy,
              },
              params: {
                ...obj.params,
                vertices: newVerts,
              },
            };
            updateObject(id, {
              transform: updatedObj.transform,
              params: updatedObj.params,
              boundingBox: computeBoundingBox(updatedObj),
            });
          } else {
            updateObject(id, {
              transform: {
                ...obj.transform,
                x: obj.transform.x + dx,
                y: obj.transform.y + dy,
              },
            });
          }
        } else if (obj.type === 'image_overlay' || obj.type === 'text') {
          const nextTransform = {
            ...obj.transform,
            x: obj.transform.x + dx,
            y: obj.transform.y + dy,
          };
          updateObject(id, {
            transform: nextTransform,
            boundingBox: computeBoundingBox({ ...obj, transform: nextTransform }),
          });
        }
      });
      startPointerRef.current = pos;
      return;
    }

    // Node Editing: Move Anchor or Tangent Handle
    if (draggedNodeRef.current) {
      const { objectId, nodeId, handle } = draggedNodeRef.current;
      const obj = document.objects[objectId];
      if (obj && obj.type === 'bezier_path') {
        const targetNode = obj.nodes.find((n) => n.id === nodeId);
        if (targetNode) {
          if (handle === 'anchor') {
            updateNode(objectId, nodeId, { x: pos.x, y: pos.y });
          } else if (handle === 'in') {
            updateNode(objectId, nodeId, {
              handleIn: { x: pos.x - targetNode.x, y: pos.y - targetNode.y },
            });
          } else if (handle === 'out') {
            updateNode(objectId, nodeId, {
              handleOut: { x: pos.x - targetNode.x, y: pos.y - targetNode.y },
            });
          }
        }
      }
    }
  };

  const handlePointerUp = (e?: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isPointerDownRef.current) return;
    isPointerDownRef.current = false;

    if (activeDragModeRef.current === 'marquee' && marqueeBoxRef.current) {
      const mb = marqueeBoxRef.current;
      marqueeBoxRef.current = null;
      activeDragModeRef.current = 'none';
      const boxMinX = Math.min(mb.x1, mb.x2);
      const boxMaxX = Math.max(mb.x1, mb.x2);
      const boxMinY = Math.min(mb.y1, mb.y2);
      const boxMaxY = Math.max(mb.y1, mb.y2);
      if (boxMaxX - boxMinX > 4 || boxMaxY - boxMinY > 4) {
        const matchedIds: string[] = [];
        Object.values(document.objects).forEach((obj) => {
          if (!obj.visible || obj.locked) return;
          const b = obj.boundingBox || computeBoundingBox(obj);
          const overlaps =
            b.maxX >= boxMinX && b.minX <= boxMaxX && b.maxY >= boxMinY && b.minY <= boxMaxY;
          if (overlaps) matchedIds.push(obj.id);
        });
        if (matchedIds.length > 0) {
          matchedIds.forEach((id, idx) => selectObject(id, idx > 0 || Boolean(e?.shiftKey)));
        }
      }
      markDirty();
      return;
    }

    if (activeDragModeRef.current === 'erase') {
      activeDragModeRef.current = 'none';
      return;
    }

    if (activeDragModeRef.current === 'move_polygon_vertex') {
      commitHistory();
      activeDragModeRef.current = 'none';
      draggedVertexRef.current = null;
      return;
    }

    if (activeDragModeRef.current === 'move_object') {
      commitHistory();
    }

    // 1. Commit Freehand Stroke
    if (activeDragModeRef.current === 'draw' && currentPointsRef.current.length > 2) {
      const pts = currentPointsRef.current;
      const smoothed = smoothStrokePoints(pts);
      const strokeId = `stroke_${Date.now()}`;

      const rawPattern = useDrawingStore.getState().strokePattern;
      const strokePat: 'solid' | 'dashed' = rawPattern === 'solid' ? 'solid' : 'dashed';

      const newStroke: FreehandStrokeObject = {
        id: strokeId,
        name: `Nét vẽ tự do ${Object.keys(document.objects).length + 1}`,
        layerId: document.activeLayerId,
        visible: true,
        locked: false,
        zIndex: Object.keys(document.objects).length + 1,
        type: 'freehand_stroke',
        tool: (activeTool as FreehandStrokeObject['tool']) || 'pen',
        stroke: { ...stroke },
        strokePattern: strokePat,
        transform: { x: 0, y: 0, scaleX: 1, scaleY: 1, rotation: 0 },
        rawPoints: pts,
        smoothedPoints: smoothed,
      };

      addObject(newStroke);

      // Run Mathematical Sketch-to-Geometry Pattern Recognizer
      const recognition = recognizeSketch(pts);
      if (recognition.recognized) {
        if (autoShape) {
          acceptSketchRecognitionForStroke(recognition, strokeId);
        } else {
          setRecognitionPrompt(recognition, strokeId);
        }
      }
    }

    // 2. Commit Shape Creation
    if (activeDragModeRef.current === 'shape_preview') {
      const start = startPointerRef.current;
      const end = cursorWorldRef.current;
      const shapeId = `shape_${Date.now()}`;

      let shapeObj: ShapeObject | null = null;
      if (activeTool === 'shape_rect') {
        shapeObj = {
          id: shapeId,
          name: 'Hình chữ nhật',
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'shape',
          shapeType: 'rect',
          stroke: { ...stroke },
          fill: { ...fill },
          transform: { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y), scaleX: 1, scaleY: 1, rotation: 0 },
          params: { width: Math.abs(end.x - start.x), height: Math.abs(end.y - start.y) },
        };
      } else if (activeTool === 'shape_circle') {
        const r = distance(start, end);
        shapeObj = {
          id: shapeId,
          name: 'Đường tròn',
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'shape',
          shapeType: 'circle',
          stroke: { ...stroke },
          fill: { ...fill },
          transform: { x: start.x, y: start.y, scaleX: 1, scaleY: 1, rotation: 0 },
          params: { radius: r },
        };
      } else if (activeTool === 'shape_line') {
        const rawPat = useDrawingStore.getState().strokePattern;
        const linePat: 'solid' | 'dashed' = rawPat === 'solid' ? 'solid' : 'dashed';
        shapeObj = {
          id: shapeId,
          name: 'Đoạn thẳng',
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'shape',
          shapeType: 'line',
          strokePattern: linePat,
          stroke: { ...stroke },
          transform: { x: start.x, y: start.y, scaleX: 1, scaleY: 1, rotation: 0 },
          params: { x2: end.x, y2: end.y },
        };
      } else if (activeTool === 'shape_plane') {
        const w = Math.max(Math.abs(end.x - start.x), 80);
        const h = Math.max(Math.abs(end.y - start.y), 50);
        const skew = h * 0.55;
        const minX = Math.min(start.x, end.x);
        const minY = Math.min(start.y, end.y);
        const verts: Vector2D[] = [
          { x: Math.round(minX + skew), y: Math.round(minY) },
          { x: Math.round(minX + w + skew), y: Math.round(minY) },
          { x: Math.round(minX + w), y: Math.round(minY + h) },
          { x: Math.round(minX), y: Math.round(minY + h) },
        ];

        shapeObj = {
          id: shapeId,
          name: 'Mặt phẳng (P)',
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'shape',
          shapeType: 'polygon',
          stroke: { ...stroke, width: stroke.width || 2 },
          fill: { color: stroke.color || '#38bdf8', opacity: 0.12, enabled: true },
          transform: { x: minX, y: minY, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            vertices: verts,
            vertexLabels: ['(P)'],
            sides: 4,
          },
        };
      } else if (activeTool === 'shape_polygon' || activeTool === 'shape_triangle') {
        const sides = activeTool === 'shape_triangle' ? 3 : (polygonSides || 5);
        const r = Math.max(distance(start, end), 35);
        const verts: Vector2D[] = [];
        for (let i = 0; i < sides; i++) {
          const a = (i / sides) * Math.PI * 2 - Math.PI / 2;
          verts.push({
            x: Math.round(start.x + r * Math.cos(a)),
            y: Math.round(start.y + r * Math.sin(a)),
          });
        }
        const labels = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J'].slice(0, sides);
        const names: Record<number, string> = {
          3: 'Tam giác',
          4: 'Tứ giác',
          5: 'Ngũ giác',
          6: 'Lục giác',
          8: 'Bát giác',
        };
        const shapeTitle = `${names[sides] || `Đa giác ${sides} đỉnh`} ${labels.join('')}`;

        shapeObj = {
          id: shapeId,
          name: shapeTitle,
          layerId: document.activeLayerId,
          visible: true,
          locked: false,
          zIndex: Object.keys(document.objects).length + 1,
          type: 'shape',
          shapeType: 'polygon',
          stroke: { ...stroke },
          fill: { ...fill, enabled: true, opacity: 0.12 },
          transform: { x: start.x, y: start.y, scaleX: 1, scaleY: 1, rotation: 0 },
          params: {
            sides,
            radius: r,
            vertices: verts,
            vertexLabels: labels,
          },
        };
      }

      if (shapeObj) {
        addObject(shapeObj);
        selectObject(shapeId);
      }
    }

    activeDragModeRef.current = 'none';
    draggedNodeRef.current = null;
    currentPointsRef.current = [];
  };

  // Wheel Zoom (Centered on Cursor)
  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    setZoom((prevZoom) => {
      const nextZoom = Math.max(0.1, Math.min(5.0, prevZoom * zoomFactor));
      // Adjust pan to keep cursor position fixed in world space
      setPan((prevPan) => ({
        x: mouseX - (mouseX - prevPan.x) * (nextZoom / prevZoom),
        y: mouseY - (mouseY - prevPan.y) * (nextZoom / prevZoom),
      }));
      return nextZoom;
    });
  };

  const handleDropFiles = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;

    const state = useDrawingStore.getState();
    const cw = canvasRef.current?.clientWidth || 1200;
    const ch = canvasRef.current?.clientHeight || 760;

    for (const file of files) {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.pdf') || file.type === 'application/pdf') {
        try {
          const pdfPages = await importPdfToPages(file, cw, ch);
          pdfPages.forEach((p, idx) => {
            const bgElem = p.elements[0];
            if (!bgElem || !bgElem.imageDataUrl) return;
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
            state.addCustomBoard(p.title, {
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
          markDirty();
        } catch (err) {
          console.warn('Drop PDF failed:', err);
        }
      } else if (file.type.startsWith('image/') || /\.(png|jpe?g|webp|gif)$/i.test(lower)) {
        try {
          const { dataUrl, width, height } = await importImageFile(file, cw, ch);
          const worldCenter = screenToWorld(e.clientX, e.clientY);
          const imgObj: ImageOverlayObject = {
            id: `img_ov_${Date.now()}`,
            name: file.name,
            layerId: state.document.activeLayerId,
            visible: true,
            locked: false,
            zIndex: 0,
            type: 'image_overlay',
            stroke: { color: '#0284c7', width: 1, opacity: 1, lineCap: 'round', lineJoin: 'round' },
            transform: { x: Math.round(worldCenter.x - width / 2), y: Math.round(worldCenter.y - height / 2), scaleX: 1, scaleY: 1, rotation: 0 },
            imageDataUrl: dataUrl,
            width,
            height,
          };
          state.addObject(imgObj);
          state.selectObject(imgObj.id);
          markDirty();
        } catch (err) {
          console.warn('Drop image failed:', err);
        }
      }
    }
  };

  const commitVectorTextDraft = () => {
    if (!textDraft) return;
    const trimmed = textDraft.value.trim();
    if (textDraft.editingId) {
      if (trimmed) {
        updateObject(textDraft.editingId, { text: trimmed, name: trimmed.slice(0, 24) });
      }
    } else if (trimmed) {
      const tObj: TextObject = {
        id: `txt_${Date.now()}`,
        name: trimmed.slice(0, 24),
        layerId: document.activeLayerId,
        visible: true,
        locked: false,
        zIndex: Object.keys(document.objects).length + 1,
        type: 'text',
        stroke: { ...stroke },
        fillColor: stroke.color,
        text: trimmed,
        fontSize: 18,
        fontFamily: 'Inter, system-ui, sans-serif',
        transform: { x: textDraft.x, y: textDraft.y, scaleX: 1, scaleY: 1, rotation: 0 },
      };
      addObject(tObj);
      selectObject(tObj.id);
    }
    setTextDraft(null);
  };

  const selectedSingleObj = document.selectedIds[0] ? document.objects[document.selectedIds[0]] : null;

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingFile(true);
      }}
      onDragLeave={() => setIsDraggingFile(false)}
      onDrop={handleDropFiles}
      className="relative w-full h-full select-none overflow-hidden bg-slate-50 dark:bg-slate-950"
    >
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={() => handlePointerUp()}
        onDoubleClick={(e) => {
          if (activeTool === 'polyline' && polylinePointsRef.current.length >= 2) {
            commitPolyline(false);
            return;
          }
          const pos = screenToWorld(e.clientX, e.clientY);
          const hitText = Object.values(document.objects).find(
            (o) => o.type === 'text' && hitTestObject(pos, o, 12 / zoom)
          ) as TextObject | undefined;
          if (hitText) {
            setTextDraft({
              x: hitText.transform.x,
              y: hitText.transform.y,
              value: hitText.text,
              editingId: hitText.id,
            });
          }
        }}
        onWheel={handleWheel}
        onContextMenu={(e) => e.preventDefault()}
        className={`w-full h-full block touch-none ${
          activeTool === 'hand' || spacePressedRef.current
            ? 'cursor-grab active:cursor-grabbing'
            : activeTool === 'select'
            ? 'cursor-default'
            : activeTool === 'eraser'
            ? 'cursor-cell'
            : 'cursor-crosshair'
        }`}
      />

      {/* Lightweight Zero-Re-Render Coordinate & Snap HUD */}
      <div className="absolute bottom-4 left-4 z-30 pointer-events-none flex items-center space-x-2 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-xl shadow-md text-[11px] font-mono text-slate-600 dark:text-slate-300">
        <div ref={coordHudRef}>x: 0  y: 0</div>
        <span className="text-slate-300 dark:text-slate-700">|</span>
        <span className="text-slate-400">Shift: Góc chuẩn • D: Nét đứt • Space: Kéo bảng</span>
      </div>

      {/* Floating Bottom-Right: VIEWPORT NAVIGATION & ZOOM CONTROLS */}
      <div className="absolute bottom-4 right-4 z-30 flex items-center space-x-1.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-1.5 rounded-2xl shadow-xl text-xs select-none">
        {/* Toggle Hand / Pan Tool */}
        <button
          onClick={() => useDrawingStore.getState().setTool(activeTool === 'hand' ? 'select' : 'hand')}
          className={`px-2.5 py-1.5 rounded-xl font-semibold flex items-center space-x-1.5 transition-colors ${
            activeTool === 'hand'
              ? 'bg-primary-600 text-white shadow-xs'
              : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
          }`}
          title="Bàn tay di chuyển không gian (H / Phím Space): Nhấp & kéo bất kỳ đâu để di chuyển không gian vẽ"
        >
          <Hand className="w-4 h-4" />
          <span className="hidden sm:inline">Di chuyển</span>
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

        {/* Zoom Out */}
        <button
          onClick={() => setZoom((z) => Math.max(0.2, Math.round((z - 0.15) * 100) / 100))}
          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Thu nhỏ (-)"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        {/* Zoom Percentage */}
        <button
          onClick={() => setZoom(1.0)}
          className="px-2 py-1 font-mono font-bold text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Tỷ lệ phóng to (Nhấp để về 100%)"
        >
          {Math.round(zoom * 100)}%
        </button>

        {/* Zoom In */}
        <button
          onClick={() => setZoom((z) => Math.min(4.0, Math.round((z + 0.15) * 100) / 100))}
          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Phóng to (+)"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        {/* Center / Fit Viewport */}
        <button
          onClick={() => {
            setZoom(1.0);
            setPan({ x: 0, y: 0 });
          }}
          className="p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
          title="Căn giữa không gian vẽ (Trọng tâm O)"
        >
          <Maximize2 className="w-4 h-4" />
        </button>

        <div className="h-4 w-px bg-slate-200 dark:bg-slate-700" />

        {/* Quick 360° Live Orbit Toggle directly inside Freeform Draw */}
        <button
          onClick={() => {
            const st = useDrawingStore.getState();
            st.setLive3DSplit(!st.isLive3DSplit);
          }}
          className="px-2.5 py-1.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-semibold flex items-center space-x-1 shadow-xs transition-colors"
          title="Mở/Đóng khung xoay 3D 360° trực tiếp bên cạnh bảng vẽ"
        >
          <RotateCw className="w-3.5 h-3.5" />
          <span>360°</span>
        </button>
      </div>

      {/* Sketch-to-Geometry Recognition Suggestion Banner */}
      {activeRecognition && recognizedStrokeId && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-gradient-to-r from-amber-500/95 to-primary-600/95 text-white backdrop-blur-md px-4 py-2.5 rounded-xl shadow-xl border border-white/20 flex items-center space-x-4 animate-in fade-in slide-in-from-top-3">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-4 h-4 text-amber-200 animate-pulse" />
            <span className="text-xs font-semibold">
              Nhận diện hình học: <strong className="text-amber-100">{activeRecognition.description}</strong>
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <button
              onClick={acceptSketchRecognition}
              className="px-3 py-1 bg-white text-primary-700 hover:bg-amber-50 rounded-lg text-xs font-bold transition-all shadow-sm flex items-center space-x-1"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Chuyển thành Hình Học</span>
            </button>
            <button
              onClick={dismissSketchRecognition}
              className="px-2 py-1 hover:bg-black/20 text-white rounded-lg text-xs font-medium transition-colors"
              title="Giữ nét vẽ tự do ban đầu"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Drag & Drop File Overlay */}
      {isDraggingFile && (
        <div className="pointer-events-none absolute inset-3 z-40 rounded-2xl border-2 border-dashed border-sky-400 bg-sky-950/60 backdrop-blur-xs flex flex-col items-center justify-center text-sky-100">
          <Upload className="w-10 h-10 text-sky-400 mb-2 animate-bounce" />
          <div className="text-sm font-bold">Thả Ảnh hoặc File PDF vào đây để vẽ / dựng hình đè lên</div>
        </div>
      )}

      {/* Quick Multi-Select / Lock Pill */}
      {document.selectedIds.length > 0 && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900/95 border border-sky-500/60 shadow-xl text-xs text-slate-100">
          <span className="text-sky-300 font-bold">
            {document.selectedIds.length > 1
              ? `Đã chọn ${document.selectedIds.length} đối tượng (Kéo để di chuyển nhóm)`
              : selectedSingleObj?.name || 'Đã chọn 1'}
          </span>
          {selectedSingleObj && selectedSingleObj.type === 'image_overlay' && (
            <button
              onClick={() => updateObject(selectedSingleObj.id, { locked: !selectedSingleObj.locked })}
              className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-amber-300 font-semibold flex items-center gap-1"
            >
              {selectedSingleObj.locked ? <Unlock className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
              <span>{selectedSingleObj.locked ? 'Mở khóa kéo' : 'Khóa làm nền'}</span>
            </button>
          )}
          <button
            onClick={() => {
              commitHistory();
              document.selectedIds.forEach((sid) => {
                const orig = document.objects[sid];
                if (!orig || orig.locked) return;
                const copyId = `dup_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
                addObject({
                  ...orig,
                  id: copyId,
                  name: `${orig.name} (sao)`,
                  transform: { ...orig.transform, x: orig.transform.x + 24, y: orig.transform.y + 24 },
                });
              });
            }}
            className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 font-semibold flex items-center gap-1"
          >
            <Copy className="w-3 h-3" />
            <span>Nhân bản</span>
          </button>
          <button
            onClick={() => {
              document.selectedIds.forEach((sid) => removeObject(sid));
              clearSelection();
            }}
            className="px-2 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-semibold"
          >
            Xóa
          </button>
        </div>
      )}

      {/* Inline Click-to-Type Text Input */}
      {textDraft && (
        <textarea
          autoFocus
          rows={2}
          value={textDraft.value}
          onChange={(e) => setTextDraft({ ...textDraft, value: e.target.value })}
          onBlur={(e) => {
            if (Date.now() - textOpenedAtRef.current < 180) {
              e.currentTarget.focus();
              return;
            }
            commitVectorTextDraft();
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
              e.preventDefault();
              commitVectorTextDraft();
            } else if (e.key === 'Escape') {
              setTextDraft(null);
            }
          }}
          placeholder="Nhập chữ / công thức (Enter xong)..."
          style={{
            left: Math.max(12, textDraft.x * zoom + pan.x),
            top: Math.max(16, textDraft.y * zoom + pan.y),
            color: isDarkHexColor(document.boardColor || (canvasBackground === 'dark' ? '#020617' : '#ffffff'))
              ? '#ffffff'
              : '#0f172a',
          }}
          className="absolute z-30 min-w-[210px] max-w-sm px-2.5 py-1.5 rounded-lg border-2 border-sky-500 bg-slate-900/90 text-sm font-medium shadow-xl focus:outline-none backdrop-blur-xs"
        />
      )}

      {/* Smart 3D Reconstruction Modal */}
      <Smart3DReconstructionModal
        isOpen={isSmart3DModalOpen}
        onClose={() => setIsSmart3DModalOpen(false)}
        onConfirm={() => {
          if (onOpen3D) onOpen3D();
        }}
      />
    </div>
  );
};
