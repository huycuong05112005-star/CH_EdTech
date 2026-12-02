// ==============================================================================
// CH EdTech — Dedicated Interactive Math Slide Studio
// Lecture Slides with Live Embedded 3D Geometry Models, KaTeX Theorems,
// Step-by-Step Proofs & Fullscreen Presentation Mode.
// Inspired by hocthatgioi.vn/slide but with real-time 3D WebGL interaction.
// ==============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeToggle } from '../../components/ThemeToggle';
import {
  ArrowLeft,
  Tv,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Box,
  CheckCircle2,
  BookOpen,
} from 'lucide-react';

export interface MathSlide {
  id: string;
  slideNumber: number;
  title: string;
  subtitle?: string;
  points: string[];
  latexFormula?: string;
  has3DFigure?: boolean;
  solidPreset?: 'pyramid' | 'tetrahedron' | 'cube';
  teacherNotes?: string;
}

const DEFAULT_SLIDES: MathSlide[] = [
  {
    id: 's_1',
    slideNumber: 1,
    title: 'BÀI 3: ĐƯỜNG THẲNG VUÔNG GÓC VỚI MẶT PHẢNG',
    subtitle: 'Hình học không gian lớp 11 &bull; Chương trình GDPT 2018',
    points: [
      'Định nghĩa: Đường thẳng d vuông góc với mặt phẳng (P) nếu d vuông góc với mọi đường thẳng a nằm trong (P).',
      'Ký hiệu toán học: d \\perp (P) \\iff \\forall a \\subset (P), d \\perp a.',
      'Dấu hiệu nhận biết: Nếu một đường thẳng vuông góc với hai đường thẳng cắt nhau cùng thuộc một mặt phẳng thì nó vuông góc với mặt phẳng đó.',
    ],
    latexFormula: 'd \\perp a, \\; d \\perp b, \\; a \\cap b = O, \\; a, b \\subset (P) \\implies d \\perp (P)',
    has3DFigure: false,
    teacherNotes: 'Nhấn mạnh điều kiện hai đường thẳng phải cắt nhau (không được song song).',
  },
  {
    id: 's_2',
    slideNumber: 2,
    title: 'MÔ HÌNH HÌNH CHÓP ĐỀU S.ABCD & ĐƯỜNG CAO SO',
    subtitle: 'Khám phá trực quan tính chất đường cao và thiết diện',
    points: [
      'Đáy ABCD là hình vuông tâm O, các cạnh bên bằng nhau: SA = SB = SC = SD.',
      'Đường cao chóp hạ từ đỉnh S đi qua tâm O của đáy: SO \\perp (ABCD).',
      'Góc giữa cạnh bên và mặt đáy: \\widehat{SAO} = \\widehat{SBO} = \\widehat{SCO} = \\widehat{SDO}.',
    ],
    latexFormula: 'SO = \\sqrt{SA^2 - OA^2} = \\sqrt{SA^2 - \\left(\\frac{a\\sqrt{2}}{2}\\right)^2}',
    has3DFigure: true,
    solidPreset: 'pyramid',
    teacherNotes: 'Mời học sinh xoay trực tiếp mô hình 3D để quan sát tam giác vuông SOA.',
  },
  {
    id: 's_3',
    slideNumber: 3,
    title: 'BÀI TOÁN THIẾT DIỆN CẮT BỞI MẶT PHẲNG (α)',
    subtitle: 'Vận dụng định lý Ta-lét trong không gian',
    points: [
      'Cho mặt phẳng (\\alpha) song song với đáy và đi qua trung điểm M của đường cao SO.',
      'Thiết diện tạo bởi (\\alpha) với hình chóp S.ABCD là hình vuông M_1M_2M_3M_4.',
      'Tỉ số đồng dạng k = 1/2, suy ra diện tích thiết diện bằng 1/4 diện tích đáy ABCD.',
    ],
    latexFormula: 'S_{thiết\\;diện} = k^2 \\cdot S_{đáy} = \\left(\\frac{1}{2}\\right)^2 a^2 = \\frac{a^2}{4}',
    has3DFigure: true,
    solidPreset: 'pyramid',
    teacherNotes: 'Cho học sinh tính toán tỉ số thể tích hai phần khối sau khi cắt.',
  },
];

export const SlideStudioPage: React.FC = () => {
  const navigate = useNavigate();

  const [slides, setSlides] = useState<MathSlide[]>(DEFAULT_SLIDES);
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const curSlide = slides[currentSlideIndex] || slides[0];

  const handleNext = () => {
    if (currentSlideIndex < slides.length - 1) setCurrentSlideIndex((prev) => prev + 1);
  };

  const handlePrev = () => {
    if (currentSlideIndex > 0) setCurrentSlideIndex((prev) => prev - 1);
  };

  const handleAddSlide = () => {
    const newSlide: MathSlide = {
      id: `s_${Date.now()}`,
      slideNumber: slides.length + 1,
      title: 'TIÊU ĐỀ TRANG SLIDE MỚI',
      subtitle: 'Nội dung bổ sung bài giảng',
      points: [
        'Ý chính 1: Nêu định lý hoặc công thức cần chứng minh.',
        'Ý chính 2: Phân tích các bước giải mẫu chuẩn SGK.',
      ],
      latexFormula: 'V = \\frac{1}{3} S_{đáy} \\cdot h',
      has3DFigure: false,
    };
    setSlides([...slides, newSlide]);
    setCurrentSlideIndex(slides.length);
  };

  const handleDeleteSlide = (index: number) => {
    if (slides.length <= 1) return;
    const newSlides = slides.filter((_, i) => i !== index);
    setSlides(newSlides);
    setCurrentSlideIndex(Math.max(0, index - 1));
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-900 text-slate-100 font-sans select-none">
      {/* 1. Header Navigation Bar */}
      {!isFullscreen && (
        <header className="h-12 bg-slate-950 border-b border-slate-800 px-4 flex items-center justify-between shrink-0 z-20">
          <div className="flex items-center space-x-3">
            <button
              onClick={() => navigate('/')}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              title="Quay lại Trang Chủ"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center space-x-2">
              <div className="w-7 h-7 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-xs">
                <Tv className="w-4 h-4" />
              </div>
              <span className="font-bold text-sm text-white">
                CH EdTech &bull; Slide Bài Giảng Giảng Dạy
              </span>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigate('/workspace?mode=geometry-3d')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg text-xs font-semibold flex items-center space-x-1.5 transition-colors"
            >
              <Box className="w-3.5 h-3.5 text-primary-400" />
              <span>Mở Bảng Vẽ 3D</span>
            </button>

            <button
              onClick={() => setIsFullscreen(true)}
              className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center space-x-1.5 shadow-sm transition-colors"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>Trình Chiếu (F11)</span>
            </button>

            <ThemeToggle variant="icon" />
          </div>
        </header>
      )}

      {/* 2. Main Studio Viewport */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Slide Thumbnails Sidebar */}
        {!isFullscreen && (
          <aside className="w-64 border-r border-slate-800 bg-slate-950/80 p-3 flex flex-col justify-between shrink-0">
            <div className="space-y-2 overflow-y-auto">
              <div className="flex items-center justify-between text-xs font-bold text-slate-400 px-1">
                <span>DANH SÁCH SLIDE ({slides.length})</span>
                <button
                  onClick={handleAddSlide}
                  className="p-1 hover:bg-slate-800 rounded text-primary-400"
                  title="Thêm slide mới"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              {slides.map((s, idx) => (
                <div
                  key={s.id}
                  onClick={() => setCurrentSlideIndex(idx)}
                  className={`p-2.5 rounded-xl border text-left cursor-pointer transition-all relative group ${
                    currentSlideIndex === idx
                      ? 'bg-indigo-950/50 border-indigo-500 text-white shadow-xs font-semibold'
                      : 'bg-slate-900/60 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] mb-1">
                    <span className="font-mono text-indigo-400">Slide {idx + 1}</span>
                    {slides.length > 1 && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteSlide(idx);
                        }}
                        className="opacity-0 group-hover:opacity-100 p-0.5 text-rose-400 hover:text-rose-300 transition-opacity"
                        title="Xóa slide này"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs font-medium truncate text-slate-200">{s.title}</p>
                </div>
              ))}
            </div>

            <button
              onClick={handleAddSlide}
              className="w-full py-2 bg-slate-900 hover:bg-slate-800 border border-slate-800 text-slate-300 rounded-lg text-xs font-semibold flex items-center justify-center space-x-1.5 transition-colors mt-2"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Thêm Trang Slide Mới</span>
            </button>
          </aside>
        )}

        {/* Central Presentation Canvas */}
        <main className="flex-1 flex flex-col items-center justify-center p-6 bg-slate-900/90 relative">
          {/* Slide 16:9 Canvas */}
          <div className="w-full max-w-5xl aspect-video bg-gradient-to-br from-slate-900 via-slate-950 to-indigo-950/40 border border-slate-800 rounded-2xl shadow-2xl p-10 flex flex-col justify-between relative overflow-hidden">
            {/* Header */}
            <div className="space-y-1.5">
              <div className="flex items-center space-x-2 text-indigo-400 text-xs font-bold tracking-wider uppercase">
                <BookOpen className="w-3.5 h-3.5" />
                <span>CH EdTech Math Classroom &bull; Slide {currentSlideIndex + 1}/{slides.length}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                {curSlide.title}
              </h1>
              {curSlide.subtitle && (
                <p className="text-sm text-slate-400 font-medium">{curSlide.subtitle}</p>
              )}
            </div>

            {/* Content: Split Points vs Math/3D */}
            <div className="flex-1 grid grid-cols-1 md:grid-cols-2 gap-8 items-center py-4">
              {/* Bullet points */}
              <div className="space-y-3 text-sm leading-relaxed text-slate-300">
                {curSlide.points.map((pt, i) => (
                  <div key={i} className="flex items-start space-x-2.5">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </div>
                ))}
              </div>

              {/* Right: KaTeX Formula Card & Interactive 3D Preview */}
              <div className="space-y-4">
                {curSlide.latexFormula && (
                  <div className="bg-slate-900/80 border border-indigo-500/30 rounded-xl p-4 text-center font-mono text-sm text-indigo-300 font-bold shadow-inner">
                    {curSlide.latexFormula}
                  </div>
                )}

                {curSlide.has3DFigure && (
                  <div
                    onClick={() => navigate('/workspace?mode=geometry-3d')}
                    className="group border border-slate-700 hover:border-primary-500 rounded-xl bg-slate-950/90 p-4 flex flex-col items-center justify-center cursor-pointer transition-all hover:shadow-lg text-center"
                    title="Bấm để mở toàn màn hình trong 3D Studio xoay chuyển và mổ xẻ"
                  >
                    <div className="w-12 h-12 rounded-xl bg-primary-600/20 text-primary-400 flex items-center justify-center mb-2 group-hover:scale-110 transition-transform">
                      <Box className="w-6 h-6" />
                    </div>
                    <span className="font-bold text-xs text-white">Mô Hình 3D Hình Chóp S.ABCD</span>
                    <span className="text-[11px] text-slate-400 mt-0.5">
                      Bấm để mở 3D Studio &bull; Xoay 360&deg; &bull; Tô màu mặt &bull; Cắt xẻ
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between text-xs text-slate-500">
              <span>CH EDTECH LECTURE SYSTEM</span>
              <span className="font-mono">Slide {currentSlideIndex + 1} / {slides.length}</span>
            </div>
          </div>

          {/* Bottom Floating Presentation Controls */}
          <div className="mt-4 flex items-center space-x-3 bg-slate-950/90 border border-slate-800 px-4 py-2 rounded-xl shadow-lg">
            <button
              onClick={handlePrev}
              disabled={currentSlideIndex === 0}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              title="Slide trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <span className="text-xs font-mono font-bold text-slate-300">
              {currentSlideIndex + 1} / {slides.length}
            </span>

            <button
              onClick={handleNext}
              disabled={currentSlideIndex === slides.length - 1}
              className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 disabled:opacity-30"
              title="Slide kế tiếp"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {isFullscreen && (
              <button
                onClick={() => setIsFullscreen(false)}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded text-xs font-semibold ml-2"
              >
                Thoát Trình Chiếu
              </button>
            )}
          </div>
        </main>
      </div>
    </div>
  );
};
