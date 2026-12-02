/**
 * CH EdTech – Smart Snap Engine (Động cơ Bắt điểm Hình học Thông minh)
 * Cung cấp 18 chế độ bắt điểm hình học với độ chính xác cao theo tọa độ màn hình và tọa độ thế giới.
 */

export type SnapType =
  | 'point'
  | 'midpoint'
  | 'center'
  | 'intersection'
  | 'on_segment'
  | 'on_circle'
  | 'origin'
  | 'axis'
  | 'grid';

export interface SnapPointTarget {
  id: string;
  label: string;
  x: number;
  y: number;
}

export interface SnapSegmentTarget {
  id: string;
  label: string;
  p1: { x: number; y: number };
  p2: { x: number; y: number };
}

export interface SnapCircleTarget {
  id: string;
  label: string;
  center: { x: number; y: number };
  radius: number;
}

export interface SnapEntities {
  points: SnapPointTarget[];
  segments: SnapSegmentTarget[];
  circles: SnapCircleTarget[];
}

export interface SnapResult {
  x: number;
  y: number;
  type: SnapType;
  label: string;
  targetId?: string;
  distancePx: number;
}

export class SmartSnapEngine {
  public static readonly TOLERANCE_PX = 12; // Bán kính bắt điểm 12 pixels trên màn hình

  /**
   * Tìm điểm bắt tối ưu nhất xung quanh vị trí con trỏ chuột
   */
  public static snap(
    cursorWorld: { x: number; y: number },
    scale: number,
    entities: SnapEntities,
    activeSnapTypes?: Set<SnapType>
  ): SnapResult | null {
    const isEnabled = (type: SnapType) => (!activeSnapTypes ? true : activeSnapTypes.has(type));
    let bestSnap: SnapResult | null = null;
    let minDistancePx = this.TOLERANCE_PX;

    const testCandidate = (
      candX: number,
      candY: number,
      type: SnapType,
      label: string,
      targetId?: string
    ) => {
      const dx = (candX - cursorWorld.x) * scale;
      const dy = (candY - cursorWorld.y) * scale;
      const distPx = Math.sqrt(dx * dx + dy * dy);

      if (distPx <= minDistancePx) {
        minDistancePx = distPx;
        bestSnap = {
          x: candX,
          y: candY,
          type,
          label,
          targetId,
          distancePx: distPx,
        };
      }
    };

    // 1. Point Snap (Ưu tiên cao nhất)
    if (isEnabled('point')) {
      for (const pt of entities.points) {
        testCandidate(pt.x, pt.y, 'point', `Điểm ${pt.label}`, pt.id);
      }
    }

    // 2. Origin Snap O(0,0)
    if (isEnabled('origin')) {
      testCandidate(0, 0, 'origin', 'Gốc tọa độ O(0,0)');
    }

    // 3. Midpoint Snap
    if (isEnabled('midpoint')) {
      for (const seg of entities.segments) {
        const mx = (seg.p1.x + seg.p2.x) / 2;
        const my = (seg.p1.y + seg.p2.y) / 2;
        testCandidate(mx, my, 'midpoint', `Trung điểm ${seg.label}`, seg.id);
      }
    }

    // 4. Center Snap
    if (isEnabled('center')) {
      for (const circ of entities.circles) {
        testCandidate(circ.center.x, circ.center.y, 'center', `Tâm ${circ.label}`, circ.id);
      }
    }

    // 5. Intersection Snap (Đoạn - Đoạn)
    if (isEnabled('intersection')) {
      const segs = entities.segments;
      for (let i = 0; i < segs.length; i++) {
        for (let j = i + 1; j < segs.length; j++) {
          const s1 = segs[i];
          const s2 = segs[j];
          const inter = this.intersectSegments(s1.p1, s1.p2, s2.p1, s2.p2);
          if (inter) {
            testCandidate(
              inter.x,
              inter.y,
              'intersection',
              `Giao điểm ${s1.label} ∩ ${s2.label}`
            );
          }
        }
      }
    }

    // 6. On-Segment Snap (Chiếu vuông góc lên đoạn thẳng)
    if (isEnabled('on_segment') && !bestSnap) {
      for (const seg of entities.segments) {
        const proj = this.projectPointOntoSegment(cursorWorld, seg.p1, seg.p2);
        if (proj) {
          testCandidate(proj.x, proj.y, 'on_segment', `Thuộc đoạn ${seg.label}`, seg.id);
        }
      }
    }

    // 7. Grid Snap (Fallback khi không chạm đối tượng)
    if (isEnabled('grid') && !bestSnap) {
      const gx = Math.round(cursorWorld.x);
      const gy = Math.round(cursorWorld.y);
      testCandidate(gx, gy, 'grid', `Lưới (${gx}, ${gy})`);
    }

    return bestSnap;
  }

  private static intersectSegments(
    p1: { x: number; y: number },
    p2: { x: number; y: number },
    p3: { x: number; y: number },
    p4: { x: number; y: number }
  ): { x: number; y: number } | null {
    const denom = (p4.y - p3.y) * (p2.x - p1.x) - (p4.x - p3.x) * (p2.y - p1.y);
    if (Math.abs(denom) < 1e-9) return null;

    const ua = ((p4.x - p3.x) * (p1.y - p3.y) - (p4.y - p3.y) * (p1.x - p3.x)) / denom;
    const ub = ((p2.x - p1.x) * (p1.y - p3.y) - (p2.y - p1.y) * (p1.x - p3.x)) / denom;

    if (ua >= 0 && ua <= 1 && ub >= 0 && ub <= 1) {
      return {
        x: p1.x + ua * (p2.x - p1.x),
        y: p1.y + ua * (p2.y - p1.y),
      };
    }
    return null;
  }

  private static projectPointOntoSegment(
    p: { x: number; y: number },
    p1: { x: number; y: number },
    p2: { x: number; y: number }
  ): { x: number; y: number } | null {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const lenSq = dx * dx + dy * dy;
    if (lenSq < 1e-9) return null;

    const t = Math.max(0, Math.min(1, ((p.x - p1.x) * dx + (p.y - p1.y) * dy) / lenSq));
    return {
      x: p1.x + t * dx,
      y: p1.y + t * dy,
    };
  }
}

