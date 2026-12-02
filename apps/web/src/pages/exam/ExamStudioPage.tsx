// ==============================================================================
// CH EdTech — Dedicated Standalone Exam & Curriculum Studio (A4 Multi-Page)
// Pure Pedagogical Page Layout: Questions, Options, Points, SGK Step-by-Step Solutions,
// Math Formulas (KaTeX), Word & PDF Print Export.
// Inspired by hocthatgioi.vn but with deeper mathematical capabilities.
// ==============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageDocumentEditor } from '../workspace/PageDocumentEditor';
import {
  UnifiedMathematicalDocument,
  UnifiedDocumentFactory,
} from '../../core/document/UnifiedDocModel';
import { AiAssistantDrawer } from '../workspace/AiAssistantDrawer';
import { AiActionPreviewModal } from '../../components/workspace/AiActionPreviewModal';
import { AiScenePlan } from '../../core/ai/AiToolRegistry';
import { ThemeToggle } from '../../components/ThemeToggle';
import {
  ArrowLeft,
  Sparkles,
  Printer,
  FileDown,
  Box,
  Layers,
} from 'lucide-react';

export const ExamStudioPage: React.FC = () => {
  const navigate = useNavigate();

  const [document, setDocument] = useState<UnifiedMathematicalDocument>(() =>
    UnifiedDocumentFactory.createDefault('ĐỀ KIỂM TRA HÌNH HỌC KHÔNG GIAN 11 — CH EDTECH')
  );

  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [aiPreviewPlan, setAiPreviewPlan] = useState<AiScenePlan | null>(null);
  const [isAiPreviewModalOpen, setIsAiPreviewModalOpen] = useState(false);

  const handleAcceptAiPlan = (plan: AiScenePlan) => {
    plan.operations.forEach((op) => {
      if (op.tool === 'create_question') {
        setDocument((prev) => ({
          ...prev,
          pageDocument: {
            ...prev.pageDocument,
            blocks: [
              ...prev.pageDocument.blocks,
              {
                id: `q_${Date.now()}_${Math.random()}`,
                type: 'question',
                pageNumber: 1,
                questionNumber:
                  prev.pageDocument.blocks.filter((b) => b.type === 'question').length + 1,
                points: op.params.points || 2.0,
                difficulty: op.params.difficulty || 'application',
                content: op.params.content,
                options: op.params.options,
                correctOptionIndex: op.params.correctOptionIndex,
              },
            ],
          },
        }));
      }
    });
    setIsAiPreviewModalOpen(false);
  };

  const handleExportWord = () => {
    // Generate clean HTML formatted document for Microsoft Word export (.doc)
    const blocksHtml = document.pageDocument.blocks
      .map((b) => {
        if (b.type === 'heading') return `<h2 style="text-align: center; color: #1e3a8a;">${(b as any).text}</h2>`;
        if (b.type === 'paragraph') return `<p style="font-size: 13pt; line-height: 1.6;">${(b as any).content}</p>`;
        if (b.type === 'question') {
          const q = b as any;
          const opts = q.options ? q.options.map((o: string) => `<div style="padding: 4px 0;">${o}</div>`).join('') : '';
          return `<div style="margin: 16px 0; font-size: 12pt;"><strong>Câu ${q.questionNumber} (${q.points}đ):</strong> ${q.content}<div style="margin-left: 20px;">${opts}</div></div>`;
        }
        if (b.type === 'step_solution') {
          const s = b as any;
          const steps = s.steps.map((st: any) => `<div><strong>Bước ${st.stepNumber}:</strong> ${st.heading}<br/><em>${st.description}</em></div>`).join('');
          return `<div style="background-color: #f0fdf4; border: 1px solid #86efac; padding: 12px; margin: 12px 0;"><strong>${s.title}</strong>${steps}<p><strong>${s.finalAnswer}</strong></p></div>`;
        }
        return '';
      })
      .join('');

    const htmlContent = `
      <html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
      <head><meta charset='utf-8'><title>${document.metadata.title}</title>
      <style>
        body { font-family: 'Times New Roman', serif; margin: 2cm; }
        h1, h2 { font-family: 'Times New Roman', serif; }
      </style>
      </head>
      <body>
        <div style="text-align: center; font-weight: bold; font-size: 14pt; margin-bottom: 24px;">
          ${document.pageDocument.headerTitle}
        </div>
        ${blocksHtml}
      </body>
      </html>
    `;

    const blob = new Blob(['\ufeff' + htmlContent], { type: 'application/msword' });
    const url = URL.createObjectURL(blob);
    const a = window.document.createElement('a');
    a.href = url;
    a.download = `de_thi_ch_edtech_${Date.now()}.doc`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-100 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans transition-colors">
      {/* 1. Master Header (Dedicated Exam Studio) */}
      <header className="h-12 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between shrink-0 z-20 shadow-xs">
        {/* Brand & Back Button */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => navigate('/')}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            title="Quay lại Trang Chủ"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg bg-emerald-600 flex items-center justify-center text-white shadow-xs">
              <Layers className="w-4 h-4" />
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <span className="font-bold text-sm text-slate-900 dark:text-white">
                  CH EdTech &bull; Studio Soạn Đề A4
                </span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-800 font-semibold px-1.5 py-0.2 rounded">
                  Đã lưu tự động ✓
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Center: Document Title Input */}
        <div className="hidden md:flex items-center space-x-2 max-w-md w-full">
          <input
            type="text"
            value={document.metadata.title}
            onChange={(e) =>
              setDocument({
                ...document,
                metadata: { ...document.metadata, title: e.target.value },
              })
            }
            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-semibold text-center text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-1 focus:ring-primary-500 truncate"
            title="Nhấn để đổi tiêu đề đề thi"
          />
        </div>

        {/* Right Actions: AI Soạn Đề, Xuất Word, In Ấn, Mở Bảng Vẽ 3D */}
        <div className="flex items-center space-x-2">
          {/* Link to 3D Drawing Studio */}
          <button
            onClick={() => navigate('/workspace?mode=geometry-3d')}
            className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            title="Mở Bảng Vẽ & Không Gian 3D để tạo hình vẽ nhúng"
          >
            <Box className="w-3.5 h-3.5 text-primary-500" />
            <span className="hidden sm:inline">Bảng Vẽ 3D</span>
          </button>

          {/* AI Soạn Đề Assistant */}
          <button
            onClick={() => setShowAiDrawer(true)}
            className="px-3 py-1.5 bg-gradient-to-r from-amber-500 to-primary-600 hover:opacity-90 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-opacity"
            title="Yêu cầu AI viết đề kiểm tra và sinh lời giải SGK"
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI Soạn Đề</span>
          </button>

          {/* Xuất Word */}
          <button
            onClick={handleExportWord}
            className="px-3 py-1.5 bg-blue-50 dark:bg-blue-950/60 border border-blue-300 dark:border-blue-800 text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            title="Xuất file Word (.doc) giữ nguyên định dạng đề thi"
          >
            <FileDown className="w-3.5 h-3.5 text-blue-500" />
            <span className="hidden sm:inline">Xuất Word</span>
          </button>

          {/* In / Xuất PDF */}
          <button
            onClick={() => window.print()}
            className="px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors shadow-xs"
            title="In ấn hoặc lưu dạng PDF chuẩn trang A4"
          >
            <Printer className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            <span className="hidden sm:inline">In / PDF</span>
          </button>

          <ThemeToggle variant="icon" />
        </div>
      </header>

      {/* 2. Main Page Layout Viewport */}
      <div className="flex-1 flex overflow-hidden">
        <PageDocumentEditor
          document={document}
          onUpdateDocument={setDocument}
          onOpenAiAssistant={() => setShowAiDrawer(true)}
          onSwitchTo3D={() => navigate('/workspace?mode=geometry-3d')}
          onSwitchToBoard={() => navigate('/workspace?mode=freeform-draw')}
        />
      </div>

      {/* 3. AI Assistant Drawer */}
      <AiAssistantDrawer
        isOpen={showAiDrawer}
        onClose={() => setShowAiDrawer(false)}
        onPlanGenerated={(plan) => {
          setAiPreviewPlan(plan);
          setIsAiPreviewModalOpen(true);
        }}
      />

      {/* 4. AI Action Preview Confirmation Modal */}
      <AiActionPreviewModal
        isOpen={isAiPreviewModalOpen}
        onClose={() => setIsAiPreviewModalOpen(false)}
        plan={aiPreviewPlan}
        onAcceptPlan={handleAcceptAiPlan}
        onRejectPlan={() => setAiPreviewPlan(null)}
      />
    </div>
  );
};
