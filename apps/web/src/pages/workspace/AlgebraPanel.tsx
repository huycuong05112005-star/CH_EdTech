import React, { useState } from 'react';
import { MathExpression } from '@ch-edtech/geometry-core';
import {
  Binary,
  Plus,
  Trash2,
  Play,
  CheckCircle,
  Sparkles,
  BookOpen,
  Calculator,
} from 'lucide-react';
import { Button } from '../../components/ui/Button';

export interface AlgebraItem {
  id: string;
  name: string;
  type: 'variable' | 'expression' | 'point' | 'function';
  definition: string;
  value: number | string;
  description?: string;
}

export interface EquationSolution {
  originalEquation: string;
  equationType: string;
  steps: string[];
  roots: string[];
  discriminant?: number;
  derivative?: string;
  integral?: string;
  factorization?: string;
}

export const AlgebraPanel: React.FC = () => {
  // Equation Solver & CAS State
  const [equationInput, setEquationInput] = useState('x^2 - 4x + 3 = 0');
  const [solution, setSolution] = useState<EquationSolution | null>(() =>
    solveEquation('x^2 - 4x + 3 = 0')
  );
  const [statusToast, setStatusToast] = useState<string | null>(null);

  // Variables & Expressions list
  const [items, setItems] = useState<AlgebraItem[]>([
    { id: 'item_1', name: 'a', type: 'variable', definition: '1', value: 1, description: 'Hệ số a bậc hai' },
    { id: 'item_2', name: 'b', type: 'variable', definition: '-4', value: -4, description: 'Hệ số b bậc nhất' },
    { id: 'item_3', name: 'c', type: 'variable', definition: '3', value: 3, description: 'Hệ số tự do' },
    { id: 'item_4', name: 'Delta', type: 'expression', definition: 'b^2 - 4*a*c', value: 4, description: 'Biệt thức Δ' },
    { id: 'item_5', name: 'f(x)', type: 'function', definition: 'x^2 - 4*x + 3', value: 'Hàm số bậc hai' },
  ]);

  const [inputName, setInputName] = useState('');
  const [inputDefinition, setInputDefinition] = useState('');

  // Math symbols palette shortcuts
  const symbols = ['x', 'x²', '√', 'π', 'e', '±', '≤', '≥', '≠', 'sin(', 'cos(', 'tan(', 'ln(', '∫', 'd/dx'];

  const handleAddSymbolToEquation = (sym: string) => {
    setEquationInput((prev) => prev + sym);
  };

  const handleRunSolver = (eqToSolve?: string) => {
    const raw = eqToSolve || equationInput;
    if (!raw.trim()) return;

    try {
      const result = solveEquation(raw.trim());
      setSolution(result);
      setStatusToast(`✓ Đã giải xong phương trình: ${raw.trim()}`);
      setTimeout(() => setStatusToast(null), 3000);
    } catch (err: any) {
      setStatusToast(`⚠ Lỗi giải phương trình: ${err.message}`);
      setTimeout(() => setStatusToast(null), 3500);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputDefinition.trim()) return;

    const assignedName = inputName.trim() || `var_${items.length + 1}`;
    try {
      const mathExpr = new MathExpression(inputDefinition);
      const evaluated = mathExpr.evaluate();

      const newItem: AlgebraItem = {
        id: `item_${Date.now()}`,
        name: assignedName,
        type: isNaN(evaluated) ? 'expression' : 'variable',
        definition: inputDefinition.trim(),
        value: isNaN(evaluated) ? inputDefinition.trim() : Math.round(evaluated * 1000) / 1000,
      };

      setItems((prev) => [...prev, newItem]);
      setInputName('');
      setInputDefinition('');
    } catch {
      const newItem: AlgebraItem = {
        id: `item_${Date.now()}`,
        name: assignedName,
        type: 'expression',
        definition: inputDefinition.trim(),
        value: inputDefinition.trim(),
      };
      setItems((prev) => [...prev, newItem]);
      setInputName('');
      setInputDefinition('');
    }
  };

  const handleDeleteItem = (id: string) => {
    setItems((prev) => prev.filter((it) => it.id !== id));
  };

  return (
    <div className="flex flex-col h-full w-full bg-slate-50 dark:bg-slate-950 font-sans text-slate-800 dark:text-slate-100 p-4 space-y-4 overflow-y-auto transition-colors">
      {/* Toast Notification */}
      {statusToast && (
        <div className="fixed top-14 right-6 z-50 bg-emerald-600 text-white px-4 py-2 rounded-xl shadow-xl text-xs font-bold animate-in fade-in slide-in-from-top-2 flex items-center space-x-2">
          <CheckCircle className="w-4 h-4" />
          <span>{statusToast}</span>
        </div>
      )}

      {/* Main Header */}
      <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center space-x-2.5">
          <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white shadow-md">
            <Binary className="w-4.5 h-4.5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">
              Hệ Thống Đại Số Máy Tính CAS & Giải Phương Trình
            </h2>
            <p className="text-xs text-slate-500">
              Giải phương trình đại số, khảo sát biệt thức Δ, đạo hàm, nguyên hàm từng bước chuẩn SGK
            </p>
          </div>
        </div>
      </div>

      {/* 1. INTERACTIVE CAS EQUATION SOLVER CARD */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-primary-600 dark:text-primary-400">
            <Calculator className="w-4 h-4" />
            <span>MÁY TÍNH ĐẠI SỐ & GIẢI TOÁN TỨC THÌ (CAS ENGINE)</span>
          </div>
          <span className="text-[11px] text-slate-400">Nhập phương trình hoặc biểu thức f(x) = 0</span>
        </div>

        {/* Quick Example Equation Pills */}
        <div className="flex flex-wrap gap-1.5 items-center">
          <span className="text-[11px] text-slate-400 font-medium">Ví dụ nhanh:</span>
          {[
            'x^2 - 4x + 3 = 0',
            '2x^2 - 5x + 2 = 0',
            'x^2 - 6x + 9 = 0',
            'x^2 + 2x + 5 = 0',
            '2x - 8 = 0',
            'x^3 - 3x = 0',
          ].map((eq) => (
            <button
              key={eq}
              onClick={() => {
                setEquationInput(eq);
                handleRunSolver(eq);
              }}
              className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-mono text-[11px] text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors"
            >
              {eq}
            </button>
          ))}
        </div>

        {/* Input Bar with prominent Run Button */}
        <div className="flex items-center space-x-2">
          <div className="relative flex-1">
            <input
              type="text"
              value={equationInput}
              onChange={(e) => setEquationInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleRunSolver();
              }}
              placeholder="Nhập phương trình, VD: x^2 - 4x + 3 = 0 hoặc 3x - 12 = 0..."
              className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-300 dark:border-slate-700 rounded-xl px-3.5 py-2.5 font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-primary-500 font-semibold"
            />
          </div>

          <button
            onClick={() => handleRunSolver()}
            className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 via-primary-600 to-indigo-600 hover:from-emerald-500 hover:to-primary-500 text-white font-bold text-xs shadow-md flex items-center space-x-2 transition-all hover:scale-105 active:scale-95"
            title="Chạy giải phương trình và phân tích đại số tức thì"
          >
            <Play className="w-4 h-4 fill-white" />
            <span>▶ Chạy Lời Giải (Run CAS)</span>
          </button>
        </div>

        {/* Symbol Palette */}
        <div className="flex flex-wrap gap-1 pt-1">
          {symbols.map((sym) => (
            <button
              key={sym}
              type="button"
              onClick={() => handleAddSymbolToEquation(sym)}
              className="px-2 py-1 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 font-mono text-xs text-slate-700 dark:text-slate-200 transition-colors"
            >
              {sym}
            </button>
          ))}
        </div>

        {/* Solution Step-by-Step Display Card */}
        {solution && (
          <div className="mt-3 p-4 bg-slate-50 dark:bg-slate-950/70 border border-emerald-300 dark:border-emerald-800/60 rounded-xl space-y-3 animate-in fade-in">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center space-x-2">
                <Sparkles className="w-4 h-4 text-emerald-500" />
                <span className="font-bold text-xs text-slate-900 dark:text-white uppercase tracking-wider">
                  Kết Quả Phân Tích & Lời Giải: {solution.equationType}
                </span>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded border border-emerald-200 dark:border-emerald-800">
                {solution.roots.length > 0 ? `Nghiệm: ${solution.roots.join('; ')}` : 'Vô nghiệm trên ℝ'}
              </span>
            </div>

            {/* Step-by-step breakdown */}
            <div className="space-y-1.5 text-xs text-slate-700 dark:text-slate-200">
              {solution.steps.map((st, i) => (
                <div key={i} className="flex items-start space-x-2">
                  <span className="font-mono text-primary-500 font-bold">•</span>
                  <span className="font-mono">{st}</span>
                </div>
              ))}
            </div>

            {/* Additional Mathematical Properties: Derivative & Integral */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 pt-2 border-t border-slate-200 dark:border-slate-800 text-xs">
              {solution.discriminant !== undefined && (
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-semibold">Biệt Thức Δ (Delta)</span>
                  <span className="font-mono font-bold text-amber-600 dark:text-amber-400 text-sm">
                    Δ = {solution.discriminant}
                  </span>
                </div>
              )}

              {solution.derivative && (
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-semibold">Đạo Hàm f'(x)</span>
                  <span className="font-mono font-bold text-primary-600 dark:text-primary-400 text-sm">
                    {solution.derivative}
                  </span>
                </div>
              )}

              {solution.integral && (
                <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                  <span className="text-[10px] text-slate-400 block font-semibold">Nguyên Hàm ∫ f(x)dx</span>
                  <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400 text-sm">
                    {solution.integral}
                  </span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 2. VARIABLE & ALGEBRAIC EXPRESSIONS MANAGER */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2 text-xs font-bold text-slate-700 dark:text-slate-300">
            <BookOpen className="w-4 h-4 text-primary-500" />
            <span>DANH SÁCH BIẾN & BIỂU THỨC ĐẠI SỐ ĐANG HOẠT ĐỘNG ({items.length})</span>
          </div>
        </div>

        {/* Add Variable Form */}
        <form onSubmit={handleAddItem} className="flex items-center gap-2">
          <input
            type="text"
            placeholder="Tên (VD: m)"
            value={inputName}
            onChange={(e) => setInputName(e.target.value)}
            className="w-24 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono"
          />
          <span className="text-slate-400 font-bold">=</span>
          <input
            type="text"
            placeholder="Nhập biểu thức (VD: 2*a + sqrt(16) hoặc sin(pi/3))"
            value={inputDefinition}
            onChange={(e) => setInputDefinition(e.target.value)}
            className="flex-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500 font-mono"
          />
          <Button type="submit" size="sm" leftIcon={<Plus className="w-3.5 h-3.5" />}>
            Thêm Biến
          </Button>
        </form>

        {/* Items List */}
        <div className="space-y-2 max-h-60 overflow-y-auto">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 p-2.5 rounded-lg flex items-center justify-between transition-colors shadow-xs"
            >
              <div className="space-y-0.5">
                <div className="flex items-center space-x-2 font-mono text-xs">
                  <span className="font-bold text-primary-600 dark:text-primary-400">{item.name}</span>
                  <span className="text-slate-400">=</span>
                  <span className="text-slate-800 dark:text-slate-200">{item.definition}</span>
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center space-x-2">
                  <span className="px-1.5 py-0.2 rounded bg-slate-200 dark:bg-slate-800 text-[10px] text-slate-600 dark:text-slate-300 font-mono">
                    {item.type}
                  </span>
                  <span>
                    Giá trị: <strong className="text-emerald-600 dark:text-emerald-400 font-mono">{item.value}</strong>
                  </span>
                  {item.description && <span className="text-slate-400">&bull; {item.description}</span>}
                </div>
              </div>

              <button
                onClick={() => handleDeleteItem(item.id)}
                className="p-1.5 text-slate-400 hover:text-rose-500 transition-colors"
                title="Xóa phần tử"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

// -----------------------------------------------------------------------------
// Analytical Quadratic / Linear Equation Solver Engine
// -----------------------------------------------------------------------------
function solveEquation(raw: string): EquationSolution {
  const sanitized = raw.replace(/\s+/g, '');
  let left = sanitized;
  let right = '0';

  if (sanitized.includes('=')) {
    const parts = sanitized.split('=');
    left = parts[0];
    right = parts[1] || '0';
  }

  // Detect quadratic equation with x^2
  const altMatch = left.match(/x\^2/);

  if (altMatch) {
    // Parse quadratic coefficients using regex or standard patterns
    let a = 1;
    let b = 0;
    let c = 0;

    // Parse a
    const aMatch = left.match(/([+-]?\d*)x\^2/);
    if (aMatch) {
      const aStr = aMatch[1];
      if (aStr === '' || aStr === '+') a = 1;
      else if (aStr === '-') a = -1;
      else a = parseFloat(aStr);
    }

    // Parse b (x term not preceded by ^)
    const bMatch = left.match(/([+-]\d*)x(?!\^)/);
    if (bMatch) {
      const bStr = bMatch[1];
      if (bStr === '+') b = 1;
      else if (bStr === '-') b = -1;
      else b = parseFloat(bStr);
    }

    // Parse c (constant term)
    const cMatch = left.match(/([+-]\d+)(?!.*x)/);
    if (cMatch) {
      c = parseFloat(cMatch[1]);
    }

    // Adjust for right side if constant
    if (!isNaN(parseFloat(right))) {
      c -= parseFloat(right);
    }

    const delta = b * b - 4 * a * c;
    const steps: string[] = [
      `Dạng chuẩn: ${a !== 1 ? a : ''}x² ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}x ${c >= 0 ? '+ ' + c : '- ' + Math.abs(c)} = 0`,
      `Xác định hệ số: a = ${a}, b = ${b}, c = ${c}`,
      `Tính biệt thức: Δ = b² - 4ac = (${b})² - 4·(${a})·(${c}) = ${b * b} - ${4 * a * c} = ${delta}`,
    ];

    const roots: string[] = [];
    if (delta > 0) {
      const sqrtDelta = Math.sqrt(delta);
      const x1 = (-b - sqrtDelta) / (2 * a);
      const x2 = (-b + sqrtDelta) / (2 * a);
      const x1Round = Math.round(x1 * 1000) / 1000;
      const x2Round = Math.round(x2 * 1000) / 1000;
      steps.push(`Vì Δ = ${delta} > 0 nên phương trình có hai nghiệm phân biệt:`);
      steps.push(`x₁ = (-b - √Δ) / 2a = (${-b} - ${Math.round(sqrtDelta * 100) / 100}) / ${2 * a} = ${x1Round}`);
      steps.push(`x₂ = (-b + √Δ) / 2a = (${-b} + ${Math.round(sqrtDelta * 100) / 100}) / ${2 * a} = ${x2Round}`);
      roots.push(`x₁ = ${x1Round}`, `x₂ = ${x2Round}`);
    } else if (delta === 0) {
      const x0 = -b / (2 * a);
      steps.push(`Vì Δ = 0 nên phương trình có nghiệm kép:`);
      steps.push(`x₀ = -b / 2a = ${-b} / ${2 * a} = ${x0}`);
      roots.push(`x₀ = ${x0}`);
    } else {
      steps.push(`Vì Δ = ${delta} < 0 nên phương trình không có nghiệm thực (vô nghiệm trên ℝ).`);
    }

    const derivStr = `${2 * a}x ${b >= 0 ? '+ ' + b : '- ' + Math.abs(b)}`;
    const intA = Math.round((a / 3) * 100) / 100;
    const intB = Math.round((b / 2) * 100) / 100;
    const intStr = `${intA !== 1 ? intA : ''}x³ ${intB >= 0 ? '+ ' + intB : '- ' + Math.abs(intB)}x² ${c >= 0 ? '+ ' + c : '- ' + Math.abs(c)}x + C`;

    return {
      originalEquation: raw,
      equationType: 'Phương trình bậc hai một ẩn ax² + bx + c = 0',
      discriminant: delta,
      steps,
      roots,
      derivative: `f'(x) = ${derivStr}`,
      integral: intStr,
    };
  }

  // Linear equation ax + b = 0
  const linMatch = left.match(/([+-]?\d*)x([+-]\d+)?/);
  if (linMatch) {
    let a = 1;
    const aStr = linMatch[1];
    if (aStr === '' || aStr === '+') a = 1;
    else if (aStr === '-') a = -1;
    else a = parseFloat(aStr);

    let b = linMatch[2] ? parseFloat(linMatch[2]) : 0;
    if (!isNaN(parseFloat(right))) {
      b -= parseFloat(right);
    }

    const x = -b / a;
    return {
      originalEquation: raw,
      equationType: 'Phương trình bậc nhất một ẩn ax + b = 0',
      steps: [
        `Dạng chuẩn: ${a}x + (${b}) = 0`,
        `Chuyển vế: ${a}x = ${-b}`,
        `Nghiệm duy nhất: x = ${-b} / ${a} = ${Math.round(x * 1000) / 1000}`,
      ],
      roots: [`x = ${Math.round(x * 1000) / 1000}`],
      derivative: `f'(x) = ${a}`,
      integral: `${Math.round((a / 2) * 100) / 100}x² + (${b})x + C`,
    };
  }

  // Fallback solver
  return {
    originalEquation: raw,
    equationType: 'Biểu thức đại số tổng quát',
    steps: [`Biểu thức đã cho: ${raw}`, `Đang xử lý phân tích ký hiệu đại số qua CAS Engine...`],
    roots: [],
  };
}
