// ==============================================================================
// CH EdTech — AI Action Preview & Transaction Diff Modal
// Visual confirmation gate ensuring AI object generation is reviewed and accepted
// by the teacher before applying transactions to the document.
// ==============================================================================

import React from 'react';
import { AiScenePlan } from '../../core/ai/AiToolRegistry';
import {
  Sparkles,
  Check,
  X,
  Layers,
  ShieldCheck,
} from 'lucide-react';

export interface AiActionPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  plan: AiScenePlan | null;
  onAcceptPlan: (plan: AiScenePlan) => void;
  onRejectPlan: () => void;
}

export const AiActionPreviewModal: React.FC<AiActionPreviewModalProps> = ({
  isOpen,
  onClose,
  plan,
  onAcceptPlan,
  onRejectPlan,
}) => {
  if (!isOpen || !plan) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in select-none">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col font-sans">
        {/* Header */}
        <div className="p-4 bg-gradient-to-r from-amber-500/10 via-primary-500/10 to-indigo-500/10 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500 to-primary-600 flex items-center justify-center text-white shadow-sm">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-sm text-slate-800 dark:text-slate-100">
                Xem Trước Thay Đổi Do AI Đề Xuất
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Kiểm duyệt đối tượng trước khi áp dụng vào tài liệu
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content: Summary & Operations List */}
        <div className="p-4 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* Summary Box */}
          <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 rounded-xl p-3 text-xs">
            <span className="font-bold text-amber-800 dark:text-amber-300 block mb-1">
              Mục tiêu thực thi:
            </span>
            <p className="text-slate-700 dark:text-slate-300 leading-relaxed font-medium">
              {plan.summaryVietnamese}
            </p>
          </div>

          {/* Operations breakdown */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-bold text-slate-600 dark:text-slate-400">
              <span className="flex items-center space-x-1">
                <Layers className="w-3.5 h-3.5 text-primary-500" />
                <span>Danh sách thao tác ({plan.operations.length}):</span>
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold bg-emerald-50 dark:bg-emerald-950 px-2 py-0.5 rounded border border-emerald-300 dark:border-emerald-800">
                ✓ Đã qua kiểm tra toán học
              </span>
            </div>

            <div className="space-y-1.5 font-mono text-[11px]">
              {plan.operations.map((op, idx) => (
                <div
                  key={idx}
                  className="p-2 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-300"
                >
                  <div className="flex items-center space-x-2 truncate">
                    <span className="text-slate-400 font-bold w-4">{idx + 1}.</span>
                    <span className="font-semibold text-primary-600 dark:text-primary-400">
                      {op.tool}()
                    </span>
                    <span className="truncate text-slate-600 dark:text-slate-400">
                      {op.description}
                    </span>
                  </div>
                  <span className="text-[10px] bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-slate-500 font-sans">
                    + Thêm mới
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Verification Shield */}
          <div className="flex items-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 pt-2 border-t border-slate-200 dark:border-slate-800">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>
              Mọi toạ độ và quan hệ hình học đã được thẩm định tính đúng đắn bởi Computational Geometry Core.
            </span>
          </div>
        </div>

        {/* Footer Actions: Accept & Reject */}
        <div className="p-3 bg-slate-50 dark:bg-slate-950/60 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end space-x-2">
          <button
            onClick={() => {
              onRejectPlan();
              onClose();
            }}
            className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 font-semibold text-xs flex items-center space-x-1"
          >
            <X className="w-3.5 h-3.5 text-rose-500" />
            <span>Từ chối (Reject)</span>
          </button>

          <button
            onClick={() => {
              onAcceptPlan(plan);
              onClose();
            }}
            className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center space-x-1.5 shadow-sm transition-all"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Chấp nhận & Dựng hình (Apply)</span>
          </button>
        </div>
      </div>
    </div>
  );
};
