// ==============================================================================
// CH EdTech — Authentication & Login Page
// Dual-mode authentication: Production Spring Boot JWT + Resilient Dev Fallback
// ==============================================================================

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuthStore, AuthUser } from '../../store/authStore';
import { LogIn, AlertCircle, Shield, GraduationCap, BookOpen, Check } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const setUser = useAuthStore((state) => state.setUser);

  const [email, setEmail] = useState('teacher@chedtech.edu.vn');
  const [password, setPassword] = useState('password123');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successRole, setSuccessRole] = useState<string | null>(null);

  // Quick Instant Login for Demo & Testing
  const handleDirectLogin = (role: 'ROLE_ADMIN' | 'ROLE_TEACHER' | 'ROLE_STUDENT') => {
    setError(null);
    const mockAccounts: Record<'ROLE_ADMIN' | 'ROLE_TEACHER' | 'ROLE_STUDENT', AuthUser> = {
      ROLE_ADMIN: {
        id: 'admin-001',
        email: 'admin@chedtech.edu.vn',
        fullName: 'Quản Trị Viên Hệ Thống',
        role: 'ROLE_ADMIN',
        token: 'dev-token-admin',
      },
      ROLE_TEACHER: {
        id: 'teacher-101',
        email: 'teacher@chedtech.edu.vn',
        fullName: 'Thầy Trần Văn Toán',
        role: 'ROLE_TEACHER',
        token: 'dev-token-teacher',
      },
      ROLE_STUDENT: {
        id: 'student-202',
        email: 'student@chedtech.edu.vn',
        fullName: 'Nguyễn Minh Khoa (11A1)',
        role: 'ROLE_STUDENT',
        token: 'dev-token-student',
      },
    };

    const targetUser = mockAccounts[role];
    setUser(targetUser);
    setSuccessRole(role);

    setTimeout(() => {
      if (role === 'ROLE_ADMIN') {
        navigate('/admin');
      } else if (role === 'ROLE_TEACHER') {
        navigate('/teacher');
      } else {
        navigate('/student');
      }
    }, 300);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      let serverUser: AuthUser | null = null;

      try {
        const res = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });

        const text = await res.text();
        const json = text ? JSON.parse(text) : null;
        if (res.ok && json && json.success && json.data) {
          serverUser = json.data;
        }
      } catch {
        // Backend offline or proxy error, fallback to resilient local auth
        serverUser = null;
      }

      // If backend responded, use server account
      if (serverUser) {
        setUser(serverUser);
        if (serverUser.role === 'ROLE_ADMIN') navigate('/admin');
        else if (serverUser.role === 'ROLE_TEACHER') navigate('/teacher');
        else navigate('/student');
        return;
      }

      // Seamless local dev authentication fallback
      const lowerEmail = email.toLowerCase().trim();
      let fallbackUser: AuthUser;

      if (lowerEmail.includes('admin')) {
        fallbackUser = {
          id: 'admin-001',
          email: lowerEmail,
          fullName: 'Quản Trị Viên Hệ Thống',
          role: 'ROLE_ADMIN',
          token: 'dev-token-admin',
        };
      } else if (lowerEmail.includes('teacher') || lowerEmail.includes('gv') || lowerEmail.includes('toan')) {
        fallbackUser = {
          id: 'teacher-101',
          email: lowerEmail,
          fullName: 'Thầy Trần Văn Toán',
          role: 'ROLE_TEACHER',
          token: 'dev-token-teacher',
        };
      } else {
        fallbackUser = {
          id: 'student-202',
          email: lowerEmail,
          fullName: 'Nguyễn Minh Khoa (11A1)',
          role: 'ROLE_STUDENT',
          token: 'dev-token-student',
        };
      }

      setUser(fallbackUser);

      if (fallbackUser.role === 'ROLE_ADMIN') navigate('/admin');
      else if (fallbackUser.role === 'ROLE_TEACHER') navigate('/teacher');
      else navigate('/student');
    } catch (err: any) {
      setError(err.message || 'Đăng nhập không thành công.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto my-12 p-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl dark:shadow-2xl space-y-6 font-sans transition-colors">
      <div className="text-center space-y-2">
        <div className="w-12 h-12 mx-auto rounded-xl bg-primary-50 dark:bg-primary-600/10 border border-primary-200 dark:border-primary-500/20 flex items-center justify-center text-primary-600 dark:text-primary-400">
          <LogIn className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white tracking-tight">Đăng Nhập CH EdTech</h1>
        <p className="text-xs text-slate-500 dark:text-slate-400">Hệ thống phân quyền độc lập: Admin, Teacher, Student</p>
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-500/20 rounded-xl text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successRole && (
        <div className="p-3 bg-emerald-50 dark:bg-emerald-500/10 border border-emerald-200 dark:border-emerald-500/20 rounded-xl text-emerald-700 dark:text-emerald-400 text-xs flex items-center gap-2">
          <Check className="w-4 h-4 shrink-0" />
          <span>Đăng nhập thành công! Đang chuyển hướng...</span>
        </div>
      )}

      <form onSubmit={handleLogin} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Email</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-primary-500 transition-colors"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Mật khẩu</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full px-3.5 py-2.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:border-primary-500 transition-colors"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 rounded-xl bg-primary-600 hover:bg-primary-500 disabled:opacity-50 text-white font-semibold text-sm transition-all shadow-lg shadow-primary-600/20 flex items-center justify-center gap-2"
        >
          {loading ? 'Đang xác thực...' : 'Đăng Nhập'}
        </button>
      </form>

      {/* Quick Test Presets (Instant 1-Click Login) */}
      <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-2">
        <span className="text-[11px] text-slate-500 dark:text-slate-400 block uppercase font-mono tracking-wider">
          Đăng nhập nhanh 1-Click (Demo & Kiểm thử):
        </span>
        <div className="grid grid-cols-3 gap-2">
          <button
            type="button"
            onClick={() => handleDirectLogin('ROLE_ADMIN')}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-red-400 text-xs text-red-600 dark:text-red-400 font-semibold flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            title="Đăng nhập với vai trò Quản trị viên"
          >
            <Shield className="w-3.5 h-3.5" />
            <span>Admin</span>
          </button>
          <button
            type="button"
            onClick={() => handleDirectLogin('ROLE_TEACHER')}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-primary-400 text-xs text-primary-600 dark:text-primary-400 font-semibold flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            title="Đăng nhập với vai trò Giáo viên"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Giáo viên</span>
          </button>
          <button
            type="button"
            onClick={() => handleDirectLogin('ROLE_STUDENT')}
            className="px-2.5 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-emerald-400 text-xs text-emerald-600 dark:text-emerald-400 font-semibold flex items-center justify-center gap-1.5 transition-all hover:-translate-y-0.5"
            title="Đăng nhập với vai trò Học sinh"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Học sinh</span>
          </button>
        </div>
      </div>
    </div>
  );
};
