// ==============================================================================
// CH EdTech — Client-Side Raster Image to 2D Vector Segments & 3D Extractor
// Converts uploaded/pasted geometry images (dark-on-white or light-on-dark)
// into editable solid/dashed ShapeObject lines for instant 3D reconstruction.
// ==============================================================================

import { ShapeObject, Vector2D } from '../drawing/types';

export interface ExtractedImageSegment {
  p1: Vector2D;
  p2: Vector2D;
  dashed: boolean;
  score: number;
}

/**
 * Compute foreground binary stroke mask from ImageData with automatic polarity detection
 * (supports both black ink on white paper and bright chalk/SVG lines on dark canvas).
 */
function buildForegroundMask(data: Uint8ClampedArray, w: number, h: number): Uint8Array {
  let bgR = 0, bgG = 0, bgB = 0, borderCount = 0;
  const sampleBorder = (x: number, y: number) => {
    const idx = (y * w + x) * 4;
    if (data[idx + 3] < 20) return;
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
    borderCount++;
  };

  for (let x = 0; x < w; x += 2) {
    sampleBorder(x, 0);
    sampleBorder(x, h - 1);
  }
  for (let y = 0; y < h; y += 2) {
    sampleBorder(0, y);
    sampleBorder(w - 1, y);
  }

  if (borderCount > 0) {
    bgR /= borderCount;
    bgG /= borderCount;
    bgB /= borderCount;
  }
  const bgLum = 0.299 * bgR + 0.587 * bgG + 0.114 * bgB;

  const mask = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const p = i * 4;
    const alpha = data[p + 3];
    if (alpha < 40) continue;
    const r = data[p], g = data[p + 1], b = data[p + 2];
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const colorDiff = Math.abs(r - bgR) + Math.abs(g - bgG) + Math.abs(b - bgB);
    if (Math.abs(lum - bgLum) > 36 || colorDiff > 82) {
      mask[i] = 1;
    }
  }

  // Prune isolated single-pixel noise speckles
  const cleaned = new Uint8Array(w * h);
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (!mask[idx]) continue;
      let nb = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (mask[(y + dy) * w + (x + dx)]) nb++;
        }
      }
      if (nb >= 1) cleaned[idx] = 1;
    }
  }
  return cleaned;
}

/**
 * Trace solid and dashed straight segments along a candidate Hough line (theta, rho).
 */
function traceSegmentsAlongLine(
  mask: Uint8Array,
  w: number,
  h: number,
  cosT: number,
  sinT: number,
  rho: number
): ExtractedImageSegment[] {
  // Parametric line: x*cosT + y*sinT = rho; unit tangent = (-sinT, cosT)
  const tx = -sinT;
  const ty = cosT;
  const x0 = rho * cosT;
  const y0 = rho * sinT;
  const maxExt = Math.hypot(w, h);

  const hits: number[] = [];
  const sMin = Math.floor(-maxExt);
  const sMax = Math.ceil(maxExt);

  for (let s = sMin; s <= sMax; s++) {
    const cx = x0 + tx * s;
    const cy = y0 + ty * s;
    if (cx < 0 || cx >= w || cy < 0 || cy >= h) continue;

    // Sample perpendicular strip [-2..+2] to handle antialiased / thick strokes
    let hit = 0;
    for (let perp = -2; perp <= 2; perp++) {
      const sx = Math.round(cx + cosT * perp);
      const sy = Math.round(cy + sinT * perp);
      if (sx >= 0 && sx < w && sy >= 0 && sy < h && mask[sy * w + sx]) {
        hit = 1;
        break;
      }
    }
    if (hit) hits.push(s);
  }

  if (hits.length < 16) return [];

  // Group into continuous runs bridging small gaps <= 7px
  interface Run {
    start: number;
    end: number;
    count: number;
  }
  const runs: Run[] = [];
  let curStart = hits[0];
  let curEnd = hits[0];
  let curCount = 1;

  for (let i = 1; i < hits.length; i++) {
    if (hits[i] - curEnd <= 7) {
      curEnd = hits[i];
      curCount++;
    } else {
      runs.push({ start: curStart, end: curEnd, count: curCount });
      curStart = hits[i];
      curEnd = hits[i];
      curCount = 1;
    }
  }
  runs.push({ start: curStart, end: curEnd, count: curCount });

  // Merge regular periodic dashes (short segments separated by 8..24px gaps)
  const segments: ExtractedImageSegment[] = [];
  let i = 0;
  while (i < runs.length) {
    const r = runs[i];
    const len = r.end - r.start;

    if (len >= 5 && len <= 28 && i + 2 < runs.length) {
      let j = i;
      let totalHits = r.count;
      while (j + 1 < runs.length) {
        const gap = runs[j + 1].start - runs[j].end;
        const nextLen = runs[j + 1].end - runs[j + 1].start;
        if (gap >= 6 && gap <= 26 && nextLen <= 30) {
          j++;
          totalHits += runs[j].count;
        } else {
          break;
        }
      }
      const dashCount = j - i + 1;
      const totalSpan = runs[j].end - runs[i].start;
      if (dashCount >= 3 && totalSpan >= 34) {
        segments.push({
          p1: { x: x0 + tx * runs[i].start, y: y0 + ty * runs[i].start },
          p2: { x: x0 + tx * runs[j].end, y: y0 + ty * runs[j].end },
          dashed: true,
          score: totalHits,
        });
        i = j + 1;
        continue;
      }
    }

    if (len >= 24 && r.count >= 16) {
      segments.push({
        p1: { x: x0 + tx * r.start, y: y0 + ty * r.start },
        p2: { x: x0 + tx * r.end, y: y0 + ty * r.end },
        dashed: false,
        score: r.count,
      });
    }
    i++;
  }

  return segments;
}

/**
 * Pure TypeScript ImageData -> Straight & Dashed Line Extractor (Hough Peak + Segment Tracing).
 */
export function extractGeometryLinesFromImageData(
  imageData: ImageData
): ExtractedImageSegment[] {
  const { width: w, height: h, data } = imageData;
  const mask = buildForegroundMask(data, w, h);

  const thetaCount = 180;
  const maxRho = Math.ceil(Math.hypot(w, h));
  const rhoOffset = maxRho;
  const rhoBins = maxRho * 2 + 1;
  const accum = new Uint32Array(thetaCount * rhoBins);

  const cosTable = new Float32Array(thetaCount);
  const sinTable = new Float32Array(thetaCount);
  for (let t = 0; t < thetaCount; t++) {
    const rad = (t * Math.PI) / 180;
    cosTable[t] = Math.cos(rad);
    sinTable[t] = Math.sin(rad);
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (!mask[y * w + x]) continue;
      for (let t = 0; t < thetaCount; t++) {
        const rho = Math.round(x * cosTable[t] + y * sinTable[t]) + rhoOffset;
        if (rho >= 0 && rho < rhoBins) {
          accum[t * rhoBins + rho]++;
        }
      }
    }
  }

  // Non-Maximum Suppression across Hough Space
  const minVotes = Math.max(16, Math.round(Math.min(w, h) * 0.08));
  const peaks: { t: number; r: number; votes: number }[] = [];

  for (let t = 0; t < thetaCount; t++) {
    for (let r = 0; r < rhoBins; r++) {
      const votes = accum[t * rhoBins + r];
      if (votes < minVotes) continue;
      let isPeak = true;
      for (let dt = -6; dt <= 6 && isPeak; dt++) {
        const tt = (t + dt + thetaCount) % thetaCount;
        const flipRho = t + dt < 0 || t + dt >= thetaCount;
        const centerR = flipRho ? rhoBins - 1 - r : r;
        for (let dr = -8; dr <= 8; dr++) {
          if (dt === 0 && dr === 0) continue;
          const rr = centerR + dr;
          if (rr >= 0 && rr < rhoBins && accum[tt * rhoBins + rr] > votes) {
            isPeak = false;
            break;
          }
        }
      }
      if (isPeak) peaks.push({ t, r: r - rhoOffset, votes });
    }
  }

  peaks.sort((a, b) => b.votes - a.votes);

  // Iteratively trace highest-vote lines and consume supporting mask pixels to eliminate ghost duplicates
  const workingMask = new Uint8Array(mask);
  const consumeSegmentFromMask = (seg: ExtractedImageSegment) => {
    const dx = seg.p2.x - seg.p1.x;
    const dy = seg.p2.y - seg.p1.y;
    const len = Math.hypot(dx, dy);
    if (len < 1) return;
    const ux = dx / len;
    const uy = dy / len;
    const nx = -uy;
    const ny = ux;
    const steps = Math.ceil(len);
    for (let s = -2; s <= steps + 2; s++) {
      const cx = seg.p1.x + ux * s;
      const cy = seg.p1.y + uy * s;
      for (let perp = -4; perp <= 4; perp++) {
        const px = Math.round(cx + nx * perp);
        const py = Math.round(cy + ny * perp);
        if (px >= 0 && px < w && py >= 0 && py < h) {
          workingMask[py * w + px] = 0;
        }
      }
    }
  };

  const finalSegments: ExtractedImageSegment[] = [];
  for (const pk of peaks.slice(0, 32)) {
    const segs = traceSegmentsAlongLine(
      workingMask,
      w,
      h,
      cosTable[pk.t],
      sinTable[pk.t],
      pk.r
    );
    for (const seg of segs) {
      const mx = (seg.p1.x + seg.p2.x) / 2;
      const my = (seg.p1.y + seg.p2.y) / 2;
      const len = Math.hypot(seg.p2.x - seg.p1.x, seg.p2.y - seg.p1.y);
      const ang = Math.atan2(seg.p2.y - seg.p1.y, seg.p2.x - seg.p1.x);

      const dup = finalSegments.some((existing) => {
        const eLen = Math.hypot(existing.p2.x - existing.p1.x, existing.p2.y - existing.p1.y);
        const eAng = Math.atan2(existing.p2.y - existing.p1.y, existing.p2.x - existing.p1.x);
        const dAng = Math.abs(Math.sin(ang - eAng));
        const emx = (existing.p1.x + existing.p2.x) / 2;
        const emy = (existing.p1.y + existing.p2.y) / 2;
        return dAng < 0.18 && Math.hypot(mx - emx, my - emy) < 18 && Math.abs(len - eLen) < Math.max(len, eLen) * 0.45;
      });

      if (!dup) {
        finalSegments.push(seg);
        consumeSegmentFromMask(seg);
      }
    }
  }

  return finalSegments;
}

/**
 * Convert extracted image segments into CH EdTech ShapeObjects scaled to canvas workspace.
 */
export function convertExtractedSegmentsToShapes(
  segments: ExtractedImageSegment[],
  srcWidth: number,
  srcHeight: number,
  layerId = 'layer_1'
): ShapeObject[] {
  if (segments.length === 0) return [];

  const targetW = 440;
  const targetH = 340;
  const scale = Math.min(targetW / Math.max(srcWidth, 1), targetH / Math.max(srcHeight, 1));
  const offsetX = 160;
  const offsetY = 90;

  return segments.map((seg, idx) => {
    const x1 = Math.round(seg.p1.x * scale + offsetX);
    const y1 = Math.round(seg.p1.y * scale + offsetY);
    const x2 = Math.round(seg.p2.x * scale + offsetX);
    const y2 = Math.round(seg.p2.y * scale + offsetY);

    return {
      id: `img_line_${Date.now()}_${idx}`,
      name: seg.dashed ? `Nét khuất từ ảnh ${idx + 1}` : `Cạnh từ ảnh ${idx + 1}`,
      layerId,
      visible: true,
      locked: false,
      zIndex: idx + 1,
      type: 'shape',
      shapeType: 'line',
      strokePattern: seg.dashed ? 'dashed' : 'solid',
      stroke: {
        color: seg.dashed ? '#94a3b8' : '#38bdf8',
        width: 2.5,
        opacity: 1,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: seg.dashed ? [8, 6] : undefined,
      },
      transform: { x: x1, y: y1, scaleX: 1, scaleY: 1, rotation: 0 },
      params: { x2, y2, dashed: seg.dashed },
    };
  });
}

/**
 * Load a File / Blob image on an offscreen canvas, extract line segments, and return ShapeObjects.
 */
export async function extractShapesFromImageFile(
  file: Blob,
  layerId = 'layer_1'
): Promise<ShapeObject[]> {
  const bitmap = await createImageBitmap(file);
  const maxDim = 420;
  const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(32, Math.round(bitmap.width * scale));
  const h = Math.max(32, Math.round(bitmap.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return [];

  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close?.();

  const imgData = ctx.getImageData(0, 0, w, h);
  const segs = extractGeometryLinesFromImageData(imgData);
  return convertExtractedSegmentsToShapes(segs, w, h, layerId);
}
