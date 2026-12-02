import React, { useRef, useState, useEffect, useCallback, useMemo } from 'react';
import { MathExpression, CalculusEngine, ValueTableRow } from '@ch-edtech/geometry-core';
import { useThemeStore } from '../../store/themeStore';
import {
  Plus,
  Trash2,
  Eye,
  EyeOff,
  Table as TableIcon,
  Activity,
  Sliders,
  Play,
  CheckCircle,
} from 'lucide-react';

export interface GraphFunction {
  id: string;
  name: string; // e.g., 'f(x)'
  expression: string; // e.g., 'a * x^2 + b * x + c'
  color: string;
  visible: boolean;
  showDerivative?: boolean;
  showTangent?: boolean;
  tangentX?: number;
  showIntegral?: boolean;
  integralRange?: [number, number];
  inequality?: 'none' | 'gte' | 'lte'; // y >= f(x) or y <= f(x)
}

export interface ParameterSlider {
  name: string; // e.g., 'a'
  min: number;
  max: number;
  step: number;
  value: number;
  isPlaying?: boolean;
}

export const GraphingCanvas2D: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  // Coordinate system state (Pan & Zoom)
  const [origin, setOrigin] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [scale, setScale] = useState<number>(45); // 45 pixels per 1 unit
  const isPanningRef = useRef(false);
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const [cursorCoord, setCursorCoord] = useState<{ x: number; y: number } | null>(null);

  // Parameter Sliders
  const [sliders, setSliders] = useState<ParameterSlider[]>([
    { name: 'a', min: -5, max: 5, step: 0.1, value: 1 },
    { name: 'b', min: -5, max: 5, step: 0.1, value: -2 },
    { name: 'c', min: -5, max: 5, step: 0.1, value: -1 },
  ]);

  // List of Functions
  const [functions, setFunctions] = useState<GraphFunction[]>([
    {
      id: 'fn_1',
      name: 'f(x)',
      expression: 'a * x^2 + b * x + c',
      color: '#38bdf8',
      visible: true,
      showTangent: true,
      tangentX: 1,
      showIntegral: false,
      integralRange: [-1, 2],
    },
    {
      id: 'fn_2',
      name: 'g(x)',
      expression: '2 * sin(x)',
      color: '#f43f5e',
      visible: true,
      showDerivative: false,
    },
  ]);

  const [activeFnId, setActiveFnId] = useState<string>('fn_1');
  const [showTableModal, setShowTableModal] = useState(false);
  const [tableRange, setTableRange] = useState<{ min: number; max: number; step: number }>({
    min: -4,
    max: 4,
    step: 0.5,
  });
  const [graphToast, setGraphToast] = useState<string | null>(null);

  // Center coordinate origin on mount & handle container resize
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !canvas.parentElement) return;

    const updateSize = () => {
      const width = canvas.parentElement?.clientWidth || canvas.clientWidth || 800;
      const height = canvas.parentElement?.clientHeight || canvas.clientHeight || 600;
      setOrigin((prev) => {
        if (prev.x === 0 && prev.y === 0) {
          return { x: width / 2, y: height / 2 };
        }
        return prev;
      });
    };

    updateSize();
    const ro = new ResizeObserver(() => updateSize());
    ro.observe(canvas.parentElement);
    return () => ro.disconnect();
  }, []);

  // Map of slider values for instant evaluation
  const sliderVars = useMemo(() => {
    const vars: Record<string, number> = {};
    sliders.forEach((s) => {
      vars[s.name] = s.value;
    });
    return vars;
  }, [sliders]);

  // Compiled Math Expressions with safe syntax error handling
  const compiledExpressions = useMemo(() => {
    const map = new Map<string, MathExpression>();
    functions.forEach((fn) => {
      try {
        if (fn.expression && fn.expression.trim()) {
          map.set(fn.id, new MathExpression(fn.expression));
        }
      } catch {
        // syntax error while typing is caught safely
      }
    });
    return map;
  }, [functions]);

  // Coordinate transformations
  const toScreen = useCallback(
    (wx: number, wy: number) => ({
      sx: origin.x + wx * scale,
      sy: origin.y - wy * scale,
    }),
    [origin, scale]
  );

  const toWorld = useCallback(
    (sx: number, sy: number) => ({
      wx: (sx - origin.x) / scale,
      wy: -(sy - origin.y) / scale,
    }),
    [origin, scale]
  );

  // Main Graph Rendering Loop
  const renderGraph = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    if (width === 0 || height === 0) return;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // 1. Background Theme Adaptation
    ctx.fillStyle = isDark ? '#090d16' : '#f8fafc';
    ctx.fillRect(0, 0, width, height);

    // 2. Axes & Grid
    const minW = toWorld(0, height);
    const maxW = toWorld(width, 0);

    const startX = Math.floor(minW.wx);
    const endX = Math.ceil(maxW.wx);
    const startY = Math.floor(minW.wy);
    const endY = Math.ceil(maxW.wy);

    // Grid lines & numbers
    ctx.lineWidth = 1;
    for (let x = startX; x <= endX; x++) {
      const { sx } = toScreen(x, 0);
      ctx.beginPath();
      ctx.moveTo(sx, 0);
      ctx.lineTo(sx, height);
      ctx.strokeStyle = x === 0 ? (isDark ? '#475569' : '#94a3b8') : (isDark ? '#1e293b' : '#e2e8f0');
      ctx.stroke();

      if (x !== 0 && Math.abs(x) % (scale < 30 ? 2 : 1) === 0) {
        ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(x.toString(), sx, origin.y + 14);
      }
    }

    for (let y = startY; y <= endY; y++) {
      const { sy } = toScreen(0, y);
      ctx.beginPath();
      ctx.moveTo(0, sy);
      ctx.lineTo(width, sy);
      ctx.strokeStyle = y === 0 ? (isDark ? '#475569' : '#94a3b8') : (isDark ? '#1e293b' : '#e2e8f0');
      ctx.stroke();

      if (y !== 0 && Math.abs(y) % (scale < 30 ? 2 : 1) === 0) {
        ctx.fillStyle = isDark ? '#64748b' : '#94a3b8';
        ctx.font = '10px monospace';
        ctx.textAlign = 'right';
        ctx.fillText(y.toString(), origin.x - 6, sy + 3);
      }
    }

    // Main Axes
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isDark ? '#64748b' : '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, origin.y);
    ctx.lineTo(width, origin.y);
    ctx.moveTo(origin.x, 0);
    ctx.lineTo(origin.x, height);
    ctx.stroke();

    ctx.fillStyle = isDark ? '#94a3b8' : '#475569';
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('x', width - 15, origin.y - 8);
    ctx.fillText('y', origin.x + 8, 15);
    ctx.fillText('O', origin.x - 12, origin.y + 14);

    // 3. Render Each Function Curve
    functions.forEach((fn) => {
      if (!fn.visible) return;
      const expr = compiledExpressions.get(fn.id);
      if (!expr) return;

      const evalFn = (xVal: number) => expr.evaluate({ ...sliderVars, x: xVal });

      // 3.0. Shaded Inequality Region
      if (fn.inequality === 'gte' || fn.inequality === 'lte') {
        ctx.beginPath();
        const boundaryY = fn.inequality === 'gte' ? 0 : height;
        ctx.moveTo(0, boundaryY);
        for (let sx = 0; sx <= width; sx += 4) {
          const wx = toWorld(sx, 0).wx;
          const wy = evalFn(wx);
          if (!isNaN(wy) && isFinite(wy)) {
            const sy = Math.max(0, Math.min(height, toScreen(wx, wy).sy));
            ctx.lineTo(sx, sy);
          }
        }
        ctx.lineTo(width, boundaryY);
        ctx.closePath();
        ctx.fillStyle = `${fn.color}22`; // ~13% opacity
        ctx.fill();
      }

      // 3.1. Shaded Definite Integral Area (if enabled)
      if (fn.showIntegral && fn.integralRange) {
        const [intA, intB] = fn.integralRange;
        const screenA = toScreen(intA, 0).sx;
        const screenB = toScreen(intB, 0).sx;

        ctx.beginPath();
        ctx.moveTo(screenA, origin.y);

        const intStep = Math.max(1, Math.floor((screenB - screenA) / 100));
        for (let sx = screenA; sx <= screenB; sx += intStep) {
          const wx = toWorld(sx, 0).wx;
          const wy = evalFn(wx);
          if (!isNaN(wy)) {
            const sy = toScreen(wx, wy).sy;
            ctx.lineTo(sx, sy);
          }
        }
        ctx.lineTo(screenB, origin.y);
        ctx.closePath();
        ctx.fillStyle = `${fn.color}33`; // 20% opacity
        ctx.fill();

        // Numeric area calculation readout
        const area = CalculusEngine.integrate(evalFn, intA, intB);
        ctx.fillStyle = fn.color;
        ctx.font = 'bold 11px sans-serif';
        ctx.fillText(
          `∫[${intA},${intB}] = ${Math.round(area * 100) / 100}`,
          (screenA + screenB) / 2 - 20,
          origin.y - 12
        );
      }

      // 3.2. Main Curve Plotting
      ctx.beginPath();
      ctx.strokeStyle = fn.color;
      ctx.lineWidth = 2.5;

      let started = false;
      let prevSy = 0;
      const pixelStep = 1.5; // High performance sampling every 1.5 pixels

      for (let sx = 0; sx <= width; sx += pixelStep) {
        const wx = toWorld(sx, 0).wx;
        let wy = NaN;
        try {
          wy = evalFn(wx);
        } catch {
          wy = NaN;
        }

        if (isNaN(wy) || !isFinite(wy) || Math.abs(wy) > 1000) {
          started = false;
          continue;
        }

        const sy = toScreen(wx, wy).sy;
        // Asymptote jump break: don't connect across vertical discontinuities (e.g. 1/x, tan x)
        if (!started || Math.abs(sy - prevSy) > height * 0.7) {
          ctx.moveTo(sx, sy);
          started = true;
        } else {
          ctx.lineTo(sx, sy);
        }
        prevSy = sy;
      }
      ctx.stroke();

      // 3.3. Derivative Curve Overlay f'(x)
      if (fn.showDerivative) {
        ctx.beginPath();
        ctx.strokeStyle = `${fn.color}99`;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);

        let dStarted = false;
        for (let sx = 0; sx <= width; sx += 3) {
          const wx = toWorld(sx, 0).wx;
          const dy = CalculusEngine.derivative(evalFn, wx);

          if (isNaN(dy) || !isFinite(dy) || Math.abs(dy) > 1000) {
            dStarted = false;
            continue;
          }

          const sy = toScreen(wx, dy).sy;
          if (!dStarted) {
            ctx.moveTo(sx, sy);
            dStarted = true;
          } else {
            ctx.lineTo(sx, sy);
          }
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3.4. Tangent Line at tangentX
      if (fn.showTangent && fn.tangentX !== undefined) {
        const x0 = fn.tangentX;
        const y0 = evalFn(x0);
        const slope = CalculusEngine.derivative(evalFn, x0);

        if (!isNaN(y0) && !isNaN(slope)) {
          // Tangent line equation: y = slope * (x - x0) + y0
          const s0 = toScreen(x0, y0);

          const tLeft = toWorld(0, 0).wx;
          const tRight = toWorld(width, 0).wx;
          const yLeft = slope * (tLeft - x0) + y0;
          const yRight = slope * (tRight - x0) + y0;

          const sLeft = toScreen(tLeft, yLeft);
          const sRight = toScreen(tRight, yRight);

          ctx.beginPath();
          ctx.strokeStyle = '#10b981'; // Emerald tangent line
          ctx.lineWidth = 1.5;
          ctx.moveTo(sLeft.sx, sLeft.sy);
          ctx.lineTo(sRight.sx, sRight.sy);
          ctx.stroke();

          // Tangency Point
          ctx.beginPath();
          ctx.arc(s0.sx, s0.sy, 5, 0, 2 * Math.PI);
          ctx.fillStyle = '#10b981';
          ctx.fill();
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          ctx.fillStyle = '#10b981';
          ctx.font = '11px sans-serif';
          ctx.fillText(`M(${x0}, ${Math.round(y0 * 100) / 100})`, s0.sx + 8, s0.sy - 8);
        }
      }

      // 3.5. Roots and Extrema Markers
      const roots = CalculusEngine.findRoots(evalFn, minW.wx, maxW.wx, 60);
      roots.forEach((rootX) => {
        const sRoot = toScreen(rootX, 0);
        ctx.beginPath();
        ctx.arc(sRoot.sx, sRoot.sy, 4, 0, 2 * Math.PI);
        ctx.fillStyle = '#f59e0b'; // Amber for roots
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });

      const extrema = CalculusEngine.findExtrema(evalFn, minW.wx, maxW.wx, 60);
      extrema.forEach((ext) => {
        const sExt = toScreen(ext.x, ext.y);
        ctx.beginPath();
        ctx.arc(sExt.sx, sExt.sy, 4, 0, 2 * Math.PI);
        ctx.fillStyle = ext.type === 'local_max' ? '#ec4899' : '#06b6d4';
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1;
        ctx.stroke();
      });
    });

    ctx.restore();
  }, [functions, sliderVars, compiledExpressions, origin, scale, toScreen, toWorld, isDark]);

  // Request Animation Frame loop (Continuous 60fps graph rendering)
  useEffect(() => {
    let animId: number;
    const loop = () => {
      renderGraph();
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, [renderGraph]);

  // Pan & Drag Handlers
  const handleMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    isPanningRef.current = true;
    panStartRef.current = { x: sx - origin.x, y: sy - origin.y };
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;

    if (isPanningRef.current) {
      setOrigin({
        x: sx - panStartRef.current.x,
        y: sy - panStartRef.current.y,
      });
    }

    const world = toWorld(sx, sy);
    setCursorCoord({
      x: Math.round(world.wx * 100) / 100,
      y: Math.round(world.wy * 100) / 100,
    });
  };

  const handleMouseUp = () => {
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
    setScale((prev) => Math.max(10, Math.min(300, prev * zoomFactor)));
  };

  // Add new function
  const handleAddFunction = () => {
    const newId = `fn_${Date.now()}`;
    const colors = ['#a855f7', '#10b981', '#f59e0b', '#06b6d4', '#ec4899'];
    const color = colors[functions.length % colors.length];

    setFunctions((prev) => [
      ...prev,
      {
        id: newId,
        name: `f_${prev.length + 1}(x)`,
        expression: 'cos(x)',
        color,
        visible: true,
      },
    ]);
    setActiveFnId(newId);
  };

  // Delete function
  const handleDeleteFunction = (id: string) => {
    setFunctions((prev) => prev.filter((f) => f.id !== id));
    if (activeFnId === id && functions.length > 1) {
      setActiveFnId(functions[0].id);
    }
  };

  // Table rows computation for active function
  const tableData: ValueTableRow[] = useMemo(() => {
    const activeFn = functions.find((f) => f.id === activeFnId);
    if (!activeFn) return [];
    const expr = compiledExpressions.get(activeFn.id);
    if (!expr) return [];

    const evalFn = (xVal: number) => expr.evaluate({ ...sliderVars, x: xVal });
    return CalculusEngine.generateValueTable(evalFn, tableRange.min, tableRange.max, tableRange.step);
  }, [functions, activeFnId, compiledExpressions, sliderVars, tableRange]);

  const activeFunction = functions.find((f) => f.id === activeFnId);

  return (
    <div className={`relative flex h-full w-full overflow-hidden font-sans transition-colors ${
      isDark ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Toast Notification */}
      {graphToast && (
        <div className="fixed top-14 right-6 z-50 bg-emerald-600 text-white px-4 py-2 rounded-xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-top-2 flex items-center space-x-2">
          <CheckCircle className="w-4 h-4" />
          <span>{graphToast}</span>
        </div>
      )}

      {/* Left Sidebar: Expressions & Sliders */}
      <aside className={`w-84 md:w-96 border-r flex flex-col shrink-0 z-10 text-xs transition-colors ${
        isDark ? 'bg-slate-900 border-slate-800' : 'bg-white border-slate-200'
      }`}>
        {/* Header */}
        <div className={`p-3 border-b flex justify-between items-center ${
          isDark ? 'border-slate-800' : 'border-slate-200'
        }`}>
          <div className="flex items-center space-x-2 font-bold text-slate-700 dark:text-slate-200">
            <Activity className="w-4 h-4 text-primary-500" />
            <span>Biểu Thức & Hàm Số</span>
          </div>
          <button
            onClick={handleAddFunction}
            className="p-1 rounded bg-primary-600 hover:bg-primary-500 text-white flex items-center space-x-1 px-2 font-medium shadow-sm transition-all"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Thêm hàm</span>
          </button>
        </div>

        {/* PROMINENT RUN GRAPH BUTTON */}
        <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-emerald-50/60 dark:bg-emerald-950/20">
          <button
            onClick={() => {
              setGraphToast('✓ Đã khảo sát và vẽ đồ thị hàm số thành công!');
              setTimeout(() => setGraphToast(null), 3000);
            }}
            className="w-full py-2 px-3 rounded-xl bg-gradient-to-r from-emerald-600 via-primary-600 to-indigo-600 hover:from-emerald-500 hover:to-primary-500 text-white font-bold text-xs shadow-md flex items-center justify-center space-x-2 transition-all hover:scale-[1.02] active:scale-95"
            title="Khảo sát và vẽ lại đồ thị tức thì"
          >
            <Play className="w-3.5 h-3.5 fill-white" />
            <span>▶ Vẽ & Chạy Đồ Thị (Run Graph)</span>
          </button>
        </div>

        {/* Quick SGK Presets Strip */}
        <div className={`p-2.5 border-b overflow-x-auto ${isDark ? 'border-slate-800 bg-slate-950/40' : 'border-slate-200 bg-slate-50'}`}>
          <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block mb-1">Mẫu Đồ Thị SGK Chuẩn:</span>
          <div className="flex flex-wrap gap-1">
            {[
              { label: 'Parabol bậc 2', expr: 'x^2 - 4x + 3' },
              { label: 'Bậc 3 SGK', expr: 'x^3 - 3x + 1' },
              { label: 'Nhất biến (Phân thức)', expr: '(2x - 1)/(x + 1)' },
              { label: 'Trùng phương bậc 4', expr: 'x^4 - 2x^2 - 1' },
              { label: 'Lượng giác sin(x)', expr: '2sin(x)' },
              { label: 'Hàm mũ 2^x', expr: '2^x' },
            ].map((preset, idx) => (
              <button
                key={idx}
                onClick={() => {
                  if (activeFnId) {
                    setFunctions((prev) =>
                      prev.map((f) => (f.id === activeFnId ? { ...f, expression: preset.expr } : f))
                    );
                  } else {
                    const newId = `fn_${Date.now()}`;
                    setFunctions((prev) => [
                      ...prev,
                      {
                        id: newId,
                        name: `f_${prev.length + 1}(x)`,
                        expression: preset.expr,
                        color: '#38bdf8',
                        visible: true,
                      },
                    ]);
                    setActiveFnId(newId);
                  }
                }}
                className={`text-[10px] px-2 py-0.5 rounded border transition-colors ${
                  isDark
                    ? 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
                    : 'bg-white hover:bg-slate-100 text-slate-700 border-slate-200 shadow-xs'
                }`}
                title={`Nạp mẫu: ${preset.expr}`}
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>

        {/* Function List */}
        <div className="p-3 flex-1 overflow-y-auto space-y-3">
          {functions.map((fn) => (
            <div
              key={fn.id}
              onClick={() => setActiveFnId(fn.id)}
              className={`p-3 rounded-lg border transition-all ${
                activeFnId === fn.id
                  ? 'bg-white dark:bg-slate-800/90 border-primary-500 shadow-sm'
                  : 'bg-slate-50 dark:bg-slate-950/60 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span
                    className="w-3 h-3 rounded-full shrink-0"
                    style={{ backgroundColor: fn.color }}
                  />
                  <span className="font-bold text-slate-800 dark:text-white">{fn.name} =</span>
                </div>

                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveFnId(fn.id);
                      setGraphToast(`✓ Đã vẽ và khảo sát hàm số: ${fn.name}`);
                      setTimeout(() => setGraphToast(null), 3000);
                    }}
                    className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[10px] flex items-center space-x-1 shadow-xs"
                    title="Chạy khảo sát hàm này"
                  >
                    <Play className="w-2.5 h-2.5 fill-white" />
                    <span>Chạy</span>
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setFunctions((prev) =>
                        prev.map((f) => (f.id === fn.id ? { ...f, visible: !f.visible } : f))
                      );
                    }}
                    className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                    title={fn.visible ? 'Ẩn đồ thị' : 'Hiện đồ thị'}
                  >
                    {fn.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFunction(fn.id);
                    }}
                    className="p-1 text-rose-500 hover:text-rose-600"
                    title="Xóa hàm số"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Expression Input */}
              <input
                type="text"
                value={fn.expression}
                placeholder="Nhập hàm số: vd. x^2 - 4x + 3 hoặc 2sin(x)..."
                onChange={(e) => {
                  const val = e.target.value;
                  setFunctions((prev) =>
                    prev.map((f) => (f.id === fn.id ? { ...f, expression: val } : f))
                  );
                }}
                className="w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md px-2.5 py-1.5 font-mono text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500 text-xs"
              />

              {/* Virtual Math Keypad Pill */}
              {activeFnId === fn.id && (
                <div className="flex flex-wrap gap-1 mt-1.5">
                  {[
                    { label: 'x', insert: 'x' },
                    { label: 'x²', insert: '^2' },
                    { label: 'x³', insert: '^3' },
                    { label: '√x', insert: 'sqrt(' },
                    { label: 'sin', insert: 'sin(' },
                    { label: 'cos', insert: 'cos(' },
                    { label: 'tan', insert: 'tan(' },
                    { label: 'ln', insert: 'ln(' },
                    { label: '+', insert: ' + ' },
                    { label: '−', insert: ' - ' },
                    { label: '×', insert: ' * ' },
                    { label: '÷', insert: ' / ' },
                    { label: 'π', insert: 'pi' },
                  ].map((sym) => (
                    <button
                      key={sym.label}
                      type="button"
                      onClick={() => {
                        setFunctions((prev) =>
                          prev.map((f) => (f.id === fn.id ? { ...f, expression: (f.expression || '') + sym.insert } : f))
                        );
                      }}
                      className={`text-[10px] font-mono px-1.5 py-0.5 rounded border transition-colors ${
                        isDark
                          ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                          : 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                      }`}
                      title={`Chèn ${sym.label}`}
                    >
                      {sym.label}
                    </button>
                  ))}
                </div>
              )}

              {/* Calculus Features Toggle for Active Function */}
              {activeFnId === fn.id && (
                <div className="mt-3 pt-2.5 border-t border-slate-200 dark:border-slate-800 space-y-2 text-[11px] text-slate-500 dark:text-slate-400">
                  <div className="flex items-center justify-between">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fn.showDerivative || false}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((f) =>
                              f.id === fn.id ? { ...f, showDerivative: e.target.checked } : f
                            )
                          )
                        }
                        className="rounded bg-slate-950 border-slate-700 text-primary-500 focus:ring-0"
                      />
                      <span>Đạo hàm f'(x)</span>
                    </label>

                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fn.showTangent || false}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((f) =>
                              f.id === fn.id ? { ...f, showTangent: e.target.checked } : f
                            )
                          )
                        }
                        className="rounded bg-slate-950 border-slate-700 text-emerald-500 focus:ring-0"
                      />
                      <span>Tiếp tuyến tại x₀</span>
                    </label>
                  </div>

                  {fn.showTangent && (
                    <div className="flex items-center space-x-2 pt-1">
                      <span className="text-slate-500">x₀:</span>
                      <input
                        type="range"
                        min={-5}
                        max={5}
                        step={0.1}
                        value={fn.tangentX ?? 1}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          setFunctions((prev) =>
                            prev.map((f) => (f.id === fn.id ? { ...f, tangentX: val } : f))
                          );
                        }}
                        className="flex-1 accent-emerald-500 h-1.5 bg-slate-700 rounded-lg"
                      />
                      <span className="font-mono text-emerald-400 w-8 text-right">
                        {fn.tangentX ?? 1}
                      </span>
                    </div>
                  )}

                  {/* Inequality selection */}
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-400">Miền nghiệm BPT:</span>
                    <select
                      value={fn.inequality || 'none'}
                      onChange={(e) => {
                        const val = e.target.value as 'none' | 'gte' | 'lte';
                        setFunctions((prev) =>
                          prev.map((f) => (f.id === fn.id ? { ...f, inequality: val } : f))
                        );
                      }}
                      className="bg-slate-900 border border-slate-700 rounded px-1.5 py-0.5 text-[11px] text-slate-300 focus:outline-none"
                    >
                      <option value="none">Không tô miền</option>
                      <option value="gte">y ≥ f(x)</option>
                      <option value="lte">y ≤ f(x)</option>
                    </select>
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <label className="flex items-center space-x-1.5 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={fn.showIntegral || false}
                        onChange={(e) =>
                          setFunctions((prev) =>
                            prev.map((f) =>
                              f.id === fn.id ? { ...f, showIntegral: e.target.checked } : f
                            )
                          )
                        }
                        className="rounded bg-slate-950 border-slate-700 text-primary-500 focus:ring-0"
                      />
                      <span>Tích phân ∫[a,b]</span>
                    </label>

                    <button
                      onClick={() => setShowTableModal(true)}
                      className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center space-x-1"
                    >
                      <TableIcon className="w-3 h-3 text-primary-400" />
                      <span>Bảng giá trị</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Dynamic Parameter Sliders Section */}
          <div className="border-t border-slate-800 pt-3 space-y-3">
            <div className="flex items-center space-x-1.5 font-bold text-slate-300">
              <Sliders className="w-3.5 h-3.5 text-primary-400" />
              <span>Thanh Trượt Tham Số</span>
            </div>

            {sliders.map((slider) => (
              <div key={slider.name} className="bg-slate-950/60 p-2.5 rounded-xl border border-slate-800 space-y-1">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-bold text-slate-300 font-mono">{slider.name} =</span>
                  <span className="font-mono font-bold text-primary-400">{slider.value}</span>
                </div>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] text-slate-600">{slider.min}</span>
                  <input
                    type="range"
                    min={slider.min}
                    max={slider.max}
                    step={slider.step}
                    value={slider.value}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setSliders((prev) =>
                        prev.map((s) => (s.name === slider.name ? { ...s, value: val } : s))
                      );
                    }}
                    className="flex-1 accent-primary-500 h-1.5 bg-slate-800 rounded-lg cursor-pointer"
                  />
                  <span className="text-[10px] text-slate-600">{slider.max}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Main Canvas Area */}
      <div className="flex-1 relative h-full">
        <canvas
          ref={canvasRef}
          className="w-full h-full cursor-crosshair"
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onWheel={handleWheel}
        />

        {/* Cursor Coordinates Badge */}
        {cursorCoord && (
          <div className="absolute top-3 left-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-md px-2.5 py-1 font-mono text-[11px] text-slate-700 dark:text-slate-300 shadow-xs">
            x: <strong className="text-primary-600 dark:text-primary-400">{cursorCoord.x}</strong>, y:{' '}
            <strong className="text-primary-600 dark:text-primary-400">{cursorCoord.y}</strong>
          </div>
        )}

        {/* Legend Badge */}
        <div className="absolute top-3 right-3 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border border-slate-200 dark:border-slate-800 rounded-lg px-3 py-1.5 flex items-center space-x-3 text-xs shadow-xs">
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-500" />
            <span className="text-slate-600 dark:text-slate-400 text-caption">Nghiệm (f=0)</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-pink-500" />
            <span className="text-slate-600 dark:text-slate-400 text-caption">Cực đại</span>
          </div>
          <div className="flex items-center space-x-1.5">
            <span className="w-2 h-2 rounded-full bg-cyan-500" />
            <span className="text-slate-600 dark:text-slate-400 text-caption">Cực tiểu</span>
          </div>
        </div>
      </div>

      {/* Table of Values Dialog Modal */}
      {showTableModal && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 z-50 animate-in fade-in">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-white flex items-center space-x-2">
                <TableIcon className="w-4 h-4 text-primary-400" />
                <span>Bảng Giá Trị: {activeFunction?.name}</span>
              </h3>
              <button
                onClick={() => setShowTableModal(false)}
                className="text-slate-500 hover:text-slate-300 text-lg leading-none"
              >
                &times;
              </button>
            </div>

            {/* Range Controls */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div>
                <label className="text-slate-400 block mb-1">x bắt đầu</label>
                <input
                  type="number"
                  value={tableRange.min}
                  onChange={(e) =>
                    setTableRange({ ...tableRange, min: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">x kết thúc</label>
                <input
                  type="number"
                  value={tableRange.max}
                  onChange={(e) =>
                    setTableRange({ ...tableRange, max: parseFloat(e.target.value) || 0 })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
                />
              </div>
              <div>
                <label className="text-slate-400 block mb-1">Bước nhảy Δx</label>
                <input
                  type="number"
                  step="0.1"
                  value={tableRange.step}
                  onChange={(e) =>
                    setTableRange({ ...tableRange, step: parseFloat(e.target.value) || 0.5 })
                  }
                  className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-slate-200"
                />
              </div>
            </div>

            {/* Table data rows */}
            <div className="max-h-60 overflow-y-auto border border-slate-800 rounded-lg">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-800 text-slate-300 sticky top-0">
                  <tr>
                    <th className="p-2 border-b border-slate-700">x</th>
                    <th className="p-2 border-b border-slate-700">f(x)</th>
                    <th className="p-2 border-b border-slate-700">f'(x)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-slate-300">
                  {tableData.map((row, idx) => (
                    <tr key={idx} className="hover:bg-slate-800/50">
                      <td className="p-2 text-primary-400 font-bold">{row.x}</td>
                      <td className="p-2">{isNaN(row.y) ? 'Không xác định' : row.y}</td>
                      <td className="p-2 text-slate-400">
                        {row.dy !== undefined ? row.dy : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setShowTableModal(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
