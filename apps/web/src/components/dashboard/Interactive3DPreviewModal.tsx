// ==============================================================================
// CH EdTech — Interactive 3D Model Preview Modal
// Reusable Three.js interactive preview dialog for Teacher & Student Dashboards.
// Clean, packaged, highly optimized with WebGL hardware acceleration.
// ==============================================================================

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { X, RotateCw, Layers, Compass, ExternalLink } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export interface Model3DDef {
  id: string;
  title: string;
  category: string;
  description: string;
  workspacePresetKey?: string;
  mathFormula?: string;
}

interface Interactive3DPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  model: Model3DDef | null;
}

export const Interactive3DPreviewModal: React.FC<Interactive3DPreviewModalProps> = ({
  isOpen,
  onClose,
  model,
}) => {
  const navigate = useNavigate();
  const mountRef = useRef<HTMLDivElement>(null);
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(true);

  const sceneRef = useRef<THREE.Scene | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const groupRef = useRef<THREE.Group | null>(null);
  const reqAnimRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen || !model || !mountRef.current) return;

    const container = mountRef.current;
    const width = container.clientWidth || 500;
    const height = container.clientHeight || 360;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100);
    camera.position.set(4, 3, 5);
    camera.lookAt(0, 0, 0);

    // 2. WebGL Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    rendererRef.current = renderer;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    // 3. Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x38bdf8, 1.2);
    dirLight.position.set(5, 8, 5);
    scene.add(dirLight);

    const pointLight = new THREE.PointLight(0x818cf8, 1, 15);
    pointLight.position.set(-4, -2, -4);
    scene.add(pointLight);

    // 4. Subtle CAD grid
    const grid = new THREE.GridHelper(8, 8, 0x3b82f6, 0x1e293b);
    grid.position.y = -1.2;
    scene.add(grid);

    // 5. Build geometry group based on model ID
    const rootGroup = new THREE.Group();
    groupRef.current = rootGroup;
    scene.add(rootGroup);

    buildModelGeometry(rootGroup, model.id, wireframe);

    // 6. Mouse Orbit Interaction
    let isDragging = false;
    let prevMouse = { x: 0, y: 0 };

    const handleMouseDown = (e: MouseEvent) => {
      isDragging = true;
      prevMouse = { x: e.clientX, y: e.clientY };
    };

    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging || !groupRef.current) return;
      const dx = e.clientX - prevMouse.x;
      const dy = e.clientY - prevMouse.y;
      groupRef.current.rotation.y += dx * 0.01;
      groupRef.current.rotation.x += dy * 0.01;
      prevMouse = { x: e.clientX, y: e.clientY };
    };

    const handleMouseUp = () => {
      isDragging = false;
    };

    const dom = renderer.domElement;
    dom.addEventListener('mousedown', handleMouseDown);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);

    // 7. Animation Loop
    const animate = () => {
      if (autoRotate && rootGroup && !isDragging) {
        rootGroup.rotation.y += 0.008;
      }
      renderer.render(scene, camera);
      reqAnimRef.current = requestAnimationFrame(animate);
    };
    animate();

    return () => {
      if (reqAnimRef.current) cancelAnimationFrame(reqAnimRef.current);
      dom.removeEventListener('mousedown', handleMouseDown);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      renderer.dispose();
      container.innerHTML = '';
    };
  }, [isOpen, model, wireframe, autoRotate]);

  if (!isOpen || !model) return null;

  const handleOpenInWorkspace = () => {
    onClose();
    if (model.workspacePresetKey) {
      navigate(`/workspace?mode=geometry-3d&preset=${model.workspacePresetKey}`);
    } else {
      navigate('/workspace?mode=geometry-3d');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-primary-600/10 border border-primary-500/20 text-primary-500 flex items-center justify-center">
              <Compass className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h3 className="text-base font-bold text-slate-900 dark:text-white">
                  {model.title}
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-primary-100 dark:bg-primary-950/80 text-primary-600 dark:text-primary-400 font-semibold">
                  {model.category}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Mô hình giải tích Three.js &bull; Kéo chuột để xoay 360°
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3D WebGL Canvas Area */}
        <div className="relative w-full h-80 bg-slate-950 overflow-hidden cursor-grab active:cursor-grabbing">
          <div ref={mountRef} className="w-full h-full" />

          {/* Canvas Floating Controls */}
          <div className="absolute bottom-3 left-3 flex items-center space-x-2 bg-slate-900/80 backdrop-blur-md border border-slate-800 px-3 py-1.5 rounded-xl text-xs text-slate-300">
            <button
              onClick={() => setAutoRotate(!autoRotate)}
              className={`flex items-center space-x-1.5 px-2 py-1 rounded-lg transition-colors ${
                autoRotate ? 'bg-primary-600 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <RotateCw className="w-3.5 h-3.5" />
              <span>Tự Xoay</span>
            </button>

            <button
              onClick={() => setWireframe(!wireframe)}
              className={`flex items-center space-x-1.5 px-2 py-1 rounded-lg transition-colors ${
                wireframe ? 'bg-indigo-600 text-white' : 'hover:bg-slate-800 text-slate-400'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Khung Dây</span>
            </button>
          </div>

          {model.mathFormula && (
            <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-md border border-slate-700 px-3 py-1.5 rounded-xl text-xs font-mono text-sky-400 shadow-lg">
              {model.mathFormula}
            </div>
          )}
        </div>

        {/* Footer info & CTA */}
        <div className="p-5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md">
            {model.description}
          </p>

          <div className="flex items-center space-x-2.5 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="flex-1 sm:flex-none px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Đóng
            </button>

            <button
              onClick={handleOpenInWorkspace}
              className="flex-1 sm:flex-none px-5 py-2 text-xs font-semibold bg-primary-600 hover:bg-primary-500 text-white rounded-xl shadow-lg shadow-primary-900/20 flex items-center justify-center space-x-1.5 transition-all hover:-translate-y-0.5"
            >
              <span>Mở Trong Không Gian 3D</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Helper: Procedural 3D solid construction with Three.js
function buildModelGeometry(group: THREE.Group, modelId: string, isWireframe: boolean) {
  const primaryMaterial = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.2,
    metalness: 0.1,
    transparent: true,
    opacity: 0.8,
    wireframe: isWireframe,
    side: THREE.DoubleSide,
  });

  const lineMaterial = new THREE.LineBasicMaterial({ color: 0xffffff, linewidth: 2 });

  if (modelId === 'plane_p' || modelId === 'plane_projected') {
    // 1. Plane (P) as parallelogram mesh
    const planeGeo = new THREE.BufferGeometry();
    const planeVerts = new Float32Array([
      -2.2, 0, -1.2,
      2.2, 0, -1.2,
      1.4, 0, 1.2,

      -2.2, 0, -1.2,
      1.4, 0, 1.2,
      -3.0, 0, 1.2,
    ]);
    planeGeo.setAttribute('position', new THREE.BufferAttribute(planeVerts, 3));
    planeGeo.computeVertexNormals();

    const planeMat = new THREE.MeshStandardMaterial({
      color: 0x0284c7,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      wireframe: isWireframe,
    });
    group.add(new THREE.Mesh(planeGeo, planeMat));

    // Plane outline wireframe
    const outlineGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.2, 0, -1.2),
      new THREE.Vector3(2.2, 0, -1.2),
      new THREE.Vector3(1.4, 0, 1.2),
      new THREE.Vector3(-3.0, 0, 1.2),
      new THREE.Vector3(-2.2, 0, -1.2),
    ]);
    group.add(new THREE.Line(outlineGeo, new THREE.LineBasicMaterial({ color: 0x38bdf8 })));

    // Slanted line a (from high above to below plane)
    const lineAPts = [new THREE.Vector3(-1.0, 2.2, -0.2), new THREE.Vector3(0.5, 0, 0.2)];
    const lineAGeo = new THREE.BufferGeometry().setFromPoints(lineAPts);
    group.add(new THREE.Line(lineAGeo, new THREE.LineBasicMaterial({ color: 0xf59e0b, linewidth: 3 })));

    // Slanted line a piercing below (dashed style)
    const lineABelowPts = [new THREE.Vector3(0.5, 0, 0.2), new THREE.Vector3(1.8, -1.8, 0.6)];
    const lineABelowGeo = new THREE.BufferGeometry().setFromPoints(lineABelowPts);
    group.add(new THREE.Line(lineABelowGeo, new THREE.LineDashedMaterial({ color: 0xf59e0b, dashSize: 0.2, gapSize: 0.1 })));

    // Perpendicular height MH from M(-1.0, 2.2, -0.2) to H(-1.0, 0, -0.2)
    const mhGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-1.0, 2.2, -0.2),
      new THREE.Vector3(-1.0, 0, -0.2),
    ]);
    group.add(new THREE.Line(mhGeo, new THREE.LineBasicMaterial({ color: 0x10b981, linewidth: 2 })));

    // Projection line a' on plane (P) connecting H and intersection point
    const projGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(-2.0, 0, -0.4),
      new THREE.Vector3(1.0, 0, 0.3),
    ]);
    group.add(new THREE.Line(projGeo, new THREE.LineBasicMaterial({ color: 0xa855f7, linewidth: 2 })));

  } else if (modelId === 'prism_triangular') {
    // Triangular prism
    const prismGeo = new THREE.CylinderGeometry(1.5, 1.5, 2.5, 3);
    const prismMesh = new THREE.Mesh(prismGeo, primaryMaterial);
    group.add(prismMesh);

    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(prismGeo), lineMaterial);
    group.add(wire);

  } else if (modelId === 'tetrahedron') {
    // Regular Tetrahedron
    const tetraGeo = new THREE.TetrahedronGeometry(1.8);
    const tetraMesh = new THREE.Mesh(tetraGeo, primaryMaterial);
    group.add(tetraMesh);

    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(tetraGeo), lineMaterial);
    group.add(wire);

  } else if (modelId === 'sphere_round') {
    // Sphere
    const sphereGeo = new THREE.SphereGeometry(1.5, 24, 24);
    const sphereMesh = new THREE.Mesh(sphereGeo, primaryMaterial);
    group.add(sphereMesh);

    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(sphereGeo), lineMaterial);
    group.add(wire);

  } else if (modelId === 'cone_cylinder') {
    // Cylinder / Cone combo
    const coneGeo = new THREE.ConeGeometry(1.4, 2.4, 24);
    const coneMesh = new THREE.Mesh(coneGeo, primaryMaterial);
    group.add(coneMesh);

    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(coneGeo), lineMaterial);
    group.add(wire);

  } else {
    // Default: S.ABCD Regular Pyramid
    const pyrGeo = new THREE.ConeGeometry(1.8, 2.4, 4);
    pyrGeo.rotateY(Math.PI / 4);
    const pyrMesh = new THREE.Mesh(pyrGeo, primaryMaterial);
    group.add(pyrMesh);

    const wire = new THREE.LineSegments(new THREE.EdgesGeometry(pyrGeo), lineMaterial);
    group.add(wire);

    // Height SO
    const soGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 1.2, 0),
      new THREE.Vector3(0, -1.2, 0),
    ]);
    group.add(new THREE.Line(soGeo, new THREE.LineBasicMaterial({ color: 0x10b981 })));
  }
}
