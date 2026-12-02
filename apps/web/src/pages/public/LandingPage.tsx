// ==============================================================================
// CH EdTech — Master Engineering Landing Page 2.0 (High-End Professional CAD)
// Designed with crisp typography, balanced density, and precision mathematical UI.
// ==============================================================================

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { SystemHealthWidget } from '../../components/common/SystemHealthWidget';
import { InteractiveHeroPlayground } from '../../components/landing/InteractiveHeroPlayground';
import { JoinClassModal } from '../../components/layout/JoinClassModal';
import {
  Compass,
  ArrowRight,
  GraduationCap,
  Box,
  PenTool,
  FileText,
  KeyRound,
  Layers,
  BookOpen,
  Calculator,
  ChevronRight,
  Sparkles,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const [isJoinClassOpen, setIsJoinClassOpen] = useState(false);

  return (
    <div className="w-full space-y-16 py-8 font-sans transition-colors">
      {/* 1. Hero Section */}
      <section className="max-w-5xl mx-auto px-4 text-center space-y-5">
        {/* Subtle status tag */}
        <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-[11px] font-medium text-slate-600 dark:text-slate-300">
          <span className="w-2 h-2 rounded-full bg-emerald-500" />
          <span>CH EdTech &bull; Nền tảng Hình Học & Giảng Dạy Toán Số</span>
        </div>

        {/* Clean, proportional title */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-100 leading-tight">
          Trực quan hóa Hình học Không gian{' '}
          <span className="text-primary-600 dark:text-primary-400">
            chuẩn mực giáo dục
          </span>
        </h1>

        {/* Subtitle */}
        <p className="text-slate-600 dark:text-slate-400 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
          Tích hợp công cụ CAD 3D giải tích, nhận diện khối từ nét vẽ phác thảo, bảng phấn số và bộ soạn thảo đề thi in A4 chuẩn chương trình phổ thông.
        </p>

        {/* Action Button Row */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          <Link
            to="/workspace?mode=geometry-3d"
            className="px-4 py-2 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 shadow-sm transition-colors"
          >
            <Box className="w-4 h-4" />
            <span>Mở Không Gian 3D</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>

          <Link
            to="/workspace?mode=freeform-draw"
            className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-800 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <PenTool className="w-4 h-4 text-sky-500" />
            <span>Bảng Vẽ Tự Do</span>
          </Link>

          <Link
            to="/soan-de"
            className="px-4 py-2 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-800 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition-colors shadow-xs"
          >
            <FileText className="w-4 h-4 text-emerald-500" />
            <span>Soạn Đề Thi A4</span>
          </Link>

          <button
            onClick={() => setIsJoinClassOpen(true)}
            className="px-3.5 py-2 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 rounded-lg text-xs sm:text-sm font-medium flex items-center space-x-1.5 transition-colors"
          >
            <KeyRound className="w-4 h-4" />
            <span>Nhập mã lớp học</span>
          </button>
        </div>

        {/* Interactive CAD Viewport */}
        <div className="pt-4">
          <InteractiveHeroPlayground />
        </div>
      </section>

      {/* 2. Core Capabilities (Bố cục 4 cột cô đọng, sắc nét) */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="text-center mb-8 space-y-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight">
            Năng lực cốt lõi
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Thiết kế chuyên sâu cho phương pháp sư phạm môn Toán tại Việt Nam
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400 flex items-center justify-center">
              <Box className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Động cơ 3D Giải Tích
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Xoay 360°, bóc tách mặt phẳng, cắt xẻ khối bằng mặt phẳng tham số và mở trải phẳng đa diện (Net Unfolding).
            </p>
            <Link
              to="/workspace?mode=geometry-3d"
              className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline inline-flex items-center space-x-1 pt-1"
            >
              <span>Vào 3D Studio</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-600 dark:text-sky-400 flex items-center justify-center">
              <PenTool className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Tái Cấu Trúc Khối 3D
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Nhận diện nét vẽ phác thảo 2D trên bảng và chuyển đổi tức thì thành khối 3D bảo toàn nét đứt, đường cao và điểm phụ.
            </p>
            <Link
              to="/workspace?mode=freeform-draw"
              className="text-xs font-semibold text-sky-600 dark:text-sky-400 hover:underline inline-flex items-center space-x-1 pt-1"
            >
              <span>Thử vẽ & tái dựng</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center">
              <FileText className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Soạn Đề Thi A4 Chuẩn In
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Trang soạn thảo trang in A4 thực tế, trộn đề tự động, xuất file Word (.docx) giữ nguyên font toán và công thức LaTeX/MathType.
            </p>
            <Link
              to="/soan-de"
              className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center space-x-1 pt-1"
            >
              <span>Mở Studio Soạn Đề</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="p-5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2.5 shadow-xs">
            <div className="w-9 h-9 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Compass className="w-4 h-4" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Bảng Phấn Số Live Sync
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Bảng giảng dạy trực tiếp thời gian thực kết nối thầy và trò, chiếu bài giảng không độ trễ và nhúng mô hình 3D tương tác.
            </p>
            <Link
              to="/workspace?mode=whiteboard"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline inline-flex items-center space-x-1 pt-1"
            >
              <span>Mở Bảng Phấn</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* 3. Phân Hệ Sư Phạm: Giáo Viên & Học Sinh (2 Cột tinh gọn) */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Giáo Viên */}
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400">
                  <GraduationCap className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Dành Cho Giáo Viên
                  </h3>
                  <p className="text-xs text-slate-500">Giảng dạy & Quản lý sư phạm số</p>
                </div>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Quản lý danh sách lớp học và cấp mã tham gia 1-click.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Giao bài tập hình học 3D tương tác trực tiếp cho từng lớp.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Soạn đề thi A4 xuất Word, chuẩn thang điểm và ma trận đề.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                <span>Mở phòng học trực tuyến Live Board giảng bài có mô hình 3D.</span>
              </li>
            </ul>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-2">
              <Link
                to="/teacher"
                className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Vào Studio Giáo Viên →
              </Link>
              <Link
                to="/soan-de"
                className="px-3.5 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-medium transition-colors"
              >
                Soạn Đề A4
              </Link>
            </div>
          </div>

          {/* Học Sinh */}
          <div className="p-6 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2.5">
                <div className="p-2 rounded-lg bg-primary-50 dark:bg-primary-950/60 text-primary-600 dark:text-primary-400">
                  <BookOpen className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
                    Dành Cho Học Sinh
                  </h3>
                  <p className="text-xs text-slate-500">Luyện tập & Tư duy không gian</p>
                </div>
              </div>
            </div>

            <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-300">
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                <span>Tự do xoay 360°, bóc tách và đổi màu các khối đa diện SGK.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                <span>Làm bài tập hình học không gian 3D tương tác do thầy cô giao.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                <span>Lộ trình chuyên đề theo SGK Lớp 10, 11, 12 và Ôn thi THPTQG.</span>
              </li>
              <li className="flex items-center space-x-2">
                <span className="w-1.5 h-1.5 rounded-full bg-primary-500" />
                <span>Hỏi bài toán và xem các bước giải hình học logic không ảo giác.</span>
              </li>
            </ul>

            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center space-x-2">
              <Link
                to="/student"
                className="px-3.5 py-1.5 bg-primary-600 hover:bg-primary-500 text-white rounded-lg text-xs font-semibold transition-colors"
              >
                Vào Góc Học Tập →
              </Link>
              <button
                onClick={() => setIsJoinClassOpen(true)}
                className="px-3.5 py-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg text-xs font-medium transition-colors"
              >
                Nhập mã lớp
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Thư Viện Mô Hình SGK Sẵn Sàng (Grid 6 ô cô đọng) */}
      <section className="max-w-6xl mx-auto px-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900 dark:text-slate-100">
              Phòng Thí Nghiệm Khối Hình Học Chuẩn SGK
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Nhấp vào mô hình để nạp tức thì vào 3D Studio:
            </p>
          </div>
          <Link
            to="/workspace?mode=geometry-3d"
            className="text-xs font-semibold text-primary-600 dark:text-primary-400 hover:underline flex items-center space-x-1"
          >
            <span>Mở Studio Đầy Đủ</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            { title: 'Chóp S.ABCD', badge: 'SGK 11', preset: 'pyramid_regular', icon: Box },
            { title: 'Mặt Phẳng (P)', badge: 'Hình 2 SGK', preset: 'plane_projected', icon: Compass },
            { title: 'Tứ Diện S.ABC', badge: 'Đa Diện', preset: 'tetrahedron', icon: Layers },
            { title: 'Lăng Trụ Đứng', badge: 'Lăng Trụ', preset: 'prism_triangular', icon: Box },
            { title: 'Hệ Trục Oxyz', badge: 'SGK 12', preset: 'oxyz_axes', icon: Calculator },
            { title: 'Nón - Trụ - Cầu', badge: 'Tròn Xoay', preset: 'sphere_round', icon: Sparkles },
          ].map((item, idx) => (
            <Link
              key={idx}
              to={`/workspace?mode=geometry-3d&preset=${item.preset}`}
              className="p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-primary-500/60 text-center space-y-1.5 transition-all hover:-translate-y-0.5 group"
            >
              <div className="w-8 h-8 rounded-lg bg-white dark:bg-slate-900 mx-auto flex items-center justify-center text-primary-600 border border-slate-200 dark:border-slate-800 group-hover:scale-105 transition-transform">
                <item.icon className="w-4 h-4" />
              </div>
              <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                {item.title}
              </div>
              <div className="text-[10px] text-slate-400 font-mono">{item.badge}</div>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. System Health Status Widget */}
      <section className="max-w-6xl mx-auto px-4">
        <SystemHealthWidget />
      </section>

      {/* Fast Join Class Modal */}
      <JoinClassModal
        isOpen={isJoinClassOpen}
        onClose={() => setIsJoinClassOpen(false)}
      />
    </div>
  );
};
