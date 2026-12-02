// ==============================================================================
// CH EdTech — Sketch-to-3D Solid Modeling Engine
// ==============================================================================

import { Polyhedron } from '@ch-edtech/geometry-core';
import { Vector2D } from '../drawing/types';

export interface ExtrudeOptions {
  height: number;
  workplane?: 'XY' | 'XZ' | 'YZ';
  label?: string;
  color?: string;
  scale?: number; // Pixel to math unit divisor (e.g. 50px = 1 unit)
}

/**
 * Extrudes a 2D closed polygon profile into a 3D Polyhedron
 */
export function extrudeProfile(
  profile: Vector2D[],
  options: ExtrudeOptions
): Polyhedron {
  const {
    height = 3.0,
    workplane = 'XY',
    label = 'Khối Extrude từ Sketch',
    color = '#38bdf8',
    scale = 50,
  } = options;

  if (profile.length < 3) {
    throw new Error('Profile phải có ít nhất 3 điểm khép kín để extrude.');
  }

  // Remove duplicate closing point if present
  let pts = [...profile];
  const first = pts[0];
  const last = pts[pts.length - 1];
  if (Math.hypot(first.x - last.x, first.y - last.y) < 1) {
    pts = pts.slice(0, -1);
  }

  // Center profile at origin
  let cx = 0;
  let cy = 0;
  pts.forEach((p) => {
    cx += p.x;
    cy += p.y;
  });
  cx /= pts.length;
  cy /= pts.length;

  const poly = new Polyhedron(`extrude_${Date.now()}`, label);
  const n = pts.length;

  // Ensure counter-clockwise orientation in 2D
  let signedArea = 0;
  for (let i = 0; i < n; i++) {
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    signedArea += (p2.x - p1.x) * (p2.y + p1.y);
  }
  if (signedArea > 0) {
    pts.reverse(); // Standardize to CCW
  }

  const mapTo3D = (u: number, v: number, h: number): [number, number, number] => {
    // Convert canvas coordinates to 3D world coordinates
    const su = (u - cx) / scale;
    const sv = -(v - cy) / scale; // Invert canvas Y for math Y-up
    if (workplane === 'XY') {
      return [su, sv, h];
    } else if (workplane === 'XZ') {
      return [su, h, sv];
    } else {
      return [h, su, sv];
    }
  };

  const bottomVertexIds: string[] = [];
  const topVertexIds: string[] = [];

  // Add Bottom Vertices (height = 0)
  for (let i = 0; i < n; i++) {
    const id = `b_${i}`;
    const [x, y, z] = mapTo3D(pts[i].x, pts[i].y, 0);
    const charLabel = String.fromCharCode(65 + (i % 26)) + (i >= 26 ? Math.floor(i / 26) : '');
    poly.addVertex(id, charLabel, x, y, z);
    bottomVertexIds.push(id);
  }

  // Add Top Vertices (height = H)
  for (let i = 0; i < n; i++) {
    const id = `t_${i}`;
    const [x, y, z] = mapTo3D(pts[i].x, pts[i].y, height);
    const charLabel = String.fromCharCode(65 + (i % 26)) + "'" + (i >= 26 ? Math.floor(i / 26) : '');
    poly.addVertex(id, charLabel, x, y, z);
    topVertexIds.push(id);
  }

  // 1. Bottom Face (clockwise for outward normal downwards)
  poly.addFace('face_bottom', 'Mặt Đáy', [...bottomVertexIds].reverse(), '#0284c7');

  // 2. Top Face (counter-clockwise for outward normal upwards)
  poly.addFace('face_top', 'Mặt Đỉnh', [...topVertexIds], '#38bdf8');

  // 3. Side Quad Faces (CCW from outside)
  for (let i = 0; i < n; i++) {
    const next = (i + 1) % n;
    const vBottomCurr = bottomVertexIds[i];
    const vBottomNext = bottomVertexIds[next];
    const vTopNext = topVertexIds[next];
    const vTopCurr = topVertexIds[i];

    poly.addFace(
      `face_side_${i}`,
      `Mặt Bên ${i + 1}`,
      [vBottomCurr, vBottomNext, vTopNext, vTopCurr],
      color
    );
  }

  return poly;
}

