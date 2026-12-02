import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { MathExpression } from '@ch-edtech/geometry-core';
import { Globe, Grid } from 'lucide-react';

export interface Surface3DPreset {
  name: string;
  expression: string;
  xRange: [number, number];
  yRange: [number, number];
}

const PRESETS_3D: Surface3DPreset[] = [
  {
    name: 'Mặt yên ngựa (Hyperbolic Paraboloid)',
    expression: '(x^2 - y^2) / 3',
    xRange: [-3, 3],
    yRange: [-3, 3],
  },
  {
    name: 'Sóng tròn lan tỏa (Ripple)',
    expression: 'sin(sqrt(x^2 + y^2) * 2) * 1.5',
    xRange: [-4, 4],
    yRange: [-4, 4],
  },
  {
    name: 'Paraboloid tròn xoay',
    expression: '(x^2 + y^2) / 4',
    xRange: [-3, 3],
    yRange: [-3, 3],
  },
  {
    name: 'Mặt nón (Cone)',
    expression: 'sqrt(x^2 + y^2)',
    xRange: [-3, 3],
    yRange: [-3, 3],
  },
  {
    name: 'Mặt phẳng nghiêng',
    expression: '0.5 * x - 0.4 * y + 1',
    xRange: [-3, 3],
    yRange: [-3, 3],
  },
];

export const GraphingCanvas3D: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [expressionStr, setExpressionStr] = useState<string>('(x^2 - y^2) / 3');
  const [wireframe, setWireframe] = useState<boolean>(true);
  const resolution = 45; // 45x45 grid samples

  const sceneRef = useRef<THREE.Scene | null>(null);
  const meshRef = useRef<THREE.Mesh | null>(null);
  const wireframeMeshRef = useRef<THREE.LineSegments | null>(null);

  // Initialize Three.js Scene, Camera, OrbitControls
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const width = container.clientWidth;
    const height = container.clientHeight;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0a0f1d);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.set(8, 7, 10);
    camera.lookAt(0, 0, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.05;
    controls.target.set(0, 0, 0);

    // Coordinate Grid & Axes
    const grid = new THREE.GridHelper(10, 10, 0x38bdf8, 0x1e293b);
    grid.position.y = 0;
    scene.add(grid);

    const axes = new THREE.AxesHelper(4);
    scene.add(axes);

    // Lights
    const ambientLight = new THREE.AmbientLight(0xffffff, 0.7);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight1.position.set(10, 20, 10);
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight(0x38bdf8, 0.4);
    dirLight2.position.set(-10, -10, -10);
    scene.add(dirLight2);

    let frameId: number;
    const animate = () => {
      frameId = requestAnimationFrame(animate);
      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth;
      const h = container.clientHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('resize', handleResize);
      renderer.dispose();
      controls.dispose();
    };
  }, []);

  // Update Surface Mesh whenever expression or resolution changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    if (meshRef.current) scene.remove(meshRef.current);
    if (wireframeMeshRef.current) scene.remove(wireframeMeshRef.current);

    const mathExpr = new MathExpression(expressionStr);
    const N = resolution;
    const xMin = -3;
    const xMax = 3;
    const yMin = -3;
    const yMax = 3;

    const vertices: number[] = [];
    const colors: number[] = [];
    const indices: number[] = [];

    let minZ = Infinity;
    let maxZ = -Infinity;

    // Generate grid vertices
    const zGrid: number[][] = [];
    for (let i = 0; i <= N; i++) {
      zGrid[i] = [];
      const x = xMin + (i / N) * (xMax - xMin);
      for (let j = 0; j <= N; j++) {
        const y = yMin + (j / N) * (yMax - yMin);
        let z = mathExpr.evaluate({ x, y });
        if (isNaN(z) || !isFinite(z)) z = 0;
        z = Math.max(-10, Math.min(10, z)); // Clamp extreme values

        zGrid[i][j] = z;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
    }

    const zSpan = Math.max(0.1, maxZ - minZ);

    for (let i = 0; i <= N; i++) {
      const x = xMin + (i / N) * (xMax - xMin);
      for (let j = 0; j <= N; j++) {
        const y = yMin + (j / N) * (yMax - yMin);
        const z = zGrid[i][j];

        // Three.js: x is right, y is up (represents z in math), z is forward (represents y in math)
        vertices.push(x, z, y);

        // Height color gradient: Cyan -> Blue -> Purple -> Rose
        const t = (z - minZ) / zSpan;
        const color = new THREE.Color().setHSL(0.55 - t * 0.5, 0.9, 0.55);
        colors.push(color.r, color.g, color.b);
      }
    }

    // Indices for triangles
    for (let i = 0; i < N; i++) {
      for (let j = 0; j < N; j++) {
        const a = i * (N + 1) + j;
        const b = (i + 1) * (N + 1) + j;
        const c = (i + 1) * (N + 1) + (j + 1);
        const d = i * (N + 1) + (j + 1);

        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setIndex(indices);
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.computeVertexNormals();

    const material = new THREE.MeshStandardMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      roughness: 0.3,
      metalness: 0.2,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);
    meshRef.current = mesh;

    // Optional Wireframe helper
    if (wireframe) {
      const wireframeGeo = new THREE.WireframeGeometry(geometry);
      const wireframeMat = new THREE.LineBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.15,
      });
      const wireMesh = new THREE.LineSegments(wireframeGeo, wireframeMat);
      scene.add(wireMesh);
      wireframeMeshRef.current = wireMesh;
    }
  }, [expressionStr, wireframe, resolution]);

  return (
    <div className="relative w-full h-full bg-slate-950 overflow-hidden font-sans">
      {/* 3D WebGL Canvas */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Floating Control Bar */}
      <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2.5 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 p-2 rounded-lg shadow-xs text-xs z-10 transition-colors">
        <div className="flex items-center space-x-2 flex-1 max-w-md">
          <div className="flex items-center space-x-1.5 text-primary-600 dark:text-primary-400 font-bold shrink-0">
            <Globe className="w-4 h-4" />
            <span>z = f(x, y) =</span>
          </div>
          <input
            type="text"
            value={expressionStr}
            onChange={(e) => setExpressionStr(e.target.value)}
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1 font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500"
            placeholder="(x^2 - y^2) / 3"
          />
        </div>

        <div className="flex items-center space-x-2">
          {/* Preset Selector */}
          <select
            onChange={(e) => {
              const preset = PRESETS_3D.find((p) => p.name === e.target.value);
              if (preset) setExpressionStr(preset.expression);
            }}
            className="bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md px-2 py-1 text-slate-700 dark:text-slate-300 text-xs font-medium focus:outline-none"
          >
            {PRESETS_3D.map((p) => (
              <option key={p.name} value={p.name}>
                {p.name}
              </option>
            ))}
          </select>

          {/* Wireframe toggle */}
          <button
            onClick={() => setWireframe(!wireframe)}
            className={`px-2.5 py-1 rounded-md text-xs font-medium border flex items-center space-x-1 transition-colors ${
              wireframe
                ? 'bg-primary-50 dark:bg-primary-950/60 border-primary-200 dark:border-primary-800 text-primary-600 dark:text-primary-400'
                : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            <span>Lưới khung</span>
          </button>
        </div>
      </div>

      {/* Camera hint */}
      <div className="absolute bottom-3 left-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-md px-3 py-1.5 text-caption text-slate-600 dark:text-slate-400 shadow-xs">
        Kéo chuột trái để xoay mặt cong 3D &bull; Cuộn chuột để phóng to / thu nhỏ
      </div>
    </div>
  );
};
