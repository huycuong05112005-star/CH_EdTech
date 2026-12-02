import { test, describe } from "node:test";
import assert from "node:assert/strict";
import { Polyhedron } from "../dist/index.js";

describe("Polyhedron Topology & Deconstruction Tests", () => {
  test("Regular Square Pyramid topology: 5 vertices, 8 edges, 5 faces", () => {
    const pyramid = Polyhedron.createRegularSquarePyramid("pyr1", 4, 4.5);

    assert.equal(pyramid.vertices.size, 5, "Must have 5 vertices (S, A, B, C, D)");
    assert.equal(pyramid.faces.size, 5, "Must have 5 faces (1 base + 4 lateral)");
    assert.equal(pyramid.edges.size, 8, "Must have 8 edges (4 base edges + 4 lateral edges)");

    // Check apex
    const apex = pyramid.vertices.get("S");
    assert.ok(apex);
    assert.equal(apex.point.y, 4.5);

    // Check base area (side 4 -> area 16)
    const baseFace = pyramid.faces.get("face_base");
    assert.ok(baseFace);
    assert.equal(Math.round(baseFace.area), 16);

    // Check base normal points downwards (-Y)
    assert.ok(baseFace.normal.y < -0.9, "Base normal must point downward");
  });

  test("Face Adjacency: Base is adjacent to all 4 lateral faces via base edges", () => {
    const pyramid = Polyhedron.createRegularSquarePyramid("pyr1", 4, 4.5);
    const adjacent = pyramid.getAdjacentFaces("face_base");

    assert.equal(adjacent.length, 4, "Base must be adjacent to 4 lateral faces");
    const adjFaceIds = adjacent.map(a => a.face.id).sort();
    assert.deepEqual(adjFaceIds, ["face_SAB", "face_SBC", "face_SCD", "face_SDA"]);

    // Each adjacent relationship has a shared edge
    for (const item of adjacent) {
      assert.ok(item.sharedEdge);
      assert.equal(item.sharedEdge.faceIds.length, 2);
      assert.ok(item.sharedEdge.faceIds.includes("face_base"));
      assert.ok(item.sharedEdge.faceIds.includes(item.face.id));
    }
  });

  test("Exploded View calculation produces correct offset along outward normals", () => {
    const pyramid = Polyhedron.createRegularSquarePyramid("pyr1", 4, 4.5);
    const factor = 0.5;
    const exploded = pyramid.computeExplodedView(factor, 2.0);

    assert.equal(exploded.length, 5);
    const baseExp = exploded.find(e => e.faceId === "face_base");
    assert.ok(baseExp);

    // Base normal is (0, -1, 0), factor=0.5, dist=2.0 -> offset is (0, -1.0, 0)
    assert.equal(Math.round(baseExp.offsetVector.y * 10) / 10, -1.0);
    assert.equal(baseExp.transformedVertices.length, 4);
    assert.equal(Math.round(baseExp.transformedVertices[0].y * 10) / 10, -1.0);
  });

  test("Unfold Spanning Tree: constructs root node with 4 children and valid dihedral angles", () => {
    const pyramid = Polyhedron.createRegularSquarePyramid("pyr1", 4, 4.5);
    const unfoldTree = pyramid.buildUnfoldTree("face_base");

    assert.equal(unfoldTree.faceId, "face_base");
    assert.equal(unfoldTree.parentFaceId, null);
    assert.equal(unfoldTree.children.length, 4, "All 4 lateral faces unfold directly from base");

    for (const child of unfoldTree.children) {
      assert.ok(child.hingeEdge, "Each child must have a hinge edge with parent");
      assert.ok(child.unfoldAngle > 0, "Unfold angle must be strictly positive");
      assert.ok(child.unfoldAngle < Math.PI, "Unfold angle must be less than 180 degrees");
    }
  });

  test("Tetrahedron topology: 4 vertices, 6 edges, 4 faces", () => {
    const tetra = Polyhedron.createTetrahedron("tetra1", 4);
    assert.equal(tetra.vertices.size, 4);
    assert.equal(tetra.faces.size, 4);
    assert.equal(tetra.edges.size, 6);

    const adj = tetra.getAdjacentFaces("face_base");
    assert.equal(adj.length, 3, "Tetrahedron base adjacent to 3 faces");
  });

  test("Cube topology: 8 vertices, 12 edges, 6 faces", () => {
    const cube = Polyhedron.createCube("cube1", 3);
    assert.equal(cube.vertices.size, 8);
    assert.equal(cube.faces.size, 6);
    assert.equal(cube.edges.size, 12);

    const unfoldTree = cube.buildUnfoldTree("face_bottom");
    assert.equal(unfoldTree.faceId, "face_bottom");
    assert.equal(unfoldTree.children.length, 4, "Bottom face connects to 4 side faces");
  });

  test("Isometric Unfolding (Scenario A requirement): Edge lengths invariant, faces flatten to 2D at t=1", () => {
    const pyramid = Polyhedron.createRegularSquarePyramid("pyr1", 4, 4.5);

    // At t = 0: 3D closed configuration
    const closedFaces = pyramid.computeUnfoldedFaces("face_base", 0);
    assert.equal(closedFaces.length, 5);
    const sabClosed = closedFaces.find(f => f.faceId === "face_SAB");
    assert.ok(sabClosed);
    // Apex S at t=0 has y = 4.5
    assert.equal(Math.round(sabClosed.vertices[0].y * 10) / 10, 4.5);

    // At t = 1: 2D completely flattened net
    const openFaces = pyramid.computeUnfoldedFaces("face_base", 1.0);
    assert.equal(openFaces.length, 5);
    const sabOpen = openFaces.find(f => f.faceId === "face_SAB");
    assert.ok(sabOpen);

    // Base vertices A and B on the hinge edge must remain exactly where they were
    assert.equal(Math.round(sabOpen.vertices[1].y * 10) / 10, 0); // A
    assert.equal(Math.round(sabOpen.vertices[2].y * 10) / 10, 0); // B

    // Check isometric invariance: edge length SA must be preserved after unfolding!
    const origSA = pyramid.vertices.get("S").point.distanceTo(pyramid.vertices.get("A").point);
    const unfoldedSA = sabOpen.vertices[0].distanceTo(sabOpen.vertices[1]);
    assert.ok(Math.abs(origSA - unfoldedSA) < 1e-4, `Edge length SA must be invariant: ${origSA} vs ${unfoldedSA}`);

    // Check isometric invariance: edge length SB must be preserved after unfolding!
    const origSB = pyramid.vertices.get("S").point.distanceTo(pyramid.vertices.get("B").point);
    const unfoldedSB = sabOpen.vertices[0].distanceTo(sabOpen.vertices[2]);
    assert.ok(Math.abs(origSB - unfoldedSB) < 1e-4, `Edge length SB must be invariant: ${origSB} vs ${unfoldedSB}`);
  });
});
