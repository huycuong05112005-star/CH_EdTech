// ==============================================================================
// CH EdTech — Authentic Casio fx-580VN X ClassWiz Emulator
// Features Natural LCD formatting, S<=>D exact fraction/radical toggle,
// SHIFT/ALPHA layers, EQN (Deg 2/3 & 2x2 Linear), TABLE f(x), & Oxyz VECT!
// ==============================================================================

import React, { useState } from 'react';
import { MathExpression } from '@ch-edtech/geometry-core';
import { Copy, Check, CornerDownLeft } from 'lucide-react';

type CasioMode = 'COMP' | 'EQN' | 'TABLE' | 'VECT';
type EqnType = 'deg2' | 'deg3' | 'sys2';

interface CasioEmulatorPanelProps {
  onInsertToBoard?: (text: string) => void;
}

/**
 * Convert a numeric value into an exact simplified fraction or common radical (S<=>D key).
 */
function formatExactSD(val: number): string | null {
  if (!Number.isFinite(val)) return null;
  if (Math.abs(val) < 1e-10) return '0';
  if (Math.abs(val - Math.round(val)) < 1e-8) return String(Math.round(val));

  // Common exact radicals & pi multiples
  const sign = val < 0 ? '-' : '';
  const absV = Math.abs(val);
  const constants: [number, string][] = [
    [Math.SQRT2, '√2'],
    [Math.sqrt(3), '√3'],
    [Math.sqrt(5), '√5'],
    [Math.sqrt(6), '√6'],
    [Math.PI, 'π'],
  ];

  for (const [cVal, cSym] of constants) {
    for (let den = 1; den <= 12; den++) {
      const numFloat = (absV * den) / cVal;
      const numInt = Math.round(numFloat);
      if (numInt >= 1 && numInt <= 24 && Math.abs(numFloat - numInt) < 1e-5) {
        const numStr = numInt === 1 ? cSym : `${numInt}${cSym}`;
        return den === 1 ? `${sign}${numStr}` : `${sign}${numStr}/${den}`;
      }
    }
  }

  // Rational fraction via continued fraction (max denominator 1000)
  let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
  let b = absV;
  for (let i = 0; i < 16; i++) {
    const a = Math.floor(b);
    const auxH = h1; h1 = a * h1 + h2; h2 = auxH;
    const auxK = k1; k1 = a * k1 + k2; k2 = auxK;
    if (k1 > 1000) break;
    if (Math.abs(absV - h1 / k1) < 1e-7) {
      return k1 === 1 ? `${sign}${h1}` : `${sign}${h1}/${k1}`;
    }
    const frac = b - a;
    if (frac < 1e-9) break;
    b = 1 / frac;
  }
  return null;
}

function factorial(n: number): number {
  const k = Math.round(n);
  if (k < 0 || k > 170 || Math.abs(n - k) > 1e-6) return NaN;
  let res = 1;
  for (let i = 2; i <= k; i++) res *= i;
  return res;
}

function nCr(n: number, r: number): number {
  const ni = Math.round(n), ri = Math.round(r);
  if (ri < 0 || ri > ni || ni < 0) return NaN;
  return Math.round(factorial(ni) / (factorial(ri) * factorial(ni - ri)));
}

function preprocessCasioExpr(raw: string, isDegree: boolean, ansVal: number): string {
  let expr = raw
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/Ans/g, `(${ansVal})`)
    .replace(/π/g, 'pi')
    .replace(/√\(/g, 'sqrt(')
    .replace(/∛\(([^)]+)\)/g, '(($1)^(1/3))');

  // Combinatorics aCb and factorial k!
  expr = expr.replace(/(\d+(?:\.\d+)?)C(\d+(?:\.\d+)?)/g, (_, a, b) => String(nCr(Number(a), Number(b))));
  expr = expr.replace(/(\d+)!/g, (_, a) => String(factorial(Number(a))));

  if (isDegree) {
    expr = expr.replace(/\b(sin|cos|tan)\s*\(([^()]+)\)/gi, (_, fn, arg) => `${fn}((${arg})*pi/180)`);
    expr = expr.replace(/\b(asin|acos|atan)\s*\(([^()]+)\)/gi, (_, fn, arg) => `((${fn}(${arg}))*180/pi)`);
  }
  return expr;
}

export const CasioEmulatorPanel: React.FC<CasioEmulatorPanelProps> = ({ onInsertToBoard }) => {
  const [casioMode, setCasioMode] = useState<CasioMode>('COMP');
  const [expr, setExpr] = useState('');
  const [numResult, setNumResult] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [showExact, setShowExact] = useState(true);
  const [isShift, setIsShift] = useState(false);
  const [isAlpha, setIsAlpha] = useState(false);
  const [isDegree, setIsDegree] = useState(true);
  const [ans, setAns] = useState(0);
  const [history, setHistory] = useState<{ expr: string; res: string }[]>([]);
  const [copied, setCopied] = useState(false);

  // EQN State
  const [eqnType, setEqnType] = useState<EqnType>('deg2');
  const [coeffs, setCoeffs] = useState<Record<string, string>>({
    a: '1', b: '-5', c: '6', d: '0',
    a1: '2', b1: '1', c1: '5', a2: '1', b2: '-1', c2: '1',
  });

  // TABLE State
  const [tableFn, setTableFn] = useState('x^2 - 4*x + 3');
  const [tableRange, setTableRange] = useState({ start: '0', end: '5', step: '1' });

  // VECT Oxyz State
  const [vecU, setVecU] = useState(['1', '2', '-1']);
  const [vecV, setVecV] = useState(['2', '-1', '3']);

  const appendToken = (normalTok: string, shiftTok?: string, alphaTok?: string) => {
    setErrorMsg('');
    if (isShift && shiftTok) {
      setExpr((p) => p + shiftTok);
      setIsShift(false);
      return;
    }
    if (isAlpha && alphaTok) {
      setExpr((p) => p + alphaTok);
      setIsAlpha(false);
      return;
    }
    setExpr((p) => p + normalTok);
  };

  const evaluateCurrent = () => {
    if (!expr.trim()) return;
    try {
      const parsed = preprocessCasioExpr(expr, isDegree, ans);
      const val = new MathExpression(parsed).evaluate({ x: 0 });
      if (!Number.isFinite(val) || Number.isNaN(val)) {
        setErrorMsg('Math ERROR');
        setNumResult(null);
      } else {
        const clean = Math.round(val * 1e9) / 1e9;
        setNumResult(clean);
        setAns(clean);
        setErrorMsg('');
        const exact = formatExactSD(clean);
        const display = exact && showExact ? exact : String(clean);
        setHistory((prev) => [{ expr, res: display }, ...prev.slice(0, 7)]);
      }
    } catch {
      setErrorMsg('Syntax ERROR');
      setNumResult(null);
    }
  };

  const exactStr = numResult !== null ? formatExactSD(numResult) : null;
  const displayedResult =
    errorMsg ||
    (numResult === null ? '0' : showExact && exactStr ? exactStr : String(numResult));

  const solveEqn = (): string[] => {
    const num = (k: string) => parseFloat(coeffs[k] || '0') || 0;
    if (eqnType === 'deg2') {
      const a = num('a'), b = num('b'), c = num('c');
      if (Math.abs(a) < 1e-12) {
        return Math.abs(b) < 1e-12 ? ['Vô nghiệm / Vô số nghiệm'] : [`x = ${Math.round((-c / b) * 1e6) / 1e6}`];
      }
      const delta = b * b - 4 * a * c;
      const vx = Math.round((-b / (2 * a)) * 1e4) / 1e4;
      const vy = Math.round((-delta / (4 * a)) * 1e4) / 1e4;
      if (delta > 1e-9) {
        const x1 = (-b + Math.sqrt(delta)) / (2 * a);
        const x2 = (-b - Math.sqrt(delta)) / (2 * a);
        return [
          `x₁ = ${formatExactSD(x1) || (Math.round(x1 * 1e5) / 1e5)}`,
          `x₂ = ${formatExactSD(x2) || (Math.round(x2 * 1e5) / 1e5)}`,
          `Đỉnh I(${vx}; ${vy})`,
        ];
      }
      if (Math.abs(delta) <= 1e-9) {
        const x = -b / (2 * a);
        return [`x₁ = x₂ = ${formatExactSD(x) || Math.round(x * 1e5) / 1e5}`, `Đỉnh I(${vx}; ${vy})`];
      }
      const re = Math.round((-b / (2 * a)) * 1e4) / 1e4;
      const im = Math.round((Math.sqrt(-delta) / (2 * Math.abs(a))) * 1e4) / 1e4;
      return [`x₁ = ${re} + ${im}i`, `x₂ = ${re} - ${im}i`, `Δ = ${Math.round(delta * 1e4) / 1e4} < 0`];
    }

    if (eqnType === 'deg3') {
      const a = num('a'), b = num('b'), c = num('c'), d = num('d');
      if (Math.abs(a) < 1e-12) return ['Nhập hệ số a ≠ 0 cho bậc 3'];
      const p = (3 * a * c - b * b) / (3 * a * a);
      const q = (2 * b ** 3 - 9 * a * b * c + 27 * a * a * d) / (27 * a ** 3);
      const disc = (q / 2) ** 2 + (p / 3) ** 3;
      const shift = -b / (3 * a);
      const fmt = (v: number) => formatExactSD(v) || String(Math.round(v * 1e5) / 1e5);

      if (disc <= 1e-9) {
        const r = Math.sqrt(-((p / 3) ** 3));
        const phi = r > 1e-12 ? Math.acos(Math.max(-1, Math.min(1, -q / (2 * r)))) : 0;
        const t = 2 * Math.cbrt(r);
        const x1 = t * Math.cos(phi / 3) + shift;
        const x2 = t * Math.cos((phi + 2 * Math.PI) / 3) + shift;
        const x3 = t * Math.cos((phi + 4 * Math.PI) / 3) + shift;
        return [`x₁ = ${fmt(x1)}`, `x₂ = ${fmt(x2)}`, `x₃ = ${fmt(x3)}`];
      }
      const u = Math.cbrt(-q / 2 + Math.sqrt(disc));
      const v = Math.cbrt(-q / 2 - Math.sqrt(disc));
      const x1 = u + v + shift;
      const re = -(u + v) / 2 + shift;
      const im = (Math.sqrt(3) * Math.abs(u - v)) / 2;
      return [
        `x₁ = ${fmt(x1)}`,
        `x₂ = ${Math.round(re * 1e4) / 1e4} + ${Math.round(im * 1e4) / 1e4}i`,
        `x₃ = ${Math.round(re * 1e4) / 1e4} - ${Math.round(im * 1e4) / 1e4}i`,
      ];
    }

    // 2x2 Linear System
    const a1 = num('a1'), b1 = num('b1'), c1 = num('c1');
    const a2 = num('a2'), b2 = num('b2'), c2 = num('c2');
    const D = a1 * b2 - a2 * b1;
    const Dx = c1 * b2 - c2 * b1;
    const Dy = a1 * c2 - a2 * c1;
    if (Math.abs(D) < 1e-9) {
      return Math.abs(Dx) < 1e-9 && Math.abs(Dy) < 1e-9 ? ['Hệ vô số nghiệm'] : ['Hệ vô nghiệm'];
    }
    const x = Dx / D, y = Dy / D;
    return [
      `x = ${formatExactSD(x) || Math.round(x * 1e5) / 1e5}`,
      `y = ${formatExactSD(y) || Math.round(y * 1e5) / 1e5}`,
    ];
  };

  const computeTableRows = () => {
    const start = parseFloat(tableRange.start) || 0;
    const end = parseFloat(tableRange.end) || 5;
    const step = Math.max(0.05, Math.abs(parseFloat(tableRange.step) || 1));
    const rows: { x: number; fx: string }[] = [];
    let compiled: MathExpression | null = null;
    try {
      compiled = new MathExpression(preprocessCasioExpr(tableFn, isDegree, ans));
    } catch {
      return rows;
    }
    for (let x = start; x <= end + 1e-9 && rows.length < 40; x += step) {
      const rx = Math.round(x * 1000) / 1000;
      const val = compiled.evaluate({ x: rx });
      rows.push({
        x: rx,
        fx: Number.isFinite(val) ? String(Math.round(val * 10000) / 10000) : 'Error',
      });
    }
    return rows;
  };

  const computeOxyzVectors = () => {
    const ux = parseFloat(vecU[0]) || 0, uy = parseFloat(vecU[1]) || 0, uz = parseFloat(vecU[2]) || 0;
    const vx = parseFloat(vecV[0]) || 0, vy = parseFloat(vecV[1]) || 0, vz = parseFloat(vecV[2]) || 0;
    const lenU = Math.hypot(ux, uy, uz);
    const lenV = Math.hypot(vx, vy, vz);
    const dot = ux * vx + uy * vy + uz * vz;
    const cx = uy * vz - uz * vy;
    const cy = uz * vx - ux * vz;
    const cz = ux * vy - uy * vx;
    const crossMag = Math.hypot(cx, cy, cz);
    const cosAng = lenU * lenV > 1e-9 ? Math.max(-1, Math.min(1, dot / (lenU * lenV))) : 0;
    const deg = (Math.acos(cosAng) * 180) / Math.PI;
    return {
      lenU: Math.round(lenU * 1e4) / 1e4,
      lenV: Math.round(lenV * 1e4) / 1e4,
      dot: Math.round(dot * 1e4) / 1e4,
      cross: [Math.round(cx * 1e4) / 1e4, Math.round(cy * 1e4) / 1e4, Math.round(cz * 1e4) / 1e4],
      angleDeg: Math.round(deg * 100) / 100,
      areaTri: Math.round((crossMag / 2) * 10000) / 10000,
    };
  };

  const handleInsert = (text: string) => {
    if (onInsertToBoard) {
      onInsertToBoard(text);
    } else {
      window.dispatchEvent(new CustomEvent('ch-insert-math-text', { detail: { text } }));
    }
  };

  const handleCopyResult = () => {
    navigator.clipboard.writeText(displayedResult);
    setCopied(true);
    setTimeout(() => setCopied(false), 1200);
  };

  return (
    <div className="flex-1 overflow-y-auto p-3 bg-gradient-to-b from-slate-800 to-slate-900 text-slate-100 select-none">
      {/* Casio ClassWiz Top Badge & Mode Selector */}
      <div className="flex items-center justify-between mb-2">
        <div>
          <div className="text-[11px] font-black tracking-widest text-slate-200">CASIO</div>
          <div className="text-[9px] font-semibold text-sky-400 tracking-wide">fx-580VN X • CLASSWIZ</div>
        </div>
        <div className="flex items-center gap-1 bg-slate-950/70 p-0.5 rounded-lg border border-slate-700 text-[10px] font-bold">
          {(['COMP', 'EQN', 'TABLE', 'VECT'] as CasioMode[]).map((m) => (
            <button
              key={m}
              onClick={() => setCasioMode(m)}
              className={`px-2 py-0.5 rounded transition-colors ${
                casioMode === m ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-400 hover:text-white'
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {/* Natural ClassWiz LCD Screen */}
      <div className="rounded-xl bg-[#c9d7bd] text-slate-900 p-2.5 shadow-inner border-2 border-slate-950 mb-3 font-mono">
        <div className="flex items-center justify-between text-[9px] font-bold border-b border-slate-900/15 pb-1 mb-1">
          <div className="flex items-center gap-1.5">
            {isShift && <span className="px-1 bg-amber-600 text-white rounded">S</span>}
            {isAlpha && <span className="px-1 bg-rose-600 text-white rounded">A</span>}
            <button
              onClick={() => setIsDegree((v) => !v)}
              className="px-1.5 py-0.2 bg-slate-900/15 hover:bg-slate-900/25 rounded font-black"
              title="Đổi Độ (DEG) / Radian (RAD)"
            >
              {isDegree ? 'D' : 'R'}
            </button>
            <span className="px-1 bg-slate-900/10 rounded">{casioMode}</span>
          </div>
          <div className="flex items-center gap-1">
            {numResult !== null && (
              <>
                <button
                  onClick={() => handleInsert(expr ? `${expr} = ${displayedResult}` : displayedResult)}
                  className="px-1.5 py-0.5 rounded bg-emerald-800 text-white hover:bg-emerald-700 flex items-center gap-0.5"
                  title="Chèn phép tính lên bảng viết"
                >
                  <CornerDownLeft className="w-2.5 h-2.5" />
                  <span>Dán bảng</span>
                </button>
                <button
                  onClick={handleCopyResult}
                  className="p-0.5 rounded hover:bg-slate-900/15"
                  title="Sao chép kết quả"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-800" /> : <Copy className="w-3 h-3" />}
                </button>
              </>
            )}
          </div>
        </div>

        {casioMode === 'COMP' && (
          <>
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && evaluateCurrent()}
              placeholder="Nhập biểu thức hoặc bấm phím..."
              className="w-full bg-transparent text-left text-xs font-bold text-slate-900 outline-none placeholder:text-slate-600/70"
            />
            <div className="text-right text-xl font-black tracking-tight mt-1 min-h-[28px] text-slate-950 truncate">
              {displayedResult}
            </div>
          </>
        )}

        {casioMode === 'EQN' && (
          <div className="space-y-1 text-[11px] font-bold">
            <div className="text-slate-700">
              {eqnType === 'deg2' && `${coeffs.a}x² + (${coeffs.b})x + (${coeffs.c}) = 0`}
              {eqnType === 'deg3' && `${coeffs.a}x³ + (${coeffs.b})x² + (${coeffs.c})x + (${coeffs.d}) = 0`}
              {eqnType === 'sys2' && `Hệ: ${coeffs.a1}x+${coeffs.b1}y=${coeffs.c1} ; ${coeffs.a2}x+${coeffs.b2}y=${coeffs.c2}`}
            </div>
            <div className="border-t border-slate-900/15 pt-1 text-slate-950 space-y-0.5">
              {solveEqn().map((line, i) => (
                <div key={i} className="flex justify-between">
                  <span>{line}</span>
                  <button
                    onClick={() => handleInsert(line)}
                    className="text-[9px] underline text-emerald-900"
                  >
                    Dán
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {casioMode === 'TABLE' && (
          <div className="text-[11px] font-bold">
            <div>f(x) = {tableFn}</div>
            <div className="text-[9px] text-slate-700">
              Start: {tableRange.start} • End: {tableRange.end} • Step: {tableRange.step}
            </div>
          </div>
        )}

        {casioMode === 'VECT' && (() => {
          const r = computeOxyzVectors();
          return (
            <div className="text-[10px] font-bold space-y-0.5">
              <div>u·v = {r.dot} &nbsp;|&nbsp; ∠(u,v) = {r.angleDeg}°</div>
              <div>[u,v] = ({r.cross[0]}; {r.cross[1]}; {r.cross[2]})</div>
              <div>|u|={r.lenU} ; |v|={r.lenV} ; S△={r.areaTri}</div>
            </div>
          );
        })()}
      </div>

      {/* Mode Specific Bodies */}
      {casioMode === 'EQN' && (
        <div className="space-y-2 mb-2 text-xs">
          <div className="grid grid-cols-3 gap-1">
            <button onClick={() => setEqnType('deg2')} className={`py-1 rounded font-semibold ${eqnType === 'deg2' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Bậc 2</button>
            <button onClick={() => setEqnType('deg3')} className={`py-1 rounded font-semibold ${eqnType === 'deg3' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Bậc 3</button>
            <button onClick={() => setEqnType('sys2')} className={`py-1 rounded font-semibold ${eqnType === 'sys2' ? 'bg-sky-600 text-white' : 'bg-slate-800 text-slate-300'}`}>Hệ 2 ẩn</button>
          </div>
          {eqnType !== 'sys2' ? (
            <div className="grid grid-cols-4 gap-1.5">
              {(['a', 'b', 'c', ...(eqnType === 'deg3' ? ['d'] : [])] as string[]).map((k) => (
                <label key={k} className="flex flex-col text-[10px] text-slate-400">
                  <span className="font-bold uppercase mb-0.5">{k}:</span>
                  <input
                    type="number"
                    value={coeffs[k]}
                    onChange={(e) => setCoeffs((p) => ({ ...p, [k]: e.target.value }))}
                    className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono text-xs"
                  />
                </label>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-3 gap-1.5">
              {(['a1', 'b1', 'c1', 'a2', 'b2', 'c2'] as string[]).map((k) => (
                <label key={k} className="flex flex-col text-[10px] text-slate-400">
                  <span className="font-bold mb-0.5">{k}:</span>
                  <input
                    type="number"
                    value={coeffs[k]}
                    onChange={(e) => setCoeffs((p) => ({ ...p, [k]: e.target.value }))}
                    className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono text-xs"
                  />
                </label>
              ))}
            </div>
          )}
        </div>
      )}

      {casioMode === 'TABLE' && (
        <div className="space-y-2 mb-2 text-xs">
          <input
            type="text"
            value={tableFn}
            onChange={(e) => setTableFn(e.target.value)}
            placeholder="f(x) = x^2 - 4x + 3"
            className="w-full bg-slate-950 border border-slate-700 rounded px-2.5 py-1.5 text-white font-mono"
          />
          <div className="grid grid-cols-3 gap-1.5">
            {(['start', 'end', 'step'] as const).map((k) => (
              <label key={k} className="flex flex-col text-[10px] text-slate-400">
                <span className="uppercase">{k}</span>
                <input
                  type="number"
                  value={tableRange[k]}
                  onChange={(e) => setTableRange((p) => ({ ...p, [k]: e.target.value }))}
                  className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono"
                />
              </label>
            ))}
          </div>
          <div className="max-h-36 overflow-y-auto rounded border border-slate-700 bg-slate-950 font-mono text-[11px]">
            <div className="grid grid-cols-2 bg-slate-800 px-2 py-1 font-bold text-sky-300 sticky top-0">
              <span>x</span><span>f(x)</span>
            </div>
            {computeTableRows().map((r, i) => (
              <div key={i} className="grid grid-cols-2 px-2 py-0.5 border-t border-slate-800/80">
                <span className="text-slate-300">{r.x}</span>
                <span className="text-emerald-400 font-semibold">{r.fx}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {casioMode === 'VECT' && (
        <div className="space-y-2 mb-2 text-xs">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-sky-400">Véctơ u = (x, y, z):</span>
            <div className="grid grid-cols-3 gap-1.5">
              {vecU.map((v, i) => (
                <input key={i} type="number" value={v} onChange={(e) => setVecU((p) => p.map((x, idx) => (idx === i ? e.target.value : x)))} className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono" />
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-amber-400">Véctơ v = (x, y, z):</span>
            <div className="grid grid-cols-3 gap-1.5">
              {vecV.map((v, i) => (
                <input key={i} type="number" value={v} onChange={(e) => setVecV((p) => p.map((x, idx) => (idx === i ? e.target.value : x)))} className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-white font-mono" />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Casio fx-580VN X Keypad (Always accessible in COMP mode) */}
      {casioMode === 'COMP' && (
        <div className="space-y-1.5">
          {/* Row 0: SHIFT, ALPHA, S<=>D, DEG/RAD */}
          <div className="grid grid-cols-5 gap-1 text-[10px] font-bold">
            <button
              onClick={() => { setIsShift((v) => !v); setIsAlpha(false); }}
              className={`py-1.5 rounded-md border ${isShift ? 'bg-amber-500 text-slate-950 border-amber-300' : 'bg-slate-700 text-amber-300 border-slate-600'}`}
            >
              SHIFT
            </button>
            <button
              onClick={() => { setIsAlpha((v) => !v); setIsShift(false); }}
              className={`py-1.5 rounded-md border ${isAlpha ? 'bg-rose-500 text-white border-rose-300' : 'bg-slate-700 text-rose-300 border-slate-600'}`}
            >
              ALPHA
            </button>
            <button
              onClick={() => setShowExact((v) => !v)}
              className="py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-sky-300 border border-slate-600"
              title="Chuyển phân số / căn thức <-> số thập phân"
            >
              S⇔D
            </button>
            <button
              onClick={() => setIsDegree((v) => !v)}
              className="py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-emerald-300 border border-slate-600"
            >
              {isDegree ? 'DEG' : 'RAD'}
            </button>
            <button
              onClick={() => appendToken('abs(')}
              className="py-1.5 rounded-md bg-slate-700 hover:bg-slate-600 text-slate-200 border border-slate-600"
            >
              |x|
            </button>
          </div>

          {/* Scientific Function Pad */}
          <div className="grid grid-cols-6 gap-1 text-[10px] font-mono font-bold">
            <button onClick={() => appendToken('(', '', 'x')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">(</button>
            <button onClick={() => appendToken(')', '', 'y')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">)</button>
            <button onClick={() => appendToken('sqrt(', '∛(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-sky-300">
              {isShift ? '∛' : '√□'}
            </button>
            <button onClick={() => appendToken('^2', '^3')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-sky-300">
              {isShift ? 'x³' : 'x²'}
            </button>
            <button onClick={() => appendToken('^', '!')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-sky-300">
              {isShift ? 'x!' : 'xʸ'}
            </button>
            <button onClick={() => appendToken('C', 'π')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-amber-300">
              {isShift ? 'π' : 'nCr'}
            </button>

            <button onClick={() => appendToken('sin(', 'asin(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">
              {isShift ? 'sin⁻¹' : 'sin'}
            </button>
            <button onClick={() => appendToken('cos(', 'acos(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">
              {isShift ? 'cos⁻¹' : 'cos'}
            </button>
            <button onClick={() => appendToken('tan(', 'atan(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">
              {isShift ? 'tan⁻¹' : 'tan'}
            </button>
            <button onClick={() => appendToken('log(', '10^(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">
              {isShift ? '10ˣ' : 'log'}
            </button>
            <button onClick={() => appendToken('ln(', 'e^(')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-slate-200">
              {isShift ? 'eˣ' : 'ln'}
            </button>
            <button onClick={() => appendToken('π', 'e')} className="py-1.5 bg-slate-800 hover:bg-slate-700 rounded border border-slate-700 text-amber-300">
              {isShift ? 'e' : 'π'}
            </button>
          </div>

          {/* Numeric Main Keypad (5x4 ClassWiz style) */}
          <div className="grid grid-cols-5 gap-1.5 text-xs font-mono font-bold pt-1">
            <button onClick={() => appendToken('7')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">7</button>
            <button onClick={() => appendToken('8')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">8</button>
            <button onClick={() => appendToken('9')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">9</button>
            <button onClick={() => setExpr((p) => p.slice(0, -1))} className="py-2 bg-sky-700 hover:bg-sky-600 text-white rounded-lg">DEL</button>
            <button onClick={() => { setExpr(''); setNumResult(null); setErrorMsg(''); }} className="py-2 bg-rose-600 hover:bg-rose-500 text-white rounded-lg">AC</button>

            <button onClick={() => appendToken('4')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">4</button>
            <button onClick={() => appendToken('5')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">5</button>
            <button onClick={() => appendToken('6')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">6</button>
            <button onClick={() => appendToken('×')} className="py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">×</button>
            <button onClick={() => appendToken('÷')} className="py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">÷</button>

            <button onClick={() => appendToken('1')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">1</button>
            <button onClick={() => appendToken('2')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">2</button>
            <button onClick={() => appendToken('3')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">3</button>
            <button onClick={() => appendToken('+')} className="py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">+</button>
            <button onClick={() => appendToken('−')} className="py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg">−</button>

            <button onClick={() => appendToken('0')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">0</button>
            <button onClick={() => appendToken('.')} className="py-2 bg-slate-100 hover:bg-white text-slate-900 rounded-lg shadow-xs">.</button>
            <button onClick={() => appendToken('Ans')} className="py-2 bg-slate-700 hover:bg-slate-600 text-amber-300 rounded-lg text-[11px]">Ans</button>
            <button onClick={evaluateCurrent} className="col-span-2 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg shadow-md font-black text-sm">=</button>
          </div>

          {history.length > 0 && (
            <div className="pt-2 border-t border-slate-700/80 max-h-20 overflow-y-auto space-y-1">
              {history.map((h, i) => (
                <div
                  key={i}
                  onClick={() => setExpr(h.expr)}
                  className="flex justify-between text-[10px] font-mono px-2 py-0.5 rounded bg-slate-950/60 hover:bg-slate-800 cursor-pointer"
                >
                  <span className="text-slate-400 truncate max-w-[180px]">{h.expr}</span>
                  <span className="text-emerald-400 font-bold">= {h.res}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
