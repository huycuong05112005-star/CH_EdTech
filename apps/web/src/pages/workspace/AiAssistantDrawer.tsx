import React, { useState } from 'react';
import { api, AiMathSolution, GeometryCommand } from '../../lib/api';
import { useThemeStore } from '../../store/themeStore';
import { AiMathematicalPlanner, AiScenePlan } from '../../core/ai/AiToolRegistry';
import {
  Sparkles,
  Send,
  Loader2,
  CheckCircle,
  X,
  Layers,
  Check,
  ChevronRight,
} from 'lucide-react';

interface AiAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyCommands?: (commands: GeometryCommand[]) => void;
  onPlanGenerated?: (plan: AiScenePlan) => void;
}

export const AiAssistantDrawer: React.FC<AiAssistantDrawerProps> = ({
  isOpen,
  onClose,
  onApplyCommands,
  onPlanGenerated,
}) => {
  const { theme } = useThemeStore();
  const isDark = theme === 'dark';

  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [solution, setSolution] = useState<AiMathSolution | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [applied, setApplied] = useState(false);

  const quickPrompts = [
    'Vẽ tam giác ABC có đường cao AH vuông góc với BC',
    'Dựng hình chóp S.ABCD và tô màu mặt đáy',
    'Vẽ đồ thị hàm số y = x^2 - 4x + 3',
    'Soạn đề kiểm tra hình học không gian 11',
  ];

  const handleSolve = async (promptText: string) => {
    if (!promptText.trim()) return;
    try {
      setLoading(true);
      setError(null);
      setApplied(false);

      // 1. Generate Verifiable AI Scene Plan via Tool Registry
      const plan = AiMathematicalPlanner.planFromPrompt(promptText.trim());
      if (onPlanGenerated) {
        onPlanGenerated(plan);
      }

      // 2. Request backend solver if available, fallback to client-side mathematical engine
      const res = await api.ai.solve(promptText.trim()).catch(() => null);
      if (res && res.commands && res.commands.length > 0) {
        setSolution(res);
      } else {
        const clientSol = AiMathematicalPlanner.solveProblem(promptText.trim());
        setSolution(clientSol);
      }
    } catch (err: any) {
      setError(err.message || 'Không thể kết nối đến AI Math Agent');
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (solution && solution.commands && onApplyCommands) {
      onApplyCommands(solution.commands);
      setApplied(true);
      setTimeout(() => setApplied(false), 2500);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className={`fixed top-14 right-0 bottom-0 w-80 sm:w-96 border-l shadow-2xl z-40 flex flex-col transition-colors animate-in slide-in-from-right duration-200 ${
        isDark ? 'bg-slate-900 border-slate-800 text-slate-100' : 'bg-white border-slate-200 text-slate-800'
      }`}
    >
      {/* Drawer Header */}
      <div className={`p-3.5 border-b flex items-center justify-between shrink-0 ${
        isDark ? 'border-slate-800' : 'border-slate-200'
      }`}>
        <div className="flex items-center space-x-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-amber-500 to-primary-500 flex items-center justify-center text-white shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className="font-bold text-xs leading-none text-slate-900 dark:text-white">
              AI Trợ Lý Toán Học
            </h3>
            <span className="text-[10px] text-slate-500 dark:text-slate-400">
              Giải toán & Kiểm chứng hình học
            </span>
          </div>
        </div>

        <button
          onClick={onClose}
          className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs">
        {/* Quick Prompts */}
        {!solution && !loading && (
          <div className="space-y-2">
            <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">
              Gợi ý bài toán:
            </span>
            {quickPrompts.map((qp, i) => (
              <button
                key={i}
                type="button"
                onClick={() => {
                  setPrompt(qp);
                  handleSolve(qp);
                }}
                className={`w-full text-left p-2.5 rounded-xl border text-[11px] leading-relaxed transition-all flex items-start space-x-2 ${
                  isDark
                    ? 'bg-slate-950/60 border-slate-800 hover:border-slate-700 text-slate-300'
                    : 'bg-slate-50 border-slate-200 hover:border-slate-300 text-slate-700'
                }`}
              >
                <ChevronRight className="w-3.5 h-3.5 text-primary-500 shrink-0 mt-0.5" />
                <span>{qp}</span>
              </button>
            ))}
          </div>
        )}

        {/* Loading Spinner */}
        {loading && (
          <div className="p-8 text-center space-y-2">
            <Loader2 className="w-6 h-6 animate-spin text-primary-500 mx-auto" />
            <p className="text-xs text-slate-500">Đang phân tích bài toán & giải thuật hình học...</p>
          </div>
        )}

        {/* Error message */}
        {error && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-600 dark:text-rose-400 text-xs">
            {error}
          </div>
        )}

        {/* Solution View */}
        {solution && (
          <div className="space-y-3.5 animate-in fade-in">
            {/* Topic & Verified Badge */}
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded-md bg-primary-500/10 text-primary-600 dark:text-primary-400 text-[10px] font-bold border border-primary-500/20 uppercase font-mono">
                {solution.topic}
              </span>
              {solution.verified && (
                <span className="text-[10px] font-semibold text-emerald-600 dark:text-emerald-400 flex items-center space-x-1">
                  <CheckCircle className="w-3.5 h-3.5" />
                  <span>Đã kiểm chứng toán học</span>
                </span>
              )}
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed font-medium">
              {solution.explanation}
            </p>

            {/* Step-by-step list */}
            <div className={`p-3 rounded-xl border space-y-2 ${
              isDark ? 'bg-slate-950/80 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}>
              <h4 className="font-bold text-[11px] text-slate-700 dark:text-slate-300">
                Các bước giải chi tiết:
              </h4>
              <ul className="space-y-1.5 text-[11px] text-slate-600 dark:text-slate-400 leading-snug">
                {solution.steps.map((st, idx) => (
                  <li key={idx} className="flex items-start space-x-1.5">
                    <span className="text-primary-500 font-bold">&bull;</span>
                    <span>{st}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Final Answer */}
            {solution.finalAnswer && (
              <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs">
                <span className="font-bold text-emerald-700 dark:text-emerald-300 block mb-0.5">
                  Kết quả:
                </span>
                <span className="text-emerald-600 dark:text-emerald-400 font-mono text-[11px]">
                  {solution.finalAnswer}
                </span>
              </div>
            )}

            {/* Apply to Board Button */}
            {solution.commands && solution.commands.length > 0 && (
              <button
                type="button"
                onClick={handleApply}
                disabled={applied}
                className="w-full py-2.5 px-3 rounded-xl font-bold text-xs bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-md flex items-center justify-center space-x-2 transition-all disabled:opacity-75"
              >
                {applied ? (
                  <>
                    <Check className="w-4 h-4 text-white" />
                    <span>Đã vẽ lên bảng số!</span>
                  </>
                ) : (
                  <>
                    <Layers className="w-4 h-4" />
                    <span>Áp dụng hình vẽ vào Bảng số ({solution.commands.length} lệnh)</span>
                  </>
                )}
              </button>
            )}
          </div>
        )}
      </div>

      {/* Input Prompt Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSolve(prompt);
        }}
        className={`p-3 border-t shrink-0 flex items-center space-x-2 ${
          isDark ? 'border-slate-800 bg-slate-900' : 'border-slate-200 bg-white'
        }`}
      >
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="Nhập yêu cầu toán học..."
          className={`flex-1 rounded-xl px-3 py-2 text-xs border focus:outline-none focus:ring-1 focus:ring-primary-500 ${
            isDark
              ? 'bg-slate-950 border-slate-700 text-slate-200'
              : 'bg-slate-50 border-slate-300 text-slate-800'
          }`}
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          className="p-2 rounded-xl bg-primary-600 hover:bg-primary-500 text-white disabled:opacity-50 transition-colors shadow-sm"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
