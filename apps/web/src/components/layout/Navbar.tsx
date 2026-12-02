// ==============================================================================
// CH EdTech — Global Top Navigation Bar with Pedagogical Mega Menu & Fast Join
// Inspired by hocthatgioi.vn: Categorized into TẠO ĐỀ, DẠY HỌC, CHẤM & ÔN TẬP
// ==============================================================================

import React, { useState, useRef, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../../store/authStore';
import { ThemeToggle } from '../ThemeToggle';
import { JoinClassModal } from './JoinClassModal';
import {
  Compass,
  Globe,
  LogIn,
  LogOut,
  LayoutDashboard,
  FileText,
  Tv,
  ChevronDown,
  Sparkles,
  Camera,
  Layers,
  Box,
  KeyRound,
  CheckCircle,
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { t, i18n } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const [isMegaMenuOpen, setIsMegaMenuOpen] = useState(false);
  const [isJoinClassOpen, setIsJoinClassOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const toggleLanguage = () => {
    const nextLang = i18n.language === 'vi' ? 'en' : 'vi';
    i18n.changeLanguage(nextLang);
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const getUserPortalPath = () => {
    if (!user) return '/login';
    if (user.role === 'ROLE_ADMIN') return '/admin';
    if (user.role === 'ROLE_TEACHER') return '/teacher';
    return '/student';
  };

  const getUserPortalTitle = () => {
    if (!user) return '';
    if (user.role === 'ROLE_ADMIN') return 'Quản Trị Viên';
    if (user.role === 'ROLE_TEACHER') return 'Lớp Dạy Học';
    return 'Góc Học Tập';
  };

  // Close dropdown on click outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsMegaMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <>
      <header className="sticky top-0 z-50 backdrop-blur-md bg-white/90 dark:bg-slate-950/90 border-b border-slate-200 dark:border-slate-800 font-sans transition-colors">
        <div className="max-w-7xl mx-auto px-4 h-14 flex items-center justify-between">
          {/* Brand */}
          <Link to="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-primary-600 flex items-center justify-center text-white shadow-sm transition-transform group-hover:scale-105">
              <Compass className="w-4 h-4" />
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-900 dark:text-white text-base tracking-tight">
                CH EdTech
              </span>
              <span className="hidden sm:inline-block text-[11px] px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-medium border border-slate-200 dark:border-slate-700/60">
                Mathematics CAD & 3D
              </span>
            </div>
          </Link>

          {/* Center / Navigation Links */}
          <nav className="flex items-center space-x-1 sm:space-x-1.5 text-label font-medium">
            <Link
              to="/"
              className={`px-3 py-1.5 rounded-md transition-colors ${
                location.pathname === '/'
                  ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              {t('nav.home') || 'Trang chủ'}
            </Link>

            {/* Mega Menu "Tính năng ▾" Inspired by hocthatgioi.vn */}
            <div className="relative" ref={menuRef}>
              <button
                onClick={() => setIsMegaMenuOpen((prev) => !prev)}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center space-x-1.5 ${
                  isMegaMenuOpen
                    ? 'text-primary-600 dark:text-primary-400 bg-primary-50 dark:bg-primary-950/40 font-semibold'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <span>Tính năng</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    isMegaMenuOpen ? 'rotate-180 text-primary-600' : 'opacity-60'
                  }`}
                />
              </button>

              {/* Mega Dropdown Panel (3 Columns: TẠO ĐỀ, DẠY HỌC, CHẤM & ÔN TẬP) */}
              {isMegaMenuOpen && (
                <div className="absolute left-0 top-full mt-2 w-[720px] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-6 grid grid-cols-3 gap-6 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                  {/* Column 1: TẠO ĐỀ */}
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-primary-600 dark:text-primary-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                      Tạo Đề
                    </div>
                    <Link
                      to="/soan-de"
                      onClick={() => setIsMegaMenuOpen(false)}
                      className="group block p-2 rounded-xl hover:bg-primary-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400 mt-0.5 group-hover:scale-105 transition-transform">
                          <Sparkles className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-primary-600 dark:group-hover:text-primary-400">
                            Tạo đề bằng AI
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Mô tả đề, AI viết thẳng vào trang A4
                          </div>
                        </div>
                      </div>
                    </Link>

                    <Link
                      to="/soan-de"
                      onClick={() => setIsMegaMenuOpen(false)}
                      className="group block p-2 rounded-xl hover:bg-primary-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 mt-0.5 group-hover:scale-105 transition-transform">
                          <Camera className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-emerald-600 dark:group-hover:text-emerald-400">
                            Ảnh thành đề (OCR)
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Chụp đề giấy, AI chép lại đề sửa
                          </div>
                        </div>
                      </div>
                    </Link>

                    <Link
                      to="/soan-de"
                      onClick={() => setIsMegaMenuOpen(false)}
                      className="group block p-2 rounded-xl hover:bg-primary-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 mt-0.5 group-hover:scale-105 transition-transform">
                          <Layers className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            Đề cộng đồng
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Kho đề thầy cô chia sẻ, đã duyệt
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>

                  {/* Column 2: DẠY HỌC */}
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-sky-600 dark:text-sky-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                      Dạy Học
                    </div>
                    <Link
                      to="/workspace"
                      onClick={() => setIsMegaMenuOpen(false)}
                      className="group block p-2 rounded-xl hover:bg-sky-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950 text-sky-600 dark:text-sky-400 mt-0.5 group-hover:scale-105 transition-transform">
                          <Box className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-400">
                            Bảng vẽ hình học & 3D
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Vẽ hình chóp, đồ thị bằng lời mô tả & xoay 3D
                          </div>
                        </div>
                      </div>
                    </Link>

                    <Link
                      to="/slides"
                      onClick={() => setIsMegaMenuOpen(false)}
                      className="group block p-2 rounded-xl hover:bg-indigo-50/60 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 mt-0.5 group-hover:scale-105 transition-transform">
                          <Tv className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                            Slide bài giảng
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Tạo slide từ đề hoặc tài liệu toán
                          </div>
                        </div>
                      </div>
                    </Link>
                  </div>

                  {/* Column 3: CHẤM & ÔN TẬP */}
                  <div className="space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-600 dark:text-emerald-400 pb-1 border-b border-slate-100 dark:border-slate-800">
                      Chấm & Ôn Tập
                    </div>
                    <div className="p-2 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800/60">
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950 text-amber-600 dark:text-amber-400 mt-0.5">
                          <CheckCircle className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                            Chấm trắc nghiệm
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 leading-tight">
                            Quét phiếu bằng camera, có điểm ngay
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Vào Học (Học Sinh) Action Button */}
                    <button
                      onClick={() => {
                        setIsMegaMenuOpen(false);
                        setIsJoinClassOpen(true);
                      }}
                      className="w-full text-left p-2.5 rounded-xl bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-950/40 dark:to-teal-950/40 border border-emerald-200 dark:border-emerald-800/60 hover:border-emerald-400 transition-all group"
                    >
                      <div className="flex items-start space-x-2.5">
                        <div className="p-1.5 rounded-lg bg-emerald-600 text-white mt-0.5 group-hover:scale-110 transition-transform shadow-xs">
                          <KeyRound className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300 flex items-center space-x-1">
                            <span>Vào học (học sinh)</span>
                            <span className="text-[9px] px-1.5 py-0.2 rounded-full bg-emerald-600 text-white font-mono">
                              HOT
                            </span>
                          </div>
                          <div className="text-[11px] text-emerald-700/80 dark:text-emerald-400/80 leading-tight">
                            Nhập mã thầy cô gửi, không cần tài khoản
                          </div>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Direct Link to Workspace */}
            <Link
              to="/workspace"
              className={`px-2.5 py-1.5 rounded-md transition-all flex items-center space-x-1.5 ${
                location.pathname === '/workspace'
                  ? 'bg-primary-600 text-white shadow-xs font-semibold'
                  : 'text-primary-600 dark:text-primary-400 bg-primary-50/80 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 hover:bg-primary-100 dark:hover:bg-primary-900/40'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Vẽ & 3D Studio</span>
            </Link>

            <Link
              to="/soan-de"
              className={`px-2.5 py-1.5 rounded-md transition-all flex items-center space-x-1.5 ${
                location.pathname === '/soan-de'
                  ? 'bg-emerald-600 text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <FileText className="w-3.5 h-3.5 text-emerald-500" />
              <span>Soạn Đề A4</span>
            </Link>

            <Link
              to="/slides"
              className={`px-2.5 py-1.5 rounded-md transition-all flex items-center space-x-1.5 ${
                location.pathname === '/slides'
                  ? 'bg-indigo-600 text-white shadow-xs font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-slate-100 dark:hover:bg-slate-800/60'
              }`}
            >
              <Tv className="w-3.5 h-3.5 text-indigo-500" />
              <span>Slide Bài Giảng</span>
            </Link>

            {/* Authenticated Role Portal Shortcut */}
            {user && (
              <Link
                to={getUserPortalPath()}
                className={`px-3 py-1.5 rounded-md transition-colors flex items-center space-x-1.5 ${
                  location.pathname.startsWith(getUserPortalPath())
                    ? 'text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 font-semibold border border-emerald-200 dark:border-emerald-800'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60'
                }`}
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-emerald-500" />
                <span>{getUserPortalTitle()}</span>
              </Link>
            )}
          </nav>

          {/* Right Section: Student Fast-Join, Theme Toggle, Language, Auth */}
          <div className="flex items-center gap-2">
            {/* Direct Fast-Join Button on Top Nav */}
            <button
              onClick={() => setIsJoinClassOpen(true)}
              className="hidden lg:flex items-center space-x-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 dark:bg-emerald-950/60 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800 text-xs font-bold transition-all shadow-2xs"
              title="Vào học sinh - Nhập mã thầy cô gửi"
            >
              <KeyRound className="w-3.5 h-3.5" />
              <span>Vào học (Mã lớp)</span>
            </button>

            {/* Theme Toggle */}
            <ThemeToggle variant="icon" />

            {/* Language Toggle */}
            <button
              onClick={toggleLanguage}
              className="px-2 py-1.5 rounded-md bg-slate-100 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600 text-slate-700 dark:text-slate-300 text-caption font-medium flex items-center gap-1 transition-colors"
              title="Switch Language"
            >
              <Globe className="w-3.5 h-3.5 text-primary-500" />
              <span className="uppercase">{i18n.language}</span>
            </button>

            {/* Auth State */}
            {user ? (
              <div className="flex items-center gap-2 ml-1 pl-2 border-l border-slate-200 dark:border-slate-800">
                <div className="hidden sm:flex flex-col items-end">
                  <span className="text-caption font-semibold text-slate-800 dark:text-slate-200">
                    {user.fullName}
                  </span>
                  <span className="text-[10px] text-emerald-600 dark:text-emerald-400 font-mono font-medium">
                    {user.role.replace('ROLE_', '')}
                  </span>
                </div>
                <button
                  onClick={handleLogout}
                  className="p-1.5 rounded-md text-slate-500 hover:text-rose-600 dark:text-slate-400 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors"
                  title="Đăng xuất"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="px-3 py-1.5 rounded-md bg-primary-600 hover:bg-primary-500 text-white text-label font-medium flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Đăng nhập</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Student Fast-Join Modal */}
      <JoinClassModal
        isOpen={isJoinClassOpen}
        onClose={() => setIsJoinClassOpen(false)}
      />
    </>
  );
};
