// ==============================================================================
// CH EdTech — Professional Curriculum & Exam Authoring Studio (A4 Page Document)
// True Page Layout: Multi-Page A4/A3, Question Blocks, SGK Step Solutions,
// Live Embedded Interactive 3D Solids, Formulas & PDF Print Export.
// ==============================================================================

import React, { useState } from 'react';
import {
  UnifiedMathematicalDocument,
  DocumentBlock,
  QuestionBlock,
  StepSolutionBlock,
  HeadingBlock,
  ParagraphBlock,
} from '../../core/document/UnifiedDocModel';
import {
  FileText,
  Trash2,
  Printer,
  Sparkles,
  ChevronUp,
  ChevronDown,
  HelpCircle,
  CheckCircle2,
  BookOpen,
  Box,
  PenTool,
} from 'lucide-react';

export interface PageDocumentEditorProps {
  document: UnifiedMathematicalDocument;
  onUpdateDocument: (doc: UnifiedMathematicalDocument) => void;
  onOpenAiAssistant?: () => void;
  onSwitchTo3D?: () => void;
  onSwitchToBoard?: () => void;
}

export const PageDocumentEditor: React.FC<PageDocumentEditorProps> = ({
  document: doc,
  onUpdateDocument,
  onOpenAiAssistant,
  onSwitchTo3D,
  onSwitchToBoard,
}) => {
  const [activeBlockId, setActiveBlockId] = useState<string | null>(null);
  const [currentPage] = useState<number>(1);

  const blocks = doc.pageDocument.blocks;

  const handleUpdateBlock = (blockId: string, updates: Partial<DocumentBlock>) => {
    const updatedBlocks = blocks.map((b) => (b.id === blockId ? ({ ...b, ...updates } as DocumentBlock) : b));
    onUpdateDocument({
      ...doc,
      pageDocument: {
        ...doc.pageDocument,
        blocks: updatedBlocks,
      },
    });
  };

  const handleAddQuestion = () => {
    const questionsCount = blocks.filter((b) => b.type === 'question').length;
    const newQ: QuestionBlock = {
      id: `q_${Date.now()}`,
      type: 'question',
      pageNumber: currentPage,
      questionNumber: questionsCount + 1,
      points: 2.0,
      difficulty: 'application',
      content: 'Nhập nội dung câu hỏi mới tại đây (hỗ trợ công thức KaTeX như $S = \\pi R^2$, $SO \\perp (ABCD)$)...',
      options: [
        'A. Phương án thứ nhất',
        'B. Phương án thứ hai',
        'C. Phương án thứ ba',
        'D. Phương án thứ tư',
      ],
      correctOptionIndex: 0,
    };

    onUpdateDocument({
      ...doc,
      pageDocument: {
        ...doc.pageDocument,
        blocks: [...blocks, newQ],
      },
    });
    setActiveBlockId(newQ.id);
  };

  const handleAddSolution = (targetQId: string) => {
    const targetQ = blocks.find((b) => b.id === targetQId) as QuestionBlock | undefined;
    const newSol: StepSolutionBlock = {
      id: `sol_${Date.now()}`,
      type: 'step_solution',
      pageNumber: currentPage,
      targetQuestionId: targetQId,
      title: `Lời giải chi tiết cho Câu ${targetQ?.questionNumber || 1}`,
      steps: [
        {
          stepNumber: 1,
          heading: 'Phân tích giả thiết và dựng hình',
          description: 'Từ các giả thiết đã cho, xác định các mối quan hệ song song và vuông góc.',
          mathLatex: 'SO \\perp (ABCD) \\implies SO \\perp OA',
        },
        {
          stepNumber: 2,
          heading: 'Áp dụng công thức và tính toán',
          description: 'Tính toán diện tích thiết diện hoặc thể tích khối đa diện.',
          mathLatex: 'V = \\frac{1}{3} S_{đáy} \\cdot h',
        },
      ],
      finalAnswer: 'Kết luận: Đáp án đúng là A.',
    };

    onUpdateDocument({
      ...doc,
      pageDocument: {
        ...doc.pageDocument,
        blocks: [...blocks, newSol],
      },
    });
    setActiveBlockId(newSol.id);
  };

  const handleDeleteBlock = (blockId: string) => {
    onUpdateDocument({
      ...doc,
      pageDocument: {
        ...doc.pageDocument,
        blocks: blocks.filter((b) => b.id !== blockId),
      },
    });
    if (activeBlockId === blockId) setActiveBlockId(null);
  };

  const handleMoveBlock = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= blocks.length) return;
    const newBlocks = [...blocks];
    const temp = newBlocks[index];
    newBlocks[index] = newBlocks[targetIndex];
    newBlocks[targetIndex] = temp;
    onUpdateDocument({
      ...doc,
      pageDocument: {
        ...doc.pageDocument,
        blocks: newBlocks,
      },
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="flex-1 flex overflow-hidden bg-slate-200 dark:bg-slate-950 text-slate-800 dark:text-slate-100 font-sans">
      {/* 1. Left Document Structure & Outline Sidebar */}
      <aside className="w-72 border-r border-slate-300 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col shrink-0 select-none text-xs">
        {/* Sidebar Header */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center space-x-2 font-bold text-slate-800 dark:text-slate-100">
            <FileText className="w-4 h-4 text-primary-500" />
            <span>Cấu Trúc Tài Liệu A4</span>
          </div>
          <span className="text-[10px] bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400 font-bold px-1.5 py-0.5 rounded border border-primary-300 dark:border-primary-800">
            {doc.pageDocument.pageFormat}
          </span>
        </div>

        {/* Action: Add Blocks */}
        <div className="p-3 border-b border-slate-200 dark:border-slate-800 space-y-1.5 bg-slate-50 dark:bg-slate-950/40">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Thêm Thành Phần:</span>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              onClick={handleAddQuestion}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-500 rounded-md font-semibold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5 transition-all text-[11px] shadow-xs"
            >
              <HelpCircle className="w-3.5 h-3.5 text-primary-500" />
              <span>+ Câu hỏi</span>
            </button>
            <button
              onClick={() => {
                const newHeading: HeadingBlock = {
                  id: `hd_${Date.now()}`,
                  type: 'heading',
                  level: 2,
                  text: 'PHẦN II: BÀI TẬP TỰ LUẬN & DỰNG HÌNH',
                  pageNumber: currentPage,
                  align: 'left',
                };
                onUpdateDocument({
                  ...doc,
                  pageDocument: {
                    ...doc.pageDocument,
                    blocks: [...blocks, newHeading],
                  },
                });
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-primary-500 rounded-md font-semibold text-slate-700 dark:text-slate-200 flex items-center space-x-1.5 transition-all text-[11px] shadow-xs"
            >
              <BookOpen className="w-3.5 h-3.5 text-amber-500" />
              <span>+ Tiêu đề mục</span>
            </button>
          </div>
        </div>

        {/* Outline List */}
        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {blocks.map((b, idx) => (
            <div
              key={b.id}
              onClick={() => setActiveBlockId(b.id)}
              className={`p-2 rounded-lg border cursor-pointer transition-all flex items-center justify-between text-xs ${
                activeBlockId === b.id
                  ? 'bg-primary-50 dark:bg-primary-950/50 border-primary-500 text-primary-800 dark:text-primary-300 shadow-xs font-semibold'
                  : 'bg-white dark:bg-slate-800/60 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center space-x-2 truncate">
                <span className="font-mono text-[10px] text-slate-400 w-4">{idx + 1}.</span>
                <span className="truncate">
                  {b.type === 'heading' && `🏷️ ${(b as HeadingBlock).text}`}
                  {b.type === 'paragraph' && '📝 Đoạn văn bản'}
                  {b.type === 'question' && `❓ Câu ${(b as QuestionBlock).questionNumber}`}
                  {b.type === 'step_solution' && '💡 Lời giải SGK'}
                  {b.type === 'math_formula' && '📐 Công thức toán'}
                  {b.type === 'figure_embed' && '🎲 Hình học nhúng'}
                </span>
              </div>
              <div className="flex items-center space-x-0.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveBlock(idx, 'up');
                  }}
                  disabled={idx === 0}
                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <ChevronUp className="w-3 h-3" />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleMoveBlock(idx, 'down');
                  }}
                  disabled={idx === blocks.length - 1}
                  className="p-1 text-slate-400 hover:text-slate-700 disabled:opacity-30"
                >
                  <ChevronDown className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Sidebar Footer: AI Document Assistant & Print */}
        <div className="p-3 border-t border-slate-200 dark:border-slate-800 space-y-2 bg-slate-50 dark:bg-slate-950/60">
          <button
            onClick={onOpenAiAssistant}
            className="w-full py-2 bg-gradient-to-r from-amber-500 to-primary-600 hover:opacity-90 text-white rounded-lg font-bold text-xs flex items-center justify-center space-x-2 shadow-xs transition-opacity"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Soạn Đề & Lời Giải Tự Động</span>
          </button>
          <button
            onClick={handlePrint}
            className="w-full py-1.5 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700 rounded-lg font-semibold text-xs flex items-center justify-center space-x-1.5 transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In Ấn / Xuất PDF Trang Chuẩn</span>
          </button>
          <div className="grid grid-cols-2 gap-1.5 pt-1 border-t border-slate-200 dark:border-slate-800">
            {onSwitchTo3D && (
              <button
                onClick={onSwitchTo3D}
                className="py-1 px-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-[10px] font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center space-x-1"
                title="Mở Không Gian 3D Studio"
              >
                <Box className="w-3 h-3 text-primary-500" />
                <span>Mở 3D Studio</span>
              </button>
            )}
            {onSwitchToBoard && (
              <button
                onClick={onSwitchToBoard}
                className="py-1 px-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 rounded text-[10px] font-semibold text-slate-600 dark:text-slate-300 flex items-center justify-center space-x-1"
                title="Mở Bảng Sáng Tạo Vô Hạn"
              >
                <PenTool className="w-3 h-3 text-indigo-500" />
                <span>Bảng Vẽ Vô Hạn</span>
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* 2. Central Multi-Page A4 Canvas Viewport */}
      <main className="flex-1 overflow-y-auto p-8 flex flex-col items-center select-text">
        {/* Master A4 Page Sheet */}
        <div
          className="w-[794px] min-h-[1123px] bg-white text-slate-900 shadow-2xl rounded-sm p-14 flex flex-col justify-between relative transition-shadow border border-slate-200"
          style={{ fontFamily: 'Georgia, "Times New Roman", serif' }}
        >
          {/* Header Strip */}
          <div className="border-b border-slate-300 pb-3 mb-6 flex justify-between items-center text-[11px] text-slate-500 tracking-wide font-sans">
            <span className="font-semibold uppercase">{doc.pageDocument.headerTitle}</span>
            <span className="font-mono text-slate-400">CH EDTECH STUDY SUITE</span>
          </div>

          {/* Document Content Blocks */}
          <div className="flex-1 space-y-6">
            {blocks.map((b) => (
              <div
                key={b.id}
                onClick={() => setActiveBlockId(b.id)}
                className={`group relative p-3 rounded-lg transition-all ${
                  activeBlockId === b.id
                    ? 'ring-2 ring-primary-500/80 bg-primary-50/20 shadow-xs'
                    : 'hover:bg-slate-50/80'
                }`}
              >
                {/* Block Floating Action Toolbar */}
                <div className="absolute right-2 -top-3 hidden group-hover:flex items-center space-x-1 bg-white border border-slate-300 shadow-md rounded-md px-1.5 py-0.5 z-10 text-[11px] font-sans">
                  {b.type === 'question' && (
                    <button
                      onClick={() => handleAddSolution(b.id)}
                      className="px-1.5 py-0.5 text-emerald-600 hover:bg-emerald-50 rounded flex items-center space-x-1 font-semibold"
                      title="Tự động tạo lời giải chi tiết chuẩn SGK cho câu này"
                    >
                      <CheckCircle2 className="w-3 h-3" />
                      <span>+ Lời giải</span>
                    </button>
                  )}
                  <button
                    onClick={() => handleDeleteBlock(b.id)}
                    className="p-1 text-rose-500 hover:bg-rose-50 rounded"
                    title="Xóa thành phần này"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                {/* 1. Heading Block */}
                {b.type === 'heading' && (
                  <div className="py-2">
                    <input
                      type="text"
                      value={(b as HeadingBlock).text}
                      onChange={(e) => handleUpdateBlock(b.id, { text: e.target.value })}
                      className="w-full font-bold text-center text-slate-900 border-b border-transparent hover:border-slate-300 focus:border-primary-500 outline-none text-lg bg-transparent"
                    />
                  </div>
                )}

                {/* 2. Paragraph Block */}
                {b.type === 'paragraph' && (
                  <textarea
                    value={(b as ParagraphBlock).content}
                    onChange={(e) => handleUpdateBlock(b.id, { content: e.target.value })}
                    rows={2}
                    className="w-full text-sm leading-relaxed text-slate-800 border border-transparent hover:border-slate-300 focus:border-primary-500 rounded p-1.5 outline-none resize-none bg-transparent"
                  />
                )}

                {/* 3. Question Block */}
                {b.type === 'question' && (
                  <div className="space-y-3 font-sans">
                    <div className="flex items-start space-x-2">
                      <span className="font-bold text-primary-700 bg-primary-100 px-2 py-0.5 rounded text-xs shrink-0 mt-0.5">
                        Câu {(b as QuestionBlock).questionNumber} ({(b as QuestionBlock).points}đ):
                      </span>
                      <textarea
                        value={(b as QuestionBlock).content}
                        onChange={(e) => handleUpdateBlock(b.id, { content: e.target.value })}
                        rows={2}
                        className="flex-1 text-sm text-slate-900 font-medium border border-transparent hover:border-slate-300 focus:border-primary-500 rounded p-1 outline-none resize-none bg-transparent"
                      />
                    </div>

                    {/* Multiple choice options grid */}
                    {(b as QuestionBlock).options && (
                      <div className="grid grid-cols-2 gap-2 pl-6 pt-1 text-xs font-serif">
                        {(b as QuestionBlock).options!.map((opt, optIdx) => (
                          <div
                            key={optIdx}
                            className={`p-2 rounded-md border flex items-center space-x-2 ${
                              (b as QuestionBlock).correctOptionIndex === optIdx
                                ? 'bg-emerald-50 border-emerald-400 font-bold text-emerald-900'
                                : 'bg-slate-50/60 border-slate-200'
                            }`}
                          >
                            <input
                              type="radio"
                              name={`q_${b.id}`}
                              checked={(b as QuestionBlock).correctOptionIndex === optIdx}
                              onChange={() => handleUpdateBlock(b.id, { correctOptionIndex: optIdx })}
                              className="text-primary-600 focus:ring-primary-500"
                            />
                            <input
                              type="text"
                              value={opt}
                              onChange={(e) => {
                                const newOpts = [...(b as QuestionBlock).options!];
                                newOpts[optIdx] = e.target.value;
                                handleUpdateBlock(b.id, { options: newOpts });
                              }}
                              className="flex-1 bg-transparent border-none outline-none text-xs"
                            />
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {/* 4. Step-by-Step Solution Block */}
                {b.type === 'step_solution' && (
                  <div className="bg-emerald-50/60 border border-emerald-300 rounded-lg p-4 font-sans text-xs space-y-3">
                    <div className="flex items-center space-x-1.5 font-bold text-emerald-800 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>{(b as StepSolutionBlock).title}</span>
                    </div>

                    <div className="space-y-2">
                      {(b as StepSolutionBlock).steps.map((st) => (
                        <div key={st.stepNumber} className="pl-3 border-l-2 border-emerald-400 space-y-1">
                          <span className="font-bold text-emerald-900">
                            Bước {st.stepNumber}: {st.heading}
                          </span>
                          <p className="text-slate-700 leading-normal">{st.description}</p>
                          {st.mathLatex && (
                            <div className="bg-white/80 p-1.5 rounded font-mono text-[11px] text-emerald-800 font-bold border border-emerald-200">
                              {st.mathLatex}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-emerald-200 font-bold text-emerald-900">
                      {(b as StepSolutionBlock).finalAnswer}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Footer Strip */}
          <div className="border-t border-slate-300 pt-3 mt-8 flex justify-between items-center text-[11px] text-slate-400 font-sans">
            <span>{doc.pageDocument.footerText}</span>
            <span className="font-bold">A4 • 210 × 297 mm</span>
          </div>
        </div>
      </main>
    </div>
  );
};
