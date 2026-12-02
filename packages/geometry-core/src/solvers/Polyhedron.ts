import { Point3D } from "../primitives/Point3D.js";
import { Vector3, EPSILON } from "../primitives/Vector3.js";
import { Plane3D } from "../primitives/Plane3D.js";

export interface PolyhedronVertex {
  id: string;
  label: string;
  point: Point3D;
}

export interface PolyhedronEdge {
  id: string;
  v1Id: string;
  v2Id: string;
  faceIds: string[]; // Faces sharing this edge (usually 2 for manifold)
}

export interface PolyhedronFace {
  id: string;
  label: string;
  vertexIds: string[]; // Ordered counter-clockwise when viewed from outside
  color?: string;
  normal: Vector3; // Outward unit normal
  centroid: Point3D;
  area: number;
}

export interface ExplodedFaceState {
  faceId: string;
  offsetVector: Vector3; // Scaled by explode factor
  transformedVertices: Point3D[];
}

export interface UnfoldedFaceState {
  faceId: string;
  label: string;
  color?: string;
  vertices: Point3D[];
}

export interface UnfoldNode {
  faceId: string;
  parentFaceId: string | null;
  hingeEdge: PolyhedronEdge | null;
  children: UnfoldNode[];
  // Transformed 3D position of vertices when unfolded at percentage t [0, 1]
  // At t=0: original 3D position
  // At t=1: completely flattened on the base face plane
  unfoldAngle: number; // In radians: dihedral angle between this face and its parent
}

/**
 * Mathematically rigorous Polyhedron class with complete topological structure:
 * Vertices, Edges, Faces, and Face-Adjacency Graph.
 * Supports:
 * - Direct queries (face to edges, edge to faces, vertex to incident edges)
 * - Exploded view calculation (displaces faces along outward normal)
 * - Spanning-tree unfolding / net calculation (true hinge rotations)
 */
export class Polyhedron {
  public readonly id: string;
  public readonly label: string;
  public readonly vertices: Map<string, PolyhedronVertex> = new Map();
  public readonly edges: Map<string, PolyhedronEdge> = new Map();
  public readonly faces: Map<string, PolyhedronFace> = new Map();

  constructor(id: string, label: string) {
    this.id = id;
    this.label = label;
  }

  public addVertex(id: string, label: string, x: number, y: number, z: number): PolyhedronVertex {
    const v: PolyhedronVertex = {
      id,
      label,
      point: new Point3D(id, label, x, y, z)
    };
    this.vertices.set(id, v);
    return v;
  }

  public addFace(id: string, label: string, vertexIds: string[], color?: string): PolyhedronFace {
    if (vertexIds.length < 3) {
      throw new Error(`Face ${id} must have at least 3 vertices`);
    }

    // Verify all vertices exist
    const pts = vertexIds.map(vid => {
      const v = this.vertices.get(vid);
      if (!v) throw new Error(`Vertex ${vid} not found in polyhedron`);
      return v.point;
    });

    // Compute outward normal using cross product of first two edges
    const v0 = pts[0].position;
    const v1 = pts[1].position;
    const v2 = pts[2].position;
    const edge1 = v1.subtract(v0);
    const edge2 = v2.subtract(v0);
    const normal = edge1.cross(edge2).normalize();

    // Compute Centroid
    let cx = 0, cy = 0, cz = 0;
    pts.forEach(p => {
      cx += p.x;
      cy += p.y;
      cz += p.z;
    });
    const centroid = new Point3D(`c_${id}`, `C_${label}`, cx / pts.length, cy / pts.length, cz / pts.length);

    // Compute Area using triangle fan from vertex 0
    let area = 0;
    for (let i = 1; i < pts.length - 1; i++) {
      const eA = pts[i].position.subtract(v0);
      const eB = pts[i + 1].position.subtract(v0);
      area += 0.5 * eA.cross(eB).magnitude();
    }

    const face: PolyhedronFace = {
      id,
      label,
      vertexIds: [...vertexIds],
      color,
      normal,
      centroid,
      area
    };
    this.faces.set(id, face);

    // Register / update edges
    for (let i = 0; i < vertexIds.length; i++) {
      const vA = vertexIds[i];
      const vB = vertexIds[(i + 1) % vertexIds.length];
      const edgeKey = vA < vB ? `${vA}_${vB}` : `${vB}_${vA}`;

      let edge = this.edges.get(edgeKey);
      if (!edge) {
        edge = {
          id: edgeKey,
          v1Id: vA < vB ? vA : vB,
          v2Id: vA < vB ? vB : vA,
          faceIds: [id]
        };
        this.edges.set(edgeKey, edge);
      } else {
        if (!edge.faceIds.includes(id)) {
          edge.faceIds.push(id);
        }
      }
    }

    return face;
  }

  public setFaceColor(faceId: string, color: string): void {
    const face = this.faces.get(faceId);
    if (face) {
      face.color = color;
    }
  }

  /**
   * Returns adjacent faces sharing an edge with the given face
   */
  public getAdjacentFaces(faceId: string): { face: PolyhedronFace; sharedEdge: PolyhedronEdge }[] {
    const face = this.faces.get(faceId);
    if (!face) return [];

    const result: { face: PolyhedronFace; sharedEdge: PolyhedronEdge }[] = [];
    for (let i = 0; i < face.vertexIds.length; i++) {
      const vA = face.vertexIds[i];
      const vB = face.vertexIds[(i + 1) % face.vertexIds.length];
      const edgeKey = vA < vB ? `${vA}_${vB}` : `${vB}_${vA}`;
      const edge = this.edges.get(edgeKey);

      if (edge) {
        for (const fId of edge.faceIds) {
          if (fId !== faceId) {
            const adjFace = this.faces.get(fId);
            if (adjFace) {
              result.push({ face: adjFace, sharedEdge: edge });
            }
          }
        }
      }
    }
    return result;
  }

  /**
   * Exploded View calculation:
   * Displaces each face along its outward normal vector by (distance * factor)
   */
  public computeExplodedView(factor: number, baseDistance = 1.5): ExplodedFaceState[] {
    const states: ExplodedFaceState[] = [];

    for (const [, face] of this.faces) {
      const offsetVector = face.normal.multiply(factor * baseDistance);
      const transformedVertices = face.vertexIds.map(vid => {
        const v = this.vertices.get(vid)!;
        const newPos = v.point.position.add(offsetVector);
        return new Point3D(`exp_${v.id}`, v.label, newPos.x, newPos.y, newPos.z);
      });

      states.push({
        faceId: face.id,
        offsetVector,
        transformedVertices
      });
    }

    return states;
  }

  /**
   * Resolves a valid root face ID, gracefully handling built-in presets and user-drawn custom polyhedra.
   */
  public resolveRootFaceId(preferredId?: string): string {
    if (preferredId && this.faces.has(preferredId)) return preferredId;
    const candidates = ['face_base', 'face_bottom', 'f_base', 'f_bot', 'f_plane', 'f_poly', 'f_cycle_0'];
    for (const c of candidates) {
      if (this.faces.has(c)) return c;
    }
    let lowestId: string | null = null;
    let lowestY = Infinity;
    for (const [id, face] of this.faces) {
      if (face.centroid.y < lowestY) {
        lowestY = face.centroid.y;
        lowestId = id;
      }
    }
    if (!lowestId) throw new Error('Polyhedron has no faces to unfold');
    return lowestId;
  }

  /**
   * Builds an Unfolding Spanning Tree rooted at rootFaceId (typically the base).
   * Uses BFS to traverse adjacent faces and assign hinge edges.
   */
  public buildUnfoldTree(rootFaceId: string): UnfoldNode {
    const resolvedRootId = this.resolveRootFaceId(rootFaceId);
    const rootFace = this.faces.get(resolvedRootId);
    if (!rootFace) throw new Error(`Root face ${rootFaceId} not found`);

    const visited = new Set<string>();
    visited.add(resolvedRootId);

    const rootNode: UnfoldNode = {
      faceId: resolvedRootId,
      parentFaceId: null,
      hingeEdge: null,
      children: [],
      unfoldAngle: 0
    };

    const queue: { node: UnfoldNode; faceId: string }[] = [{ node: rootNode, faceId: resolvedRootId }];

    while (queue.length > 0) {
      const { node, faceId } = queue.shift()!;
      const parentFace = this.faces.get(faceId)!;
      const adj = this.getAdjacentFaces(faceId);

      for (const { face: childFace, sharedEdge } of adj) {
        if (!visited.has(childFace.id)) {
          visited.add(childFace.id);

          const cosTheta = Math.max(-1, Math.min(1, parentFace.normal.dot(childFace.normal)));
          const dihedralAngle = Math.PI - Math.acos(cosTheta);

          const childNode: UnfoldNode = {
            faceId: childFace.id,
            parentFaceId: faceId,
            hingeEdge: sharedEdge,
            children: [],
            unfoldAngle: dihedralAngle
          };

          node.children.push(childNode);
          queue.push({ node: childNode, faceId: childFace.id });
        }
      }
    }

    return rootNode;
  }

  /**
   * Computes exact 3D coordinates of all faces during unfolding progress t in [0, 1].
   * Uses hierarchical transform composition so multi-hop faces (e.g., cube/prism top) stay
   * strictly connected to their parent face hinges and unfold cleanly outward onto a flat net.
   */
  public computeUnfoldedFaces(rootFaceId: string, unfoldProgress: number): UnfoldedFaceState[] {
    if (this.faces.size === 0) return [];
    const tree = this.buildUnfoldTree(rootFaceId);
    const result: UnfoldedFaceState[] = [];
    const clampedT = Math.max(0, Math.min(1, unfoldProgress));

    let gcx = 0, gcy = 0, gcz = 0;
    for (const [, v] of this.vertices) {
      gcx += v.point.x;
      gcy += v.point.y;
      gcz += v.point.z;
    }
    const solidCenter = new Vector3(
      gcx / Math.max(1, this.vertices.size),
      gcy / Math.max(1, this.vertices.size),
      gcz / Math.max(1, this.vertices.size)
    );

    const rootFace = this.faces.get(tree.faceId)!;
    result.push({
      faceId: rootFace.id,
      label: rootFace.label,
      color: rootFace.color,
      vertices: rootFace.vertexIds.map(vid => this.vertices.get(vid)!.point)
    });

    const getCentroid = (pts: Vector3[]): Vector3 => {
      let sx = 0, sy = 0, sz = 0;
      for (const p of pts) { sx += p.x; sy += p.y; sz += p.z; }
      const n = Math.max(1, pts.length);
      return new Vector3(sx / n, sy / n, sz / n);
    };

    const getOutwardPlaneNormal = (pts: Vector3[], outwardRefCenter?: Vector3): Vector3 => {
      if (pts.length < 3) return new Vector3(0, 1, 0);
      const raw = pts[1].subtract(pts[0]).cross(pts[2].subtract(pts[0]));
      const mag = raw.magnitude();
      if (mag < 1e-9) return new Vector3(0, 1, 0);
      const unit = raw.multiply(1 / mag);
      if (outwardRefCenter) {
        const c = getCentroid(pts);
        if (c.subtract(outwardRefCenter).dot(unit) < 0) return unit.multiply(-1);
      }
      return unit;
    };

    // Determine consistent outward normal direction for root face
    const rootPts = rootFace.vertexIds.map(vid => this.vertices.get(vid)!.point.position);
    const rootOutwardNorm = getOutwardPlaneNormal(rootPts, solidCenter);

    const processChildren = (
      node: UnfoldNode,
      parentTf: (p: Vector3) => Vector3,
      parentPlanePoint: Vector3,
      parentPlaneNorm: Vector3,
      parentCentroidVec: Vector3
    ) => {
      for (const childNode of node.children) {
        const childFace = this.faces.get(childNode.faceId)!;
        const hinge = childNode.hingeEdge!;
        const hv1 = parentTf(this.vertices.get(hinge.v1Id)!.point.position);
        const hv2 = parentTf(this.vertices.get(hinge.v2Id)!.point.position);
        const hingeVec = hv2.subtract(hv1);
        const hingeLen = hingeVec.magnitude();

        if (hingeLen < 1e-7) continue;
        const hAxis = hingeVec.multiply(1 / hingeLen);
        const hingeMid = hv1.add(hv2).multiply(0.5);

        // Parent's inward direction perpendicular to hinge inside parent plane
        const toParent = parentCentroidVec.subtract(hingeMid);
        const toParentPerp = toParent.subtract(hAxis.multiply(toParent.dot(hAxis)));

        const childBasePts = childFace.vertexIds.map(vid => parentTf(this.vertices.get(vid)!.point.position));
        const childBaseCentroid = getCentroid(childBasePts);
        const childRawNorm = getOutwardPlaneNormal(childBasePts);

        const dotN = Math.max(-1, Math.min(1, parentPlaneNorm.dot(childRawNorm)));
        const angleA = Math.acos(dotN);
        const candidates = [angleA, -angleA, Math.PI - angleA, -(Math.PI - angleA)];

        // Select the candidate rotation that brings child coplanar with parent AND unfolds OUTWARD (opposite parent interior)
        let chosenFullAngle = 0;
        let bestScore = -Infinity;

        for (const cand of candidates) {
          const rotCentroid = hv1.add(childBaseCentroid.subtract(hv1).rotateAroundAxis(hAxis, cand));
          const planeDist = Math.abs(rotCentroid.subtract(parentPlanePoint).dot(parentPlaneNorm));
          const outVec = rotCentroid.subtract(hingeMid);
          const outPerp = outVec.subtract(hAxis.multiply(outVec.dot(hAxis)));
          const awayFromParent = -outPerp.dot(toParentPerp);

          const score =
            (awayFromParent > 0 ? 1000 : -1000) -
            planeDist * 200 +
            awayFromParent * 10 -
            Math.abs(cand);
          if (score > bestScore) {
            bestScore = score;
            chosenFullAngle = cand;
          }
        }

        const stepAngle = chosenFullAngle * clampedT;
        const childTf = (origP: Vector3): Vector3 => {
          const pInParent = parentTf(origP);
          return hv1.add(pInParent.subtract(hv1).rotateAroundAxis(hAxis, stepAngle));
        };

        const transformedVertices = childFace.vertexIds.map(vid => {
          const pt = this.vertices.get(vid)!.point;
          const pos = childTf(pt.position);
          return new Point3D(`unfold_${pt.id}`, pt.label, pos.x, pos.y, pos.z);
        });

        const transformedPtsVec = transformedVertices.map(v => v.position);
        const childTransformedCentroid = getCentroid(transformedPtsVec);
        const childTransformedNorm = childRawNorm.rotateAroundAxis(hAxis, stepAngle).normalize();

        result.push({
          faceId: childFace.id,
          label: childFace.label,
          color: childFace.color,
          vertices: transformedVertices
        });

        // Recursively propagate accumulated transform down to grandchildren (e.g. Cube/Prism Top Face!)
        const nextPlaneNorm = parentPlaneNorm.dot(childTransformedNorm) >= 0
          ? childTransformedNorm
          : childTransformedNorm.multiply(-1);
        processChildren(childNode, childTf, hv1, nextPlaneNorm, childTransformedCentroid);
      }
    };

    const rootCentroid = getCentroid(rootPts);
    processChildren(tree, (p) => p, rootPts[0], rootOutwardNorm, rootCentroid);
    return result;
  }

  /**
   * Factory: Regular Square Pyramid (Hình chóp tứ giác đều S.ABCD)
   * Base side = baseSize, height = height
   */
  public static createRegularSquarePyramid(
    id = "pyramid_s_abcd",
    baseSize = 4,
    height = 4.5
  ): Polyhedron {
    const poly = new Polyhedron(id, "Hình chóp tứ giác đều S.ABCD");
    const half = baseSize / 2;

    // Apex S
    poly.addVertex("S", "S", 0, height, 0);

    // Base square A, B, C, D (Counter-clockwise on XZ plane: Y = 0)
    // Looking down from +Y: A(-h, -h), B(h, -h), C(h, h), D(-h, h)
    poly.addVertex("A", "A", -half, 0, -half);
    poly.addVertex("B", "B", half, 0, -half);
    poly.addVertex("C", "C", half, 0, half);
    poly.addVertex("D", "D", -half, 0, half);

    // Faces with proper counter-clockwise winding (outward normals)
    // Base ABCD (pointing downwards -Y)
    poly.addFace("face_base", "Đáy (ABCD)", ["A", "B", "C", "D"], "#3b82f6");

    // Lateral triangular faces
    poly.addFace("face_SAB", "Mặt bên (SAB)", ["S", "A", "B"], "#10b981");
    poly.addFace("face_SBC", "Mặt bên (SBC)", ["S", "B", "C"], "#f59e0b");
    poly.addFace("face_SCD", "Mặt bên (SCD)", ["S", "C", "D"], "#8b5cf6");
    poly.addFace("face_SDA", "Mặt bên (SDA)", ["S", "D", "A"], "#ec4899");

    return poly;
  }

  /**
   * Factory: Regular Tetrahedron (Tứ diện đều S.ABC)
   */
  public static createTetrahedron(id = "tetra_s_abc", edgeLength = 4): Polyhedron {
    const poly = new Polyhedron(id, "Tứ diện đều S.ABC");
    const r = edgeLength / Math.sqrt(3);
    const h = edgeLength * Math.sqrt(2 / 3);

    // Base vertices on circle radius r on XZ plane (Y = 0)
    poly.addVertex("A", "A", r * Math.cos(-Math.PI / 2), 0, r * Math.sin(-Math.PI / 2));
    poly.addVertex("B", "B", r * Math.cos(Math.PI / 6), 0, r * Math.sin(Math.PI / 6));
    poly.addVertex("C", "C", r * Math.cos((5 * Math.PI) / 6), 0, r * Math.sin((5 * Math.PI) / 6));

    // Apex S directly above centroid (0, h, 0)
    poly.addVertex("S", "S", 0, h, 0);

    // Base Face ABC (downward normal)
    poly.addFace("face_base", "Đáy (ABC)", ["A", "C", "B"], "#3b82f6");

    // Lateral faces
    poly.addFace("face_SAB", "Mặt bên (SAB)", ["S", "A", "B"], "#10b981");
    poly.addFace("face_SBC", "Mặt bên (SBC)", ["S", "B", "C"], "#f59e0b");
    poly.addFace("face_SCA", "Mặt bên (SCA)", ["S", "C", "A"], "#8b5cf6");

    return poly;
  }

  /**
   * Factory: Cube (Hình lập phương ABCD.A'B'C'D')
   */
  public static createCube(id = "cube_abcd", size = 3): Polyhedron {
    const poly = new Polyhedron(id, "Hình lập phương ABCD.A'B'C'D'");
    const h = size / 2;

    // Bottom vertices Y = -h
    poly.addVertex("A", "A", -h, 0, -h);
    poly.addVertex("B", "B", h, 0, -h);
    poly.addVertex("C", "C", h, 0, h);
    poly.addVertex("D", "D", -h, 0, h);

    // Top vertices Y = size
    poly.addVertex("A1", "A'", -h, size, -h);
    poly.addVertex("B1", "B'", h, size, -h);
    poly.addVertex("C1", "C'", h, size, h);
    poly.addVertex("D1", "D'", -h, size, h);

    // 6 Faces
    poly.addFace("face_bottom", "Đáy dưới (ABCD)", ["A", "D", "C", "B"], "#3b82f6");
    poly.addFace("face_top", "Đáy trên (A'B'C'D')", ["A1", "B1", "C1", "D1"], "#06b6d4");
    poly.addFace("face_front", "Mặt trước (ABB'A')", ["A", "B", "B1", "A1"], "#10b981");
    poly.addFace("face_right", "Mặt phải (BCC'B')", ["B", "C", "C1", "B1"], "#f59e0b");
    poly.addFace("face_back", "Mặt sau (CDD'C')", ["C", "D", "D1", "C1"], "#8b5cf6");
    poly.addFace("face_left", "Mặt trái (DAA'D')", ["D", "A", "A1", "D1"], "#ec4899");

    return poly;
  }

  /**
   * Factory: Custom Rectangular or Polygon Pyramid
   * Allows arbitrary base and apex location (including SA perp base, SO perp base, etc.)
   */
  public static createCustomPyramid(options: {
    id?: string;
    label?: string;
    baseType: 'square' | 'rectangle' | 'triangle' | 'right_triangle' | 'regular_triangle' | 'polygon';
    baseWidth: number;
    baseLength?: number;
    baseSides?: number;
    height: number;
    apexType: 'center' | 'perpendicular_A' | 'perpendicular_mid_AB' | 'custom';
    customApex?: { x: number; y: number; z: number };
  }): Polyhedron {
    const {
      id = 'custom_pyramid_' + Date.now(),
      label = 'Hình chóp tùy biến',
      baseType,
      baseWidth,
      baseLength = baseWidth,
      baseSides = 4,
      height,
      apexType,
      customApex,
    } = options;

    const poly = new Polyhedron(id, label);
    const baseVertexIds: string[] = [];

    // 1. Build Base Vertices
    if (baseType === 'square' || baseType === 'rectangle') {
      const hw = baseWidth / 2;
      const hl = baseLength / 2;
      poly.addVertex('A', 'A', -hw, 0, -hl);
      poly.addVertex('B', 'B', hw, 0, -hl);
      poly.addVertex('C', 'C', hw, 0, hl);
      poly.addVertex('D', 'D', -hw, 0, hl);
      baseVertexIds.push('A', 'B', 'C', 'D');
    } else if (baseType === 'triangle' || baseType === 'regular_triangle') {
      const r = baseWidth / Math.sqrt(3);
      poly.addVertex('A', 'A', r * Math.cos(-Math.PI / 2), 0, r * Math.sin(-Math.PI / 2));
      poly.addVertex('B', 'B', r * Math.cos(Math.PI / 6), 0, r * Math.sin(Math.PI / 6));
      poly.addVertex('C', 'C', r * Math.cos((5 * Math.PI) / 6), 0, r * Math.sin((5 * Math.PI) / 6));
      baseVertexIds.push('A', 'B', 'C');
    } else if (baseType === 'right_triangle') {
      // Right triangle at A: A(0,0,0), B(baseWidth, 0, 0), C(0, 0, baseLength)
      const cx = baseWidth / 3;
      const cz = baseLength / 3;
      poly.addVertex('A', 'A', 0 - cx, 0, 0 - cz);
      poly.addVertex('B', 'B', baseWidth - cx, 0, 0 - cz);
      poly.addVertex('C', 'C', 0 - cx, 0, baseLength - cz);
      baseVertexIds.push('A', 'B', 'C');
    } else {
      // Regular N-gon
      const r = baseWidth / (2 * Math.sin(Math.PI / baseSides));
      for (let i = 0; i < baseSides; i++) {
        const angle = (2 * Math.PI * i) / baseSides - Math.PI / 2;
        const vId = String.fromCharCode(65 + i);
        poly.addVertex(vId, vId, r * Math.cos(angle), 0, r * Math.sin(angle));
        baseVertexIds.push(vId);
      }
    }

    // 2. Position Apex S
    let apexX = 0;
    let apexY = height;
    let apexZ = 0;

    if (apexType === 'perpendicular_A') {
      const vA = poly.vertices.get('A');
      if (vA) {
        apexX = vA.point.x;
        apexZ = vA.point.z;
      }
    } else if (apexType === 'perpendicular_mid_AB') {
      const vA = poly.vertices.get('A');
      const vB = poly.vertices.get('B');
      if (vA && vB) {
        apexX = (vA.point.x + vB.point.x) / 2;
        apexZ = (vA.point.z + vB.point.z) / 2;
      }
    } else if (apexType === 'custom' && customApex) {
      apexX = customApex.x;
      apexY = customApex.y;
      apexZ = customApex.z;
    }

    poly.addVertex('S', 'S', apexX, apexY, apexZ);

    // 3. Base Face (pointing downward)
    poly.addFace('face_base', 'Đáy', [...baseVertexIds].reverse(), '#3b82f6');

    // 4. Lateral Triangular Faces
    const colors = ['#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#eab308'];
    for (let i = 0; i < baseVertexIds.length; i++) {
      const v1 = baseVertexIds[i];
      const v2 = baseVertexIds[(i + 1) % baseVertexIds.length];
      const faceId = `face_S${v1}${v2}`;
      const color = colors[i % colors.length];
      poly.addFace(faceId, `Mặt bên (S${v1}${v2})`, ['S', v1, v2], color);
    }

    return poly;
  }

  /**
   * Factory: Custom Prism (Hình lăng trụ đứng / xiên)
   */
  public static createCustomPrism(options: {
    id?: string;
    label?: string;
    baseType: 'triangle' | 'regular_triangle' | 'right_triangle' | 'rectangle';
    baseWidth: number;
    baseLength?: number;
    height: number;
    slantOffset?: { x: number; z: number };
  }): Polyhedron {
    const {
      id = 'custom_prism_' + Date.now(),
      label = 'Hình lăng trụ',
      baseType,
      baseWidth,
      baseLength = baseWidth,
      height,
      slantOffset = { x: 0, z: 0 },
    } = options;

    const poly = new Polyhedron(id, label);
    const bottomIds: string[] = [];
    const topIds: string[] = [];

    if (baseType === 'rectangle') {
      const hw = baseWidth / 2;
      const hl = baseLength / 2;
      poly.addVertex('A', 'A', -hw, 0, -hl);
      poly.addVertex('B', 'B', hw, 0, -hl);
      poly.addVertex('C', 'C', hw, 0, hl);
      poly.addVertex('D', 'D', -hw, 0, hl);
      bottomIds.push('A', 'B', 'C', 'D');

      poly.addVertex('A1', "A'", -hw + slantOffset.x, height, -hl + slantOffset.z);
      poly.addVertex('B1', "B'", hw + slantOffset.x, height, -hl + slantOffset.z);
      poly.addVertex('C1', "C'", hw + slantOffset.x, height, hl + slantOffset.z);
      poly.addVertex('D1', "D'", -hw + slantOffset.x, height, hl + slantOffset.z);
      topIds.push('A1', 'B1', 'C1', 'D1');
    } else {
      // Triangle base
      const r = baseWidth / Math.sqrt(3);
      poly.addVertex('A', 'A', r * Math.cos(-Math.PI / 2), 0, r * Math.sin(-Math.PI / 2));
      poly.addVertex('B', 'B', r * Math.cos(Math.PI / 6), 0, r * Math.sin(Math.PI / 6));
      poly.addVertex('C', 'C', r * Math.cos((5 * Math.PI) / 6), 0, r * Math.sin((5 * Math.PI) / 6));
      bottomIds.push('A', 'B', 'C');

      poly.addVertex('A1', "A'", r * Math.cos(-Math.PI / 2) + slantOffset.x, height, r * Math.sin(-Math.PI / 2) + slantOffset.z);
      poly.addVertex('B1', "B'", r * Math.cos(Math.PI / 6) + slantOffset.x, height, r * Math.sin(Math.PI / 6) + slantOffset.z);
      poly.addVertex('C1', "C'", r * Math.cos((5 * Math.PI) / 6) + slantOffset.x, height, r * Math.sin((5 * Math.PI) / 6) + slantOffset.z);
      topIds.push('A1', 'B1', 'C1');
    }

    // Bottom Face
    poly.addFace('face_bottom', 'Đáy dưới', [...bottomIds].reverse(), '#3b82f6');
    // Top Face
    poly.addFace('face_top', 'Đáy trên', [...topIds], '#06b6d4');

    // Lateral Faces (Quads)
    const colors = ['#10b981', '#f59e0b', '#8b5cf6', '#ec4899'];
    for (let i = 0; i < bottomIds.length; i++) {
      const b1 = bottomIds[i];
      const b2 = bottomIds[(i + 1) % bottomIds.length];
      const t1 = topIds[i];
      const t2 = topIds[(i + 1) % topIds.length];
      poly.addFace(`face_side_${i}`, `Mặt bên ${i + 1}`, [b1, b2, t2, t1], colors[i % colors.length]);
    }

    return poly;
  }

  /**
   * Factory: Cuboid (Hình hộp chữ nhật a x b x c)
   */
  public static createCuboid(a: number, b: number, c: number, id = 'cuboid_' + Date.now()): Polyhedron {
    const poly = new Polyhedron(id, `Hình hộp chữ nhật ${a} × ${b} × ${c}`);
    const ha = a / 2;
    const hb = b;
    const hc = c / 2;

    poly.addVertex('A', 'A', -ha, 0, -hc);
    poly.addVertex('B', 'B', ha, 0, -hc);
    poly.addVertex('C', 'C', ha, 0, hc);
    poly.addVertex('D', 'D', -ha, 0, hc);

    poly.addVertex('A1', "A'", -ha, hb, -hc);
    poly.addVertex('B1', "B'", ha, hb, -hc);
    poly.addVertex('C1', "C'", ha, hb, hc);
    poly.addVertex('D1', "D'", -ha, hb, hc);

    poly.addFace('face_bottom', 'Đáy dưới (ABCD)', ['A', 'D', 'C', 'B'], '#3b82f6');
    poly.addFace('face_top', "Đáy trên (A'B'C'D')", ['A1', 'B1', 'C1', 'D1'], '#06b6d4');
    poly.addFace('face_front', "Mặt trước (ABB'A')", ['A', 'B', 'B1', 'A1'], '#10b981');
    poly.addFace('face_right', "Mặt phải (BCC'B')", ['B', 'C', 'C1', 'B1'], '#f59e0b');
    poly.addFace('face_back', "Mặt sau (CDD'C')", ['C', 'D', 'D1', 'C1'], '#8b5cf6');
    poly.addFace('face_left', "Mặt trái (DAA'D')", ['D', 'A', 'A1', 'D1'], '#ec4899');

    return poly;
  }

  /**
   * Calculate Total Surface Area
   */
  public calculateTotalSurfaceArea(): number {
    let sum = 0;
    for (const f of this.faces.values()) {
      sum += f.area;
    }
    return sum;
  }

  /**
   * Calculate Base Area (handles presets and custom-drawn polyhedra)
   */
  public calculateBaseArea(): number {
    const base =
      this.faces.get('face_base') ||
      this.faces.get('face_bottom') ||
      this.faces.get('f_base') ||
      this.faces.get('f_bot');
    if (base) return base.area;
    const first = Array.from(this.faces.values())[0];
    return first ? first.area : 0;
  }

  /**
   * Returns vertical Y bounds and total height of the polyhedron.
   */
  public getBoundsY(): { minY: number; maxY: number; height: number } {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const v of this.vertices.values()) {
      if (v.point.y < minY) minY = v.point.y;
      if (v.point.y > maxY) maxY = v.point.y;
    }
    if (!Number.isFinite(minY) || !Number.isFinite(maxY)) {
      return { minY: 0, maxY: 0, height: 0 };
    }
    return { minY, maxY, height: maxY - minY };
  }

  /**
   * Calculate Height along Y
   */
  public calculateHeight(): number {
    return this.getBoundsY().height;
  }

  /**
   * Calculate Exact Mathematical Volume via oriented divergence theorem for arbitrary closed solids
   * (works for Pyramids, Cubes, Prisms, Truncated Pyramids / Frustums, and Tilted Wedges).
   */
  public calculateVolume(): number {
    if (this.faces.size >= 4) {
      let cx = 0, cy = 0, cz = 0;
      for (const v of this.vertices.values()) {
        cx += v.point.x;
        cy += v.point.y;
        cz += v.point.z;
      }
      const center = new Vector3(
        cx / Math.max(1, this.vertices.size),
        cy / Math.max(1, this.vertices.size),
        cz / Math.max(1, this.vertices.size)
      );

      let signedSum = 0;
      for (const face of this.faces.values()) {
        const pts = face.vertexIds.map(id => this.vertices.get(id)?.point.position).filter(Boolean) as Vector3[];
        if (pts.length < 3) continue;
        const rawNorm = pts[1].subtract(pts[0]).cross(pts[2].subtract(pts[0]));
        const orientSign = face.centroid.position.subtract(center).dot(rawNorm) >= 0 ? 1 : -1;
        for (let i = 1; i < pts.length - 1; i++) {
          const v6 = pts[0].dot(pts[i].cross(pts[i + 1]));
          signedSum += orientSign * v6;
        }
      }
      const vol = Math.abs(signedSum) / 6;
      if (vol > 1e-4) return vol;
    }

    const hasApexS = this.vertices.has('S') || Array.from(this.vertices.values()).some(v => v.label === 'S');
    const baseArea = this.calculateBaseArea();
    const height = this.calculateHeight();
    return hasApexS ? (1 / 3) * baseArea * height : baseArea * height;
  }

  /**
   * Get Step-by-Step Educational Geometric Calculations (LaTeX Formatted)
   */
  public getDetailedCalculations(): {
    shapeType: string;
    baseAreaFormula: string;
    baseAreaValue: number;
    heightFormula: string;
    heightValue: number;
    volumeFormula: string;
    volumeValue: number;
    surfaceAreaFormula: string;
    surfaceAreaValue: number;
    steps: { title: string; latex: string; explanation: string }[];
  } {
    const isPyramid = this.vertices.has('S');
    const baseArea = Math.round(this.calculateBaseArea() * 100) / 100;
    const height = Math.round(this.calculateHeight() * 100) / 100;
    const volume = Math.round(this.calculateVolume() * 100) / 100;
    const surfaceArea = Math.round(this.calculateTotalSurfaceArea() * 100) / 100;

    if (isPyramid) {
      return {
        shapeType: 'Hình Chóp (Pyramid)',
        baseAreaFormula: 'S_{\\text{đáy}}',
        baseAreaValue: baseArea,
        heightFormula: 'h = d(S, (\\text{đáy}))',
        heightValue: height,
        volumeFormula: 'V = \\frac{1}{3} S_{\\text{đáy}} \\cdot h',
        volumeValue: volume,
        surfaceAreaFormula: 'S_{\\text{tp}} = S_{\\text{xq}} + S_{\\text{đáy}}',
        surfaceAreaValue: surfaceArea,
        steps: [
          {
            title: 'Bước 1: Tính diện tích mặt đáy',
            latex: `S_{\\text{đáy}} = ${baseArea}`,
            explanation: 'Tính diện tích đa giác đáy bằng tọa độ các đỉnh đáy.',
          },
          {
            title: 'Bước 2: Xác định chiều cao hình chóp',
            latex: `h = ${height}`,
            explanation: 'Khoảng cách vuông góc từ đỉnh S tới mặt phẳng đáy.',
          },
          {
            title: 'Bước 3: Tính thể tích khối chóp',
            latex: `V = \\frac{1}{3} \\times ${baseArea} \\times ${height} = ${volume}`,
            explanation: 'Áp dụng công thức thể tích khối chóp V = 1/3 * S_đáy * h.',
          },
          {
            title: 'Bước 4: Tính diện tích toàn phần',
            latex: `S_{\\text{tp}} = ${surfaceArea}`,
            explanation: 'Tổng diện tích đáy và diện tích các tam giác mặt bên.',
          },
        ],
      };
    } else {
      return {
        shapeType: 'Hình Lăng Trụ / Hình Hộp (Prism/Box)',
        baseAreaFormula: 'S_{\\text{đáy}}',
        baseAreaValue: baseArea,
        heightFormula: 'h',
        heightValue: height,
        volumeFormula: 'V = S_{\\text{đáy}} \\cdot h',
        volumeValue: volume,
        surfaceAreaFormula: 'S_{\\text{tp}} = 2 S_{\\text{đáy}} + S_{\\text{xq}}',
        surfaceAreaValue: surfaceArea,
        steps: [
          {
            title: 'Bước 1: Tính diện tích đáy',
            latex: `S_{\\text{đáy}} = ${baseArea}`,
            explanation: 'Diện tích đa giác đáy.',
          },
          {
            title: 'Bước 2: Xác định chiều cao lăng trụ',
            latex: `h = ${height}`,
            explanation: 'Khoảng cách giữa hai đáy song song.',
          },
          {
            title: 'Bước 3: Tính thể tích khối lăng trụ',
            latex: `V = ${baseArea} \\times ${height} = ${volume}`,
            explanation: 'Áp dụng công thức thể tích V = S_đáy * h.',
          },
          {
            title: 'Bước 4: Diện tích toàn phần',
            latex: `S_{\\text{tp}} = ${surfaceArea}`,
            explanation: 'Tổng diện tích 2 đáy và tất cả các mặt bên.',
          },
        ],
      };
    }
  }
}
