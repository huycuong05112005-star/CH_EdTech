import React, { useEffect, useRef, useState, useCallback } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { Polyhedron, Point3D, Plane3D, Vector3 } from '@ch-edtech/geometry-core';
import {
  GeometryDocument,
  GeometryPoint,
  WorkspaceTool,
  FreehandStroke,
} from './types';
import { Dot } from 'lucide-react';

export type CameraPreset = 'standard' | 'front' | 'top' | 'left' | 'right' | 'isometric';

function clipPolygonByPlane(
  pts: THREE.Vector3[],
  plane: Plane3D,
  keepUpper: boolean
): THREE.Vector3[] {
  if (pts.length < 3) return [];
  const evalDist = (v: THREE.Vector3) =>
    plane.normal.x * v.x + plane.normal.y * v.y + plane.normal.z * v.z + plane.d;
  const isInside = (d: number) => (keepUpper ? d >= -1e-4 : d <= 1e-4);

  const output: THREE.Vector3[] = [];
  for (let i = 0; i < pts.length; i++) {
    const curr = pts[i];
    const next = pts[(i + 1) % pts.length];
    const dCurr = evalDist(curr);
    const dNext = evalDist(next);
    const inCurr = isInside(dCurr);
    const inNext = isInside(dNext);

    if (inCurr && inNext) {
      output.push(next.clone());
    } else if (inCurr && !inNext) {
      const denom = dCurr - dNext;
      if (Math.abs(denom) > 1e-7) {
        const t = dCurr / denom;
        output.push(curr.clone().lerp(next, t));
      }
    } else if (!inCurr && inNext) {
      const denom = dCurr - dNext;
      if (Math.abs(denom) > 1e-7) {
        const t = dCurr / denom;
        output.push(curr.clone().lerp(next, t));
      }
      output.push(next.clone());
    }
  }

  const deduped: THREE.Vector3[] = [];
  for (const p of output) {
    if (deduped.length === 0 || deduped[deduped.length - 1].distanceTo(p) > 1e-4) {
      deduped.push(p);
    }
  }
  if (deduped.length > 2 && deduped[0].distanceTo(deduped[deduped.length - 1]) <= 1e-4) {
    deduped.pop();
  }
  return deduped;
}

function createCrystalFaceMesh(
  pts: THREE.Vector3[],
  colorHex: number,
  opacity: number,
  userData: Record<string, any>
): THREE.Mesh | null {
  if (pts.length < 3) return null;
  const vertices: number[] = [];
  for (let i = 1; i < pts.length - 1; i++) {
    vertices.push(pts[0].x, pts[0].y, pts[0].z, pts[i].x, pts[i].y, pts[i].z, pts[i + 1].x, pts[i + 1].y, pts[i + 1].z);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geo.computeVertexNormals();

  const mat = new THREE.MeshPhysicalMaterial({
    color: colorHex,
    transparent: true,
    opacity,
    side: THREE.DoubleSide,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.85,
    clearcoatRoughness: 0.14,
    reflectivity: 0.9,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.userData = userData;
  return mesh;
}

function createTubeEdgeMesh(
  v1: THREE.Vector3,
  v2: THREE.Vector3,
  colorHex: number,
  radius = 0.024
): THREE.Mesh | null {
  const diff = new THREE.Vector3().subVectors(v2, v1);
  const len = diff.length();
  if (len < 1e-4) return null;
  const geo = new THREE.CylinderGeometry(radius, radius, len, 10, 1);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.28,
    metalness: 0.42,
    emissive: colorHex,
    emissiveIntensity: 0.12,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.copy(v1).add(v2).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), diff.normalize());
  mesh.castShadow = true;
  return mesh;
}

interface GeometryCanvas3DProps {
  document: GeometryDocument;
  tool: WorkspaceTool;
  activeStepId: string | null;
  selectedElementId: string | null;
  onSelectElement: (id: string | null, type?: string) => void;
  onAddPoint: (point: GeometryPoint) => void;
  onAddSegment: (p1Id: string, p2Id: string, dashedOverride?: boolean, colorOverride?: string) => void;
  onAddPolygon?: (vertexIds: string[], label?: string, color?: string) => void;
  freehandStrokes: FreehandStroke[];
  onAddStroke: (stroke: FreehandStroke) => void;
  showGrid?: boolean;
  showAxes?: boolean;
  cameraPreset?: CameraPreset | null;
  autoHiddenEdges?: boolean;
  polyhedron?: Polyhedron | null;
  unfoldFactor?: number; // [0, 1]
  explodeFactor?: number; // [0, 1]
  rootFaceId?: string;
  cuttingPlane?: Plane3D | null;
  crossSectionVertices?: Point3D[];
  splitSeparation?: number; // [0, 1]
  showCuttingPlane?: boolean;
  xrayMode?: boolean;
  autoRotate?: boolean;
}

export const GeometryCanvas3D: React.FC<GeometryCanvas3DProps> = ({
  document,
  tool,
  activeStepId,
  selectedElementId,
  onSelectElement,
  onAddPoint,
  onAddSegment,
  onAddPolygon,
  freehandStrokes: _freehandStrokes,
  onAddStroke: _onAddStroke,
  showGrid = true,
  showAxes = true,
  cameraPreset = 'standard',
  autoHiddenEdges = true,
  polyhedron = null,
  unfoldFactor = 0,
  explodeFactor = 0,
  rootFaceId = 'face_base',
  cuttingPlane = null,
  crossSectionVertices = [],
  splitSeparation = 0,
  showCuttingPlane = false,
  xrayMode = false,
  autoRotate = false,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);

  // Groups
  const pointsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const segmentsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const polygonsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const solidsGroupRef = useRef<THREE.Group>(new THREE.Group());
  const helpersGroupRef = useRef<THREE.Group>(new THREE.Group());
  const deconstructionGroupRef = useRef<THREE.Group>(new THREE.Group());
  const cuttingGroupRef = useRef<THREE.Group>(new THREE.Group());
  const previewLineGroupRef = useRef<THREE.Group>(new THREE.Group());
  const xrayGroupRef = useRef<THREE.Group>(new THREE.Group());

  // Interactive CAD Elements
  const previewLineMeshRef = useRef<THREE.Line | null>(null);
  const hoverMarkerMeshRef = useRef<THREE.Mesh | null>(null);
  const needsRenderRef = useRef<boolean>(true);
  const autoRotateRef = useRef<boolean>(Boolean(autoRotate));

  // Point meshes map for fast raycasting & lookups
  const pointMeshMapRef = useRef<Map<string, THREE.Mesh>>(new Map());

  // Segment / Polygon / Perpendicular creation state
  const [segmentStartPointId, setSegmentStartPointId] = useState<string | null>(null);
  const [polygonDraftIds, setPolygonDraftIds] = useState<string[]>([]);

  // Zero-re-render magnetic hover refs & DOM HUD refs
  const hoveredPointRef = useRef<GeometryPoint | null>(null);
  const hoveredEdgeHitRef = useRef<{ point: [number, number, number]; edgeId: string; ratioLabel?: string } | null>(null);
  const edgeHintRef = useRef<HTMLDivElement>(null);
  const statusTextRef = useRef<HTMLSpanElement>(null);

  // Pointer down coordinate to differentiate clean clicks from camera orbit drags
  const pointerDownCoordRef = useRef<{ x: number; y: number; time: number } | null>(null);

  // Determine which element IDs are visible based on step
  const visibleElementIds = React.useMemo(() => {
    if (!activeStepId) return null; // All visible
    const step = document.steps.find((s) => s.id === activeStepId);
    return step ? new Set(step.elementIds) : null;
  }, [document.steps, activeStepId]);

  // Direct GPU Label Transformation Function (No React re-rendering, perfectly glued to vertices)
  const updateDomLabels = useCallback(() => {
    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return;

    const width = container.clientWidth;
    const height = container.clientHeight;
    if (width <= 0 || height <= 0) return;

    const tempVec = new THREE.Vector3();

    // 1. Regular 3D Document Points
    document.points.forEach((pt) => {
      const el = window.document.getElementById(`proj-3d-lbl-${pt.id}`);
      if (!el) return;

      if (visibleElementIds && !visibleElementIds.has(pt.id)) {
        el.style.display = 'none';
        return;
      }

      tempVec.set(pt.coords[0], pt.coords[1], pt.coords[2]);
      tempVec.project(camera);

      // Check if point is in front of camera
      if (tempVec.z >= 1) {
        el.style.display = 'none';
        return;
      }

      el.style.display = 'block';
      const screenX = ((tempVec.x + 1) * width) / 2;
      const screenY = ((-tempVec.y + 1) * height) / 2;
      el.style.transform = `translate3d(${Math.round(screenX)}px, ${Math.round(screenY - 10)}px, 0) translate(-50%, -100%)`;
    });

    // 2. Unfolded Face Vertices (when unfolding animation is active)
    if (unfoldFactor > 0 && polyhedron) {
      const unfolded = polyhedron.computeUnfoldedFaces(rootFaceId, unfoldFactor);
      unfolded.forEach((uf) => {
        uf.vertices.forEach((v) => {
          const el = window.document.getElementById(`proj-3d-unfold-lbl-${v.id}`);
          if (!el) return;
          tempVec.set(v.x, v.y, v.z);
          tempVec.project(camera);
          if (tempVec.z >= 1) {
            el.style.display = 'none';
            return;
          }
          el.style.display = 'block';
          const screenX = ((tempVec.x + 1) * width) / 2;
          const screenY = ((-tempVec.y + 1) * height) / 2;
          el.style.transform = `translate3d(${Math.round(screenX)}px, ${Math.round(screenY - 10)}px, 0) translate(-50%, -100%)`;
        });
      });
    }
  }, [document.points, visibleElementIds, unfoldFactor, polyhedron, rootFaceId]);

  // 1. Initialize Scene, Camera, Renderer, Controls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d); // Deep slate space
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(6, 6, 8);
    camera.lookAt(0, 1.5, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      preserveDrawingBuffer: true,
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    rendererRef.current = renderer;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // OrbitControls (Full 360-degree horizontal & vertical polar freedom)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.9;
    controls.minPolarAngle = 0;
    controls.maxPolarAngle = Math.PI;
    controls.autoRotate = Boolean(autoRotate);
    controls.autoRotateSpeed = 2.4;
    controls.target.set(0, 1.5, 0);
    controls.maxDistance = 45;
    controls.minDistance = 2;
    controlsRef.current = controls;

    // 3-Point Studio Lighting + Contact Shadow Floor
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x0f172a, 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.35);
    keyLight.position.set(9, 18, 11);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 45;
    keyLight.shadow.camera.left = -10;
    keyLight.shadow.camera.right = 10;
    keyLight.shadow.camera.top = 10;
    keyLight.shadow.camera.bottom = -10;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.55);
    rimLight.position.set(-10, 6, -12);
    scene.add(rimLight);

    const shadowFloorGeo = new THREE.PlaneGeometry(40, 40);
    const shadowFloorMat = new THREE.ShadowMaterial({ opacity: 0.34 });
    const shadowFloor = new THREE.Mesh(shadowFloorGeo, shadowFloorMat);
    shadowFloor.rotation.x = -Math.PI / 2;
    shadowFloor.position.y = -0.02;
    shadowFloor.receiveShadow = true;
    scene.add(shadowFloor);

    // Add Scene Groups
    scene.add(helpersGroupRef.current);
    scene.add(polygonsGroupRef.current);
    scene.add(segmentsGroupRef.current);
    scene.add(solidsGroupRef.current);
    scene.add(pointsGroupRef.current);
    scene.add(deconstructionGroupRef.current);
    scene.add(cuttingGroupRef.current);
    scene.add(previewLineGroupRef.current);
    scene.add(xrayGroupRef.current);

    // Create Interactive Rubberband Line (Live CAD preview)
    const lineGeo = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0, 0)]);
    const lineMat = new THREE.LineDashedMaterial({
      color: 0xf59e0b, // Golden glow
      dashSize: 0.25,
      gapSize: 0.15,
      linewidth: 3,
    });
    const previewLine = new THREE.Line(lineGeo, lineMat);
    previewLine.visible = false;
    previewLineGroupRef.current.add(previewLine);
    previewLineMeshRef.current = previewLine;

    // Create Magnetic Hover Snap Marker (Pulsing Golden Sphere)
    const markerGeo = new THREE.SphereGeometry(0.14, 16, 16);
    const markerMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.85,
    });
    const hoverMarker = new THREE.Mesh(markerGeo, markerMat);
    hoverMarker.visible = false;
    previewLineGroupRef.current.add(hoverMarker);
    hoverMarkerMeshRef.current = hoverMarker;

    // Demand-driven 60/120fps render loop (Zero GPU/ShadowMap burn when idle!)
    const markNeedsRender = () => { needsRenderRef.current = true; };
    controls.addEventListener('change', markNeedsRender);
    controls.addEventListener('start', markNeedsRender);

    let animationFrameId: number;
    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const changed = controls.update();
      if (changed || autoRotateRef.current || needsRenderRef.current) {
        needsRenderRef.current = false;
        renderer.render(scene, camera);
        updateDomLabels();
      }
    };
    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container || !rendererRef.current || !cameraRef.current) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w <= 0 || h <= 0) return;
      cameraRef.current.aspect = w / h;
      cameraRef.current.updateProjectionMatrix();
      rendererRef.current.setSize(w, h);
      needsRenderRef.current = true;
      updateDomLabels();
    };
    window.addEventListener('resize', handleResize);
    const resizeObserver = new ResizeObserver(() => handleResize());
    resizeObserver.observe(container);

    // Escape Key listener to cancel CAD line drawing
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSegmentStartPointId(null);
        if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
        if (hoverMarkerMeshRef.current) hoverMarkerMeshRef.current.visible = false;
        needsRenderRef.current = true;
      }
    };
    window.addEventListener('keydown', handleKeyDown);

    return () => {
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('keydown', handleKeyDown);
      controls.removeEventListener('change', markNeedsRender);
      controls.removeEventListener('start', markNeedsRender);
      renderer.dispose();
      controls.dispose();
    };
  }, [updateDomLabels]);

  // Sync Auto-Rotate 360 state dynamically
  useEffect(() => {
    autoRotateRef.current = Boolean(autoRotate);
    if (controlsRef.current) {
      controlsRef.current.autoRotate = Boolean(autoRotate);
      controlsRef.current.autoRotateSpeed = 2.4;
      needsRenderRef.current = true;
    }
  }, [autoRotate]);

  // Handle Camera Presets (Textbook views: Standard SGK, Front, Top, Left, Right, Isometric)
  useEffect(() => {
    if (!cameraRef.current || !controlsRef.current || !cameraPreset) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    switch (cameraPreset) {
      case 'standard': // Chuẩn SGK
        camera.position.set(6, 6, 8);
        controls.target.set(0, 1.5, 0);
        break;
      case 'front': // Chính diện
        camera.position.set(0, 1.5, 12);
        controls.target.set(0, 1.5, 0);
        break;
      case 'top': // Từ trên
        camera.position.set(0, 14, 0.001);
        controls.target.set(0, 0, 0);
        break;
      case 'left': // Bên trái
        camera.position.set(-12, 1.5, 0);
        controls.target.set(0, 1.5, 0);
        break;
      case 'right': // Bên phải
        camera.position.set(12, 1.5, 0);
        controls.target.set(0, 1.5, 0);
        break;
      case 'isometric': // Chéo trục đo
        camera.position.set(8, 8, 8);
        controls.target.set(0, 1.5, 0);
        break;
    }
    controls.update();
    needsRenderRef.current = true;
  }, [cameraPreset]);

  // Update Grid and Axes Helpers
  useEffect(() => {
    const group = helpersGroupRef.current;
    group.clear();

    if (showGrid) {
      const grid = new THREE.GridHelper(14, 14, 0x3b82f6, 0x1e293b);
      grid.position.y = 0;
      group.add(grid);
    }

    if (showAxes) {
      const axes = new THREE.AxesHelper(3.5);
      group.add(axes);
    }
    needsRenderRef.current = true;
  }, [showGrid, showAxes]);

  // Re-build 3D Meshes whenever document, activeStepId, unfoldFactor, explodeFactor, or polyhedron changes
  useEffect(() => {
    const pointsGroup = pointsGroupRef.current;
    const segmentsGroup = segmentsGroupRef.current;
    const polygonsGroup = polygonsGroupRef.current;
    const solidsGroup = solidsGroupRef.current;
    const deconstructionGroup = deconstructionGroupRef.current;
    const xrayGroup = xrayGroupRef.current;

    pointsGroup.clear();
    segmentsGroup.clear();
    polygonsGroup.clear();
    solidsGroup.clear();
    deconstructionGroup.clear();
    cuttingGroupRef.current.clear();
    xrayGroup.clear();
    pointMeshMapRef.current.clear();

    const isDeconstructionActive = (unfoldFactor > 0 || explodeFactor > 0) && polyhedron !== null;

    if (isDeconstructionActive && polyhedron) {
      if (unfoldFactor > 0) {
        const unfoldedFaces = polyhedron.computeUnfoldedFaces(rootFaceId, unfoldFactor);

        unfoldedFaces.forEach((uf) => {
          const isSelected = selectedElementId === uf.faceId;
          const linePts = uf.vertices.map((v) => new THREE.Vector3(v.x, v.y, v.z));
          const mesh = createCrystalFaceMesh(
            linePts,
            isSelected ? 0xf59e0b : new THREE.Color(uf.color || '#3b82f6').getHex(),
            isSelected ? 0.78 : 0.62,
            { id: uf.faceId, type: 'unfoldedFace', label: uf.label }
          );
          if (mesh) deconstructionGroup.add(mesh);

          // Solid 3D cylindrical hinge & perimeter bars
          const edgeColor = isSelected ? 0xffffff : 0xe2e8f0;
          for (let ei = 0; ei < linePts.length; ei++) {
            const tube = createTubeEdgeMesh(linePts[ei], linePts[(ei + 1) % linePts.length], edgeColor, 0.02);
            if (tube) deconstructionGroup.add(tube);
          }

          // Vertex markers at moving vertices
          uf.vertices.forEach((v) => {
            const vGeo = new THREE.SphereGeometry(0.08, 20, 20);
            const vMat = new THREE.MeshPhysicalMaterial({ color: 0x38bdf8, roughness: 0.2, clearcoat: 0.9 });
            const vMesh = new THREE.Mesh(vGeo, vMat);
            vMesh.position.set(v.x, v.y, v.z);
            deconstructionGroup.add(vMesh);
          });
        });
      } else if (explodeFactor > 0) {
        const explodedFaces = polyhedron.computeExplodedView(explodeFactor, 2.5);

        explodedFaces.forEach((ef) => {
          const face = polyhedron.faces.get(ef.faceId);
          const isSelected = selectedElementId === ef.faceId;
          const linePts = ef.transformedVertices.map((v) => new THREE.Vector3(v.x, v.y, v.z));
          const mesh = createCrystalFaceMesh(
            linePts,
            isSelected ? 0xf59e0b : new THREE.Color(face?.color || '#3b82f6').getHex(),
            isSelected ? 0.78 : 0.62,
            { id: ef.faceId, type: 'explodedFace', label: face?.label }
          );
          if (mesh) deconstructionGroup.add(mesh);

          for (let ei = 0; ei < linePts.length; ei++) {
            const tube = createTubeEdgeMesh(linePts[ei], linePts[(ei + 1) % linePts.length], 0xf8fafc, 0.02);
            if (tube) deconstructionGroup.add(tube);
          }

          if (face) {
            face.vertexIds.forEach((vid, vi) => {
              const origV = polyhedron.vertices.get(vid)!.point;
              const expV = ef.transformedVertices[vi];
              const rayGeo = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(origV.x, origV.y, origV.z),
                new THREE.Vector3(expV.x, expV.y, expV.z),
              ]);
              const rayMat = new THREE.LineDashedMaterial({
                color: 0x94a3b8,
                dashSize: 0.15,
                gapSize: 0.1,
              });
              const rayLine = new THREE.Line(rayGeo, rayMat);
              rayLine.computeLineDistances();
              deconstructionGroup.add(rayLine);
            });
          }
        });
      }
      return;
    }

    const pointMap = new Map<string, GeometryPoint>();
    document.points.forEach((p) => pointMap.set(p.id, p));

    // Calculate Split Separation Vector for Physical Solid Slicing
    const splitOffset =
      splitSeparation > 0 && cuttingPlane
        ? new THREE.Vector3(
            cuttingPlane.normal.x * splitSeparation * 1.5,
            cuttingPlane.normal.y * splitSeparation * 1.5,
            cuttingPlane.normal.z * splitSeparation * 1.5
          )
        : null;

    const isUpper = (coords: number[]) => {
      if (!cuttingPlane) return false;
      return (
        cuttingPlane.normal.x * coords[0] +
        cuttingPlane.normal.y * coords[1] +
        cuttingPlane.normal.z * coords[2] +
        cuttingPlane.d
      ) > 0.001;
    };

    // 1. Render Points
    document.points.forEach((pt) => {
      if (visibleElementIds && !visibleElementIds.has(pt.id)) return;

      const isSelected = selectedElementId === pt.id;
      const isConnecting = segmentStartPointId === pt.id;

      const pointRadius = pt.size && pt.size < 0.5 ? pt.size : 0.095;
      const sphereGeo = new THREE.SphereGeometry(pointRadius, 24, 24);
      const color = isSelected ? 0xf59e0b : isConnecting ? 0x10b981 : new THREE.Color(pt.color || '#38bdf8').getHex();
      const sphereMat = new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.22,
        metalness: 0.15,
        clearcoat: 0.9,
        emissive: isSelected ? 0xb45309 : isConnecting ? 0x064e3b : 0x000000,
      });

      const mesh = new THREE.Mesh(sphereGeo, sphereMat);
      mesh.castShadow = true;
      const upper = isUpper(pt.coords);
      const px = pt.coords[0] + (upper && splitOffset ? splitOffset.x : 0);
      const py = pt.coords[1] + (upper && splitOffset ? splitOffset.y : 0);
      const pz = pt.coords[2] + (upper && splitOffset ? splitOffset.z : 0);
      mesh.position.set(px, py, pz);
      mesh.userData = { id: pt.id, type: 'point', name: pt.name };

      pointsGroup.add(mesh);
      pointMeshMapRef.current.set(pt.id, mesh);
    });

    // 2. Render Segments (3D cylindrical structural bars for solid lines, dashed lines for hidden/internal edges, exact split clipping!)
    const addSegmentVisual = (vA: THREE.Vector3, vB: THREE.Vector3, segId: string, colorHex: number, isDashed: boolean) => {
      if (isDashed) {
        const geometry = new THREE.BufferGeometry().setFromPoints([vA, vB]);
        const lineMesh = new THREE.Line(
          geometry,
          new THREE.LineDashedMaterial({ color: colorHex, dashSize: 0.25, gapSize: 0.15 })
        );
        lineMesh.computeLineDistances();
        lineMesh.userData = { id: segId, type: 'segment' };
        segmentsGroup.add(lineMesh);
      } else {
        const tube = createTubeEdgeMesh(vA, vB, colorHex, 0.024);
        if (tube) {
          tube.userData = { id: segId, type: 'segment' };
          segmentsGroup.add(tube);
        }
      }
    };

    document.segments.forEach((seg) => {
      if (visibleElementIds && !visibleElementIds.has(seg.id)) return;

      const p1 = pointMap.get(seg.startPointId);
      const p2 = pointMap.get(seg.endPointId);
      if (!p1 || !p2) return;

      const isSelected = selectedElementId === seg.id;
      const color = isSelected ? 0xf59e0b : new THREE.Color(seg.color || '#94a3b8').getHex();
      const isDashed = Boolean(autoHiddenEdges ? seg.dashed : false);

      const a = new THREE.Vector3(p1.coords[0], p1.coords[1], p1.coords[2]);
      const b = new THREE.Vector3(p2.coords[0], p2.coords[1], p2.coords[2]);

      if (splitOffset && cuttingPlane) {
        const dA = cuttingPlane.normal.x * a.x + cuttingPlane.normal.y * a.y + cuttingPlane.normal.z * a.z + cuttingPlane.d;
        const dB = cuttingPlane.normal.x * b.x + cuttingPlane.normal.y * b.y + cuttingPlane.normal.z * b.z + cuttingPlane.d;
        if ((dA > 1e-4 && dB < -1e-4) || (dA < -1e-4 && dB > 1e-4)) {
          const t = dA / (dA - dB);
          const mid = a.clone().lerp(b, t);
          if (dA > 0) {
            addSegmentVisual(a.clone().add(splitOffset), mid.clone().add(splitOffset), seg.id, color, isDashed);
            addSegmentVisual(mid, b, seg.id, color, isDashed);
          } else {
            addSegmentVisual(a, mid, seg.id, color, isDashed);
            addSegmentVisual(mid.clone().add(splitOffset), b.clone().add(splitOffset), seg.id, color, isDashed);
          }
        } else if (dA >= -1e-4 && dB >= -1e-4) {
          addSegmentVisual(a.clone().add(splitOffset), b.clone().add(splitOffset), seg.id, color, isDashed);
        } else {
          addSegmentVisual(a, b, seg.id, color, isDashed);
        }
      } else {
        addSegmentVisual(a, b, seg.id, color, isDashed);
      }
    });

    // 3. Render Polygons (Crystal Glass Faces with Exact Sutherland-Hodgman Split Clipping!)
    document.polygons.forEach((poly) => {
      if (visibleElementIds && !visibleElementIds.has(poly.id)) return;

      const pts = poly.vertexIds.map((id) => pointMap.get(id)).filter(Boolean) as GeometryPoint[];
      if (pts.length < 3) return;

      const isSelected = selectedElementId === poly.id;
      const colorHex = isSelected ? 0xf59e0b : new THREE.Color(poly.color || '#38bdf8').getHex();
      const faceOpacity = isSelected ? 0.68 : xrayMode ? 0.14 : poly.opacity ?? 0.42;
      const ptsVec = pts.map((p) => new THREE.Vector3(p.coords[0], p.coords[1], p.coords[2]));

      if (splitOffset && cuttingPlane) {
        const lowerClipped = clipPolygonByPlane(ptsVec, cuttingPlane, false);
        const upperClipped = clipPolygonByPlane(ptsVec, cuttingPlane, true).map((v) => v.clone().add(splitOffset));

        const lowerMesh = createCrystalFaceMesh(lowerClipped, colorHex, faceOpacity, { id: poly.id, type: 'polygon', label: poly.label });
        const upperMesh = createCrystalFaceMesh(upperClipped, colorHex, faceOpacity, { id: poly.id, type: 'polygon', label: poly.label });
        if (lowerMesh) polygonsGroup.add(lowerMesh);
        if (upperMesh) polygonsGroup.add(upperMesh);
      } else {
        const mesh = createCrystalFaceMesh(ptsVec, colorHex, faceOpacity, { id: poly.id, type: 'polygon', label: poly.label });
        if (mesh) polygonsGroup.add(mesh);

        if (isSelected) {
          const selGeo = new THREE.BufferGeometry().setFromPoints([...ptsVec, ptsVec[0]]);
          const selLine = new THREE.Line(selGeo, new THREE.LineBasicMaterial({ color: 0xf59e0b }));
          polygonsGroup.add(selLine);
        }
      }
    });

    // 4. Render 3D Cutting Plane Mesh & Boundaries
    if (showCuttingPlane && cuttingPlane) {
      const n = cuttingPlane.normal;
      const p = cuttingPlane.point;
      const arb = Math.abs(n.x) < 0.9 ? new Vector3(1, 0, 0) : new Vector3(0, 1, 0);
      const u = n.cross(arb).normalize();
      const v = n.cross(u).normalize();
      const size = 3.6;

      const c1 = p.position.add(u.multiply(size)).add(v.multiply(size));
      const c2 = p.position.subtract(u.multiply(size)).add(v.multiply(size));
      const c3 = p.position.subtract(u.multiply(size)).subtract(v.multiply(size));
      const c4 = p.position.add(u.multiply(size)).subtract(v.multiply(size));

      const planeGeo = new THREE.BufferGeometry();
      const planeVerts = [
        c1.x, c1.y, c1.z,  c2.x, c2.y, c2.z,  c3.x, c3.y, c3.z,
        c1.x, c1.y, c1.z,  c3.x, c3.y, c3.z,  c4.x, c4.y, c4.z,
      ];
      planeGeo.setAttribute('position', new THREE.Float32BufferAttribute(planeVerts, 3));
      planeGeo.computeVertexNormals();

      const planeMat = new THREE.MeshBasicMaterial({
        color: 0x06b6d4, // Cyan glow
        transparent: true,
        opacity: 0.2,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const planeMesh = new THREE.Mesh(planeGeo, planeMat);
      cuttingGroupRef.current.add(planeMesh);

      const borderGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(c1.x, c1.y, c1.z),
        new THREE.Vector3(c2.x, c2.y, c2.z),
        new THREE.Vector3(c3.x, c3.y, c3.z),
        new THREE.Vector3(c4.x, c4.y, c4.z),
        new THREE.Vector3(c1.x, c1.y, c1.z),
      ]);
      const borderLine = new THREE.Line(borderGeo, new THREE.LineBasicMaterial({ color: 0x22d3ee, linewidth: 2 }));
      cuttingGroupRef.current.add(borderLine);
    }

    // 5. Render 3D Cross-Section (Thiết Diện) Caps & Outlines
    if (crossSectionVertices && crossSectionVertices.length >= 3) {
      const csGeo = new THREE.BufferGeometry();
      const csVerts: number[] = [];
      const csPts: THREE.Vector3[] = [];
      crossSectionVertices.forEach((pt) => {
        csPts.push(new THREE.Vector3(pt.x, pt.y, pt.z));
      });
      for (let i = 1; i < crossSectionVertices.length - 1; i++) {
        csVerts.push(crossSectionVertices[0].x, crossSectionVertices[0].y, crossSectionVertices[0].z);
        csVerts.push(crossSectionVertices[i].x, crossSectionVertices[i].y, crossSectionVertices[i].z);
        csVerts.push(crossSectionVertices[i + 1].x, crossSectionVertices[i + 1].y, crossSectionVertices[i + 1].z);
      }
      csGeo.setAttribute('position', new THREE.Float32BufferAttribute(csVerts, 3));
      csGeo.computeVertexNormals();

      const csMat = new THREE.MeshStandardMaterial({
        color: 0xf59e0b, // Amber glow
        emissive: 0x78350f,
        side: THREE.DoubleSide,
        roughness: 0.3,
        metalness: 0.2,
      });
      const csMesh = new THREE.Mesh(csGeo, csMat);
      cuttingGroupRef.current.add(csMesh);

      const csOutlineGeo = new THREE.BufferGeometry().setFromPoints([...csPts, csPts[0]]);
      const csOutline = new THREE.Line(csOutlineGeo, new THREE.LineBasicMaterial({ color: 0xfbbf24, linewidth: 3 }));
      cuttingGroupRef.current.add(csOutline);

      if (splitOffset) {
        const csUpperMesh = csMesh.clone();
        csUpperMesh.position.add(splitOffset);
        cuttingGroupRef.current.add(csUpperMesh);

        const csUpperOutline = csOutline.clone();
        csUpperOutline.position.add(splitOffset);
        cuttingGroupRef.current.add(csUpperOutline);
      }

      crossSectionVertices.forEach((pt) => {
        const sGeo = new THREE.SphereGeometry(0.1, 16, 16);
        const sMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        const sMesh = new THREE.Mesh(sGeo, sMat);
        sMesh.position.set(pt.x, pt.y, pt.z);
        cuttingGroupRef.current.add(sMesh);

        if (splitOffset) {
          const sUpperMesh = sMesh.clone();
          sUpperMesh.position.add(splitOffset);
          cuttingGroupRef.current.add(sUpperMesh);
        }
      });
    }

    // 6. X-Ray Internal Line Helpers (Only if not already present in segments)
    if (xrayMode) {
      const hasAltitudeSegment = document.segments.some((s) => s.label === 'SO' || s.id.includes('SO'));
      if (!hasAltitudeSegment) {
        const apex = document.points.find((p) => p.name === 'S' || p.id === 'p_S');
        const center = document.points.find((p) => p.name === 'O' || p.id === 'p_O') || { coords: [0, 0, 0] };
        if (apex) {
          const soGeo = new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(...apex.coords),
            new THREE.Vector3(...center.coords),
          ]);
          const soMat = new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.2, gapSize: 0.1 });
          const soLine = new THREE.Line(soGeo, soMat);
          soLine.computeLineDistances();
          xrayGroup.add(soLine);
        }
      }
    }
    needsRenderRef.current = true;
  }, [
    document,
    visibleElementIds,
    selectedElementId,
    segmentStartPointId,
    unfoldFactor,
    explodeFactor,
    polyhedron,
    rootFaceId,
    cuttingPlane,
    crossSectionVertices,
    splitSeparation,
    showCuttingPlane,
    xrayMode,
    autoHiddenEdges,
  ]);

  // Screen-space Magnetic Point Finder (24px Snap Radius)
  const findNearestPointScreen = useCallback(
    (clientX: number, clientY: number): GeometryPoint | null => {
      const container = containerRef.current;
      const camera = cameraRef.current;
      if (!container || !camera) return null;

      const rect = container.getBoundingClientRect();
      const mouseX = clientX - rect.left;
      const mouseY = clientY - rect.top;
      const width = rect.width;
      const height = rect.height;

      let closestPoint: GeometryPoint | null = null;
      let closestDist = 24; // 24px magnetic snap radius

      const tempVec = new THREE.Vector3();
      document.points.forEach((pt) => {
        if (visibleElementIds && !visibleElementIds.has(pt.id)) return;
        tempVec.set(pt.coords[0], pt.coords[1], pt.coords[2]);
        tempVec.project(camera);
        if (tempVec.z >= 1) return; // Behind camera
        const sx = ((tempVec.x + 1) * width) / 2;
        const sy = ((-tempVec.y + 1) * height) / 2;
        const d = Math.hypot(mouseX - sx, mouseY - sy);
        if (d < closestDist) {
          closestDist = d;
          closestPoint = pt;
        }
      });

      return closestPoint;
    },
    [document.points, visibleElementIds]
  );

  // Cancel active 3D drawing on Escape
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setSegmentStartPointId(null);
        setPolygonDraftIds([]);
        if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
      } else if (e.key === 'Enter' && tool === 'polygon' && polygonDraftIds.length >= 3 && onAddPolygon) {
        onAddPolygon(polygonDraftIds);
        setPolygonDraftIds([]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tool, polygonDraftIds, onAddPolygon]);

  // Mouse Move: Zero-Re-Render Magnetic Snapping (Vertices, Exact Midpoints 1/2, Thirds 1/3, 2/3)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // Skip raycasting while dragging camera orbit!
    if (pointerDownCoordRef.current) return;

    const container = containerRef.current;
    const camera = cameraRef.current;
    if (!container || !camera) return;

    const rect = container.getBoundingClientRect();
    const mouse = new THREE.Vector2(
      ((e.clientX - rect.left) / rect.width) * 2 - 1,
      -((e.clientY - rect.top) / rect.height) * 2 + 1
    );

    // 1. Check Magnetic Point Snap
    const snapPt = findNearestPointScreen(e.clientX, e.clientY);
    hoveredPointRef.current = snapPt;

    let activeTargetCoords: [number, number, number] | null = null;

    if (snapPt) {
      activeTargetCoords = snapPt.coords;
      hoveredEdgeHitRef.current = null;
      if (hoverMarkerMeshRef.current) {
        hoverMarkerMeshRef.current.position.set(...snapPt.coords);
        (hoverMarkerMeshRef.current.material as THREE.MeshBasicMaterial).color.setHex(0xf59e0b);
        hoverMarkerMeshRef.current.visible = true;
      }
      if (edgeHintRef.current) edgeHintRef.current.style.display = 'none';
      if (statusTextRef.current) {
        statusTextRef.current.textContent = `Bắt điểm từ tính: Đỉnh ${snapPt.name} (Nhấp để nối hoặc chọn)`;
      }
    } else {
      // 2. Check Magnetic Edge Snap + Exact Ratio Snapping (1/2, 1/3, 2/3)
      const raycaster = new THREE.Raycaster();
      raycaster.params.Line = { threshold: 0.32 };
      raycaster.setFromCamera(mouse, camera);

      if (segmentsGroupRef.current.children.length > 0) {
        const lineHits = raycaster.intersectObjects(segmentsGroupRef.current.children, false);
        if (lineHits.length > 0) {
          const hit = lineHits[0];
          const edgeId = hit.object.userData?.id || 'edge';
          let coords: [number, number, number] = [
            Math.round(hit.point.x * 100) / 100,
            Math.round(hit.point.y * 100) / 100,
            Math.round(hit.point.z * 100) / 100,
          ];
          let ratioLabel = '';
          let snapColor = 0xf59e0b;

          const seg = document.segments.find((s) => s.id === edgeId);
          if (seg) {
            const p1 = document.points.find((p) => p.id === seg.startPointId);
            const p2 = document.points.find((p) => p.id === seg.endPointId);
            if (p1 && p2) {
              const vx = p2.coords[0] - p1.coords[0];
              const vy = p2.coords[1] - p1.coords[1];
              const vz = p2.coords[2] - p1.coords[2];
              const lenSq = vx * vx + vy * vy + vz * vz;
              if (lenSq > 0.0001) {
                const t = Math.max(
                  0,
                  Math.min(
                    1,
                    ((hit.point.x - p1.coords[0]) * vx +
                      (hit.point.y - p1.coords[1]) * vy +
                      (hit.point.z - p1.coords[2]) * vz) /
                      lenSq
                  )
                );
                let snappedT = t;
                if (tool === 'midpoint' || Math.abs(t - 0.5) < 0.09) {
                  snappedT = 0.5;
                  ratioLabel = `Trung điểm ${p1.name}${p2.name} (1/2)`;
                  snapColor = 0x10b981;
                } else if (Math.abs(t - 1 / 3) < 0.06) {
                  snappedT = 1 / 3;
                  ratioLabel = `Điểm chia 1/3 ${p1.name}${p2.name}`;
                  snapColor = 0x38bdf8;
                } else if (Math.abs(t - 2 / 3) < 0.06) {
                  snappedT = 2 / 3;
                  ratioLabel = `Điểm chia 2/3 ${p1.name}${p2.name}`;
                  snapColor = 0x38bdf8;
                }
                coords = [
                  Math.round((p1.coords[0] + vx * snappedT) * 100) / 100,
                  Math.round((p1.coords[1] + vy * snappedT) * 100) / 100,
                  Math.round((p1.coords[2] + vz * snappedT) * 100) / 100,
                ];
              }
            }
          }

          hoveredEdgeHitRef.current = { point: coords, edgeId, ratioLabel };
          activeTargetCoords = coords;

          if (hoverMarkerMeshRef.current) {
            hoverMarkerMeshRef.current.position.set(...coords);
            (hoverMarkerMeshRef.current.material as THREE.MeshBasicMaterial).color.setHex(snapColor);
            hoverMarkerMeshRef.current.visible = true;
          }
          if (edgeHintRef.current) {
            edgeHintRef.current.style.display = 'flex';
            const txtEl = edgeHintRef.current.querySelector('span');
            if (txtEl) {
              txtEl.textContent = ratioLabel
                ? `🎯 Bắt chuẩn ${ratioLabel} — Nhấp để đặt điểm`
                : 'Nhấp để đặt điểm phụ trên cạnh này';
            }
          }
          if (statusTextRef.current) {
            statusTextRef.current.textContent = ratioLabel
              ? `Bắt chuẩn ${ratioLabel}`
              : 'Bắt điểm cạnh: Nhấp để tạo điểm phụ trên cạnh';
          }
        } else {
          hoveredEdgeHitRef.current = null;
          if (hoverMarkerMeshRef.current) hoverMarkerMeshRef.current.visible = false;
          if (edgeHintRef.current) edgeHintRef.current.style.display = 'none';
        }
      } else {
        hoveredEdgeHitRef.current = null;
        if (hoverMarkerMeshRef.current) hoverMarkerMeshRef.current.visible = false;
        if (edgeHintRef.current) edgeHintRef.current.style.display = 'none';
      }
    }

    // 3. Update Live Rubberband Line if drawing segment
    if (segmentStartPointId && previewLineMeshRef.current) {
      const startPt = document.points.find((p) => p.id === segmentStartPointId);
      if (startPt) {
        let endV: THREE.Vector3;
        if (activeTargetCoords) {
          endV = new THREE.Vector3(...activeTargetCoords);
        } else {
          const raycaster = new THREE.Raycaster();
          raycaster.setFromCamera(mouse, camera);
          const drawPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -startPt.coords[1]);
          const target = new THREE.Vector3();
          if (raycaster.ray.intersectPlane(drawPlane, target)) {
            endV = target;
          } else {
            endV = new THREE.Vector3(...startPt.coords);
          }
        }

        const pts = [new THREE.Vector3(...startPt.coords), endV];
        previewLineMeshRef.current.geometry.setFromPoints(pts);
        previewLineMeshRef.current.computeLineDistances();
        previewLineMeshRef.current.visible = true;
      }
    }
  };

  // Pointer Down: Record coordinates for clean click detection
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerDownCoordRef.current = { x: e.clientX, y: e.clientY, time: Date.now() };
  };

  // Pointer Up: Smart CAD Interactive Click (Only triggers if user didn't drag to orbit!)
  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const down = pointerDownCoordRef.current;
    pointerDownCoordRef.current = null;
    if (!down) return;

    const dist = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const duration = Date.now() - down.time;
    // If user dragged more than 6px or held longer than 600ms, it was an orbit drag, NOT a click!
    if (dist > 6 || duration > 600) return;

    const nextPointName = (preferred: string[]) => {
      const existing = new Set(document.points.map((p) => p.name));
      for (const ch of preferred) {
        if (!existing.has(ch)) return ch;
      }
      return `P${document.points.length + 1}`;
    };

    // 1. Magnetic Point Click (Connect / Midpoint / Polygon / Perpendicular / Select)
    const snapPt = findNearestPointScreen(e.clientX, e.clientY);
    if (snapPt) {
      if (tool === 'polygon') {
        if (polygonDraftIds.length >= 3 && polygonDraftIds[0] === snapPt.id) {
          if (onAddPolygon) onAddPolygon(polygonDraftIds);
          setPolygonDraftIds([]);
        } else if (!polygonDraftIds.includes(snapPt.id)) {
          setPolygonDraftIds((prev) => [...prev, snapPt.id]);
        }
        return;
      }

      if (tool === 'midpoint') {
        if (!segmentStartPointId) {
          setSegmentStartPointId(snapPt.id);
        } else if (segmentStartPointId !== snapPt.id) {
          const pA = document.points.find((p) => p.id === segmentStartPointId);
          if (pA) {
            const midCoords: [number, number, number] = [
              Math.round(((pA.coords[0] + snapPt.coords[0]) / 2) * 100) / 100,
              Math.round(((pA.coords[1] + snapPt.coords[1]) / 2) * 100) / 100,
              Math.round(((pA.coords[2] + snapPt.coords[2]) / 2) * 100) / 100,
            ];
            const name = nextPointName(['M', 'N', 'I', 'K', 'E', 'F', 'P', 'Q']);
            onAddPoint({ id: `pt_${name}_${Date.now()}`, name, coords: midCoords, color: '#10b981', size: 0.11 });
          }
          setSegmentStartPointId(null);
          if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
        }
        return;
      }

      if (tool === 'perpendicular') {
        setSegmentStartPointId(snapPt.id);
        return;
      }

      if (tool === 'segment' || tool === 'pen' || segmentStartPointId !== null) {
        if (!segmentStartPointId) {
          setSegmentStartPointId(snapPt.id);
        } else {
          if (segmentStartPointId !== snapPt.id) {
            onAddSegment(segmentStartPointId, snapPt.id);
          }
          setSegmentStartPointId(null);
          if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
        }
        return;
      }

      onSelectElement(snapPt.id, 'point');
      return;
    }

    // 2. Magnetic Edge Click: Automatically create Auxiliary / Midpoint M and connect!
    const edgeHit = hoveredEdgeHitRef.current;
    if (edgeHit) {
      const assignedName = nextPointName(['M', 'N', 'P', 'Q', 'K', 'H', 'E', 'F']);
      const newPointId = `pt_${assignedName}_${Date.now()}`;
      const newPoint: GeometryPoint = {
        id: newPointId,
        name: assignedName,
        coords: edgeHit.point,
        color: edgeHit.ratioLabel?.includes('Trung điểm') ? '#10b981' : '#f59e0b',
        size: 0.11,
      };

      onAddPoint(newPoint);

      if (tool === 'polygon') {
        setPolygonDraftIds((prev) => [...prev, newPointId]);
        return;
      }

      if (segmentStartPointId && segmentStartPointId !== newPointId) {
        onAddSegment(segmentStartPointId, newPointId);
        setSegmentStartPointId(null);
        if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
      } else if (tool === 'segment' || tool === 'pen') {
        setSegmentStartPointId(newPointId);
      }
      return;
    }

    // 3. Perpendicular Drop Tool: Click a 3D Face to drop SH ⊥ (Face)
    if (tool === 'perpendicular' && segmentStartPointId && polygonsGroupRef.current.children.length > 0) {
      const container = containerRef.current;
      const camera = cameraRef.current;
      if (container && camera) {
        const rect = container.getBoundingClientRect();
        const mouse = new THREE.Vector2(
          ((e.clientX - rect.left) / rect.width) * 2 - 1,
          -((e.clientY - rect.top) / rect.height) * 2 + 1
        );
        const raycaster = new THREE.Raycaster();
        raycaster.setFromCamera(mouse, camera);
        const polyMeshes = polygonsGroupRef.current.children.filter(
          (o) => o instanceof THREE.Mesh && o.userData?.type === 'polygon'
        );
        const hits = raycaster.intersectObjects(polyMeshes, false);
        const srcPt = document.points.find((p) => p.id === segmentStartPointId);
        if (hits.length > 0 && srcPt) {
          const hitFaceId = hits[0].object.userData?.id;
          const polyDoc = document.polygons.find((pl) => pl.id === hitFaceId);
          if (polyDoc && polyDoc.vertexIds.length >= 3) {
            const pts3 = polyDoc.vertexIds
              .map((vid) => document.points.find((p) => p.id === vid))
              .filter(Boolean) as GeometryPoint[];
            if (pts3.length >= 3) {
              const p0 = new Point3D('p0', 'p0', ...pts3[0].coords);
              const p1 = new Point3D('p1', 'p1', ...pts3[1].coords);
              const p2 = new Point3D('p2', 'p2', ...pts3[2].coords);
              const plane = Plane3D.fromThreePoints(p0, p1, p2, 'perp_plane', 'Plane');
              const srcP3 = new Point3D(srcPt.id, srcPt.name, ...srcPt.coords);
              const proj = plane.projectPoint(srcP3);
              const hName = nextPointName(['H', 'O', 'K', 'I']);
              const hId = `pt_${hName}_${Date.now()}`;
              onAddPoint({
                id: hId,
                name: hName,
                coords: [
                  Math.round(proj.x * 100) / 100,
                  Math.round(proj.y * 100) / 100,
                  Math.round(proj.z * 100) / 100,
                ],
                color: '#ef4444',
                size: 0.11,
              });
              onAddSegment(srcPt.id, hId, true, '#ef4444');
              setSegmentStartPointId(null);
              if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
              return;
            }
          }
        }
      }
    }

    // 4. Raycast onto 3D Faces FIRST, then Ground Grid if in 'point' tool mode
    if (tool === 'point') {
      const container = containerRef.current;
      const camera = cameraRef.current;
      if (!container || !camera) return;

      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const polyMeshes = polygonsGroupRef.current.children.filter(
        (o) => o instanceof THREE.Mesh && o.userData?.type === 'polygon'
      );
      const faceHits = polyMeshes.length > 0 ? raycaster.intersectObjects(polyMeshes, false) : [];

      if (faceHits.length > 0) {
        const pt = faceHits[0].point;
        const assignedName = nextPointName(Array.from('MNPIKHEFGABCD'));
        onAddPoint({
          id: `p_${Date.now()}`,
          name: assignedName,
          coords: [Math.round(pt.x * 100) / 100, Math.round(pt.y * 100) / 100, Math.round(pt.z * 100) / 100],
          color: '#3b82f6',
          size: 0.11,
        });
        return;
      }

      const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
      const targetVec = new THREE.Vector3();
      const intersection = raycaster.ray.intersectPlane(groundPlane, targetVec);

      if (intersection) {
        const snapX = Math.round(intersection.x * 2) / 2;
        const snapZ = Math.round(intersection.z * 2) / 2;
        const assignedName = nextPointName(Array.from('ABCDEFGHIJKLMNOPQRSTUVWXYZ'));

        onAddPoint({
          id: `p_${Date.now()}`,
          name: assignedName,
          coords: [snapX, 0, snapZ],
          color: '#3b82f6',
          size: 0.11,
        });
      }
      return;
    }

    // 5. Raycast on Solid Faces (Select mode)
    if (tool === 'select' && polygonsGroupRef.current.children.length > 0) {
      const container = containerRef.current;
      const camera = cameraRef.current;
      if (!container || !camera) return;

      const rect = container.getBoundingClientRect();
      const mouse = new THREE.Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      const raycaster = new THREE.Raycaster();
      raycaster.setFromCamera(mouse, camera);

      const polyMeshes = polygonsGroupRef.current.children.filter(
        (o) => o instanceof THREE.Mesh && o.userData?.type === 'polygon'
      );
      const polyIntersects = raycaster.intersectObjects(polyMeshes, false);
      if (polyIntersects.length > 0) {
        const clickedMesh = polyIntersects[0].object as THREE.Mesh;
        if (clickedMesh.userData?.id) {
          onSelectElement(clickedMesh.userData.id, 'face');
          return;
        }
      }
    }

    // Clicked in empty space -> Deselect or Cancel start point
    if (segmentStartPointId) {
      setSegmentStartPointId(null);
      if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
    } else if (tool === 'select') {
      onSelectElement(null);
    }
  };

  const startPtObj = segmentStartPointId ? document.points.find((p) => p.id === segmentStartPointId) : null;

  return (
    <div className="relative w-full h-full select-none overflow-hidden bg-slate-950">
      {/* 3D WebGL Canvas Viewport */}
      <div
        ref={containerRef}
        onPointerMove={handlePointerMove}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerUp}
        onDoubleClick={() => {
          if (tool === 'polygon' && polygonDraftIds.length >= 3 && onAddPolygon) {
            onAddPolygon(polygonDraftIds);
            setPolygonDraftIds([]);
          }
        }}
        className={`w-full h-full ${
          segmentStartPointId || tool === 'point' || tool === 'midpoint' || tool === 'polygon' || tool === 'perpendicular'
            ? 'cursor-crosshair'
            : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {/* Floating CAD Guidance Ribbon (When drawing segment, perpendicular, or polygon) */}
      {(segmentStartPointId || (tool === 'polygon' && polygonDraftIds.length > 0)) && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 backdrop-blur-md border border-amber-500/80 text-white px-4 py-2 rounded-2xl shadow-2xl flex items-center space-x-3 text-xs animate-in slide-in-from-top-2">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping shrink-0" />
          <span>
            {tool === 'polygon' && polygonDraftIds.length > 0 ? (
              <>
                Đang dựng mặt phẳng/thiết diện ({polygonDraftIds.length} đỉnh): Nhấp đỉnh tiếp theo hoặc nhấp đúp / Enter để tạo mặt!
              </>
            ) : tool === 'perpendicular' ? (
              <>
                Hạ đường cao từ <strong className="text-rose-400 font-bold">{startPtObj?.name}</strong>: Nhấp vào một mặt phẳng bất kỳ để hạ vuông góc!
              </>
            ) : (
              <>
                Đang nối từ đỉnh <strong className="text-amber-400 font-bold">{startPtObj?.name || 'đã chọn'}</strong>: Nhấp đỉnh tiếp theo hoặc cạnh bất kỳ!
              </>
            )}
          </span>
          {tool === 'polygon' && polygonDraftIds.length >= 3 && onAddPolygon && (
            <button
              onClick={() => {
                onAddPolygon(polygonDraftIds);
                setPolygonDraftIds([]);
              }}
              className="px-2.5 py-0.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors"
            >
              Tạo Mặt
            </button>
          )}
          <button
            onClick={() => {
              setSegmentStartPointId(null);
              setPolygonDraftIds([]);
              if (previewLineMeshRef.current) previewLineMeshRef.current.visible = false;
            }}
            className="px-2.5 py-0.5 rounded-lg bg-rose-600/90 hover:bg-rose-500 text-white font-bold text-[11px] transition-colors ml-2"
          >
            Hủy (Esc)
          </button>
        </div>
      )}

      {/* Zero-Re-Render Edge Hover Hint Bubble */}
      <div
        ref={edgeHintRef}
        style={{ display: 'none' }}
        className="absolute bottom-16 left-1/2 -translate-x-1/2 z-30 bg-slate-900/90 text-amber-300 border border-amber-500/40 px-3 py-1 rounded-xl text-xs font-semibold shadow-lg backdrop-blur-md items-center space-x-1.5 pointer-events-none"
      >
        <Dot className="w-4 h-4 text-emerald-400 animate-pulse" />
        <span>Nhấp để đặt điểm phụ trên cạnh này</span>
      </div>

      {/* 2D Projected Rigid Labels (Direct GPU Transform, Zero Drift, Zero Lag) */}
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {document.points.map((pt) => {
          const isSelected = selectedElementId === pt.id;
          const isStartPoint = segmentStartPointId === pt.id || polygonDraftIds.includes(pt.id);

          return (
            <div
              key={pt.id}
              id={`proj-3d-lbl-${pt.id}`}
              className={`absolute font-bold text-xs px-2 py-0.5 rounded-md shadow-lg pointer-events-none select-none transition-none will-change-transform ${
                isStartPoint || isSelected
                  ? 'ring-2 ring-amber-400 bg-amber-500 text-white font-extrabold z-30 scale-110 shadow-amber-500/50'
                  : 'bg-slate-900/85 text-slate-100 border border-slate-700/80 z-10'
              }`}
              style={{
                display: 'none',
                transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
                color: isStartPoint || isSelected ? '#ffffff' : pt.color || '#38bdf8',
              }}
            >
              {pt.name}
            </div>
          );
        })}

        {/* Unfolded Face Vertices Labels */}
        {unfoldFactor > 0 &&
          polyhedron &&
          polyhedron.computeUnfoldedFaces(rootFaceId, unfoldFactor).flatMap((uf) =>
            uf.vertices.map((v) => (
              <div
                key={`unfold-${v.id}`}
                id={`proj-3d-unfold-lbl-${v.id}`}
                className="absolute font-bold text-xs px-1.5 py-0.5 rounded shadow-lg pointer-events-none select-none bg-slate-900/90 text-primary-400 border border-primary-500/60 z-10 will-change-transform transition-none"
                style={{
                  display: 'none',
                  transform: 'translate3d(0px, 0px, 0) translate(-50%, -100%)',
                }}
              >
                {v.label}
              </div>
            ))
          )}
      </div>

      {/* Bottom Information Status Bar */}
      <div className="absolute bottom-3 left-4 bg-slate-900/90 backdrop-blur-md border border-slate-700/60 rounded-xl px-3 py-1.5 text-xs text-slate-300 flex items-center space-x-2.5 shadow-md select-none">
        <span className="w-2 h-2 rounded-full bg-primary-500 animate-pulse" />
        <span ref={statusTextRef} className="font-medium text-slate-200">
          {tool === 'midpoint'
            ? 'Trung điểm 3D: Nhấp vào cạnh bất kỳ (hoặc 2 đỉnh) để dựng trung điểm M tức thì'
            : tool === 'perpendicular'
            ? 'Hạ đường vuông góc: Nhấp 1 đỉnh rồi nhấp mặt phẳng đáy để dựng đường cao SH'
            : tool === 'polygon'
            ? 'Dựng Mặt phẳng / Thiết diện 3D: Nhấp chọn 3+ đỉnh rồi bấm Enter hoặc Tạo Mặt'
            : tool === 'point'
            ? 'Đặt điểm 3D: Nhấp lên mặt khối, cạnh khối (tự bắt 1/2, 1/3) hoặc lưới đáy'
            : tool === 'segment' || tool === 'pen'
            ? 'Bút nối 3D: Nhấp 2 đỉnh hoặc cạnh bất kỳ để nối đoạn thẳng'
            : 'Xoay 3D: Kéo để xoay 360°, cuộn để thu phóng, nhấp đỉnh để nối trực tiếp'}
        </span>
      </div>
    </div>
  );
};