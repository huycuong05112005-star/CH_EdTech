// ==============================================================================
// CH EdTech — Student Fast Join Class Modal ("Vào học - Không cần tài khoản")
// Inspired by hocthatgioi.vn: Frictionless access for classroom teaching.
// ==============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  KeyRound,
  X,
  ArrowRight,
} from 'lucide-react';

interface JoinClassModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const JoinClassModal: React.FC<JoinClassModalProps> = ({ isOpen, onClose }) => {
  const navigate = useNavigate();
  const [classCode, setClassCode] = useState('');
  const [studentName, setStudentName] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleJoin = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanCode = classCode.trim().toUpperCase();

    if (!cleanCode) {
      setError('Vui lòng nhập mã lớp học do thầy cô cung cấp (Ví dụ: CH-2026).');
      return;
    }

    if (cleanCode.length < 4) {
      setError('Mã lớp học không hợp lệ. Vui lòng kiểm tra lại.');
      return;
    }

    // Save temporary session for student
    localStorage.setItem(
      'ch_student_guest_session',
      JSON.stringify({
        classCode: cleanCode,
        studentName: studentName.trim() || 'Học sinh khách',
        joinedAt: new Date().toISOString(),
      })
    );

    onClose();
    navigate('/student');
  };

  const handleQuickFill = (code: string) => {
    setClassCode(code);
    setError(null);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-200">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl max-w-md w-full overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="bg-gradient-to-r from-primary-600 via-indigo-600 to-sky-500 text-white p-6 relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/20 transition-colors text-white/80 hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center mb-3 shadow-inner">
            <KeyRound className="w-6 h-6 text-amber-300" />
          </div>
          <h2 className="text-xl font-bold tracking-tight">Vào Học (Học Sinh)</h2>
          <p className="text-xs text-sky-100 mt-1">
            Nhập mã thầy cô gửi để vào lớp học ngay — Không cần đăng ký tài khoản.
          </p>
        </div>

        {/* Body */}
        <form onSubmit={handleJoin} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Mã Lớp Học (6 ký tự) *
            </label>
            <div className="relative">
              <input
                type="text"
                value={classCode}
                onChange={(e) => {
                  setClassCode(e.target.value.toUpperCase());
                  setError(null);
                }}
                placeholder="VD: CH-2026 hoặc TOAN12"
                className="w-full px-4 py-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 font-mono text-base font-bold tracking-widest text-primary-600 dark:text-primary-400 focus:outline-none focus:ring-2 focus:ring-primary-500 uppercase transition-all"
                autoFocus
              />
              <KeyRound className="w-5 h-5 text-slate-400 absolute right-3.5 top-3.5 pointer-events-none" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
              Họ và tên của bạn (Tùy chọn)
            </label>
            <input
              type="text"
              value={studentName}
              onChange={(e) => setStudentName(e.target.value)}
              placeholder="VD: Nguyễn Văn An"
              className="w-full px-4 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-sm text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-primary-500 transition-all"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-medium">
              {error}
            </div>
          )}

          {/* Quick Demo Class Codes for Testing */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400">
              Mã lớp mẫu để trải nghiệm nhanh:
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { code: 'CH-2026', label: '12A1 (Hình Không Gian 3D)' },
                { code: 'CH-TOAN11', label: '11B2 (Khối Đa Diện)' },
              ].map((item) => (
                <button
                  type="button"
                  key={item.code}
                  onClick={() => handleQuickFill(item.code)}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-primary-50 dark:hover:bg-primary-950/50 hover:text-primary-600 dark:hover:text-primary-400 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-slate-600 dark:text-slate-300 transition-colors flex items-center space-x-1"
                >
                  <span className="font-mono font-bold text-primary-600 dark:text-primary-400">{item.code}</span>
                  <span className="opacity-75">({item.label})</span>
                </button>
              ))}
            </div>
          </div>

          <div className="pt-3 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-semibold transition-colors"
            >
              Đóng
            </button>

            <button
              type="submit"
              className="flex-1 py-2.5 px-4 bg-gradient-to-r from-primary-600 to-indigo-600 hover:from-primary-500 hover:to-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center space-x-2 shadow-lg shadow-primary-900/20 transition-all hover:-translate-y-0.5 active:translate-y-0"
            >
              <span>Vào Lớp Học Ngay</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
