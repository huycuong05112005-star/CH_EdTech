import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useThemeStore } from '../store/themeStore';

interface ThemeToggleProps {
  className?: string;
  variant?: 'icon' | 'badge';
}

export const ThemeToggle: React.FC<ThemeToggleProps> = ({ className = '', variant = 'icon' }) => {
  const { theme, toggleTheme } = useThemeStore();

  return (
    <button
      onClick={toggleTheme}
      type="button"
      className={`inline-flex items-center justify-center rounded-lg transition-colors border ${
        theme === 'dark'
          ? 'bg-slate-800 border-slate-700 text-amber-400 hover:bg-slate-700'
          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
      } ${variant === 'icon' ? 'p-2' : 'px-3 py-1.5 text-xs font-medium gap-1.5'} ${className}`}
      title={theme === 'dark' ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
      aria-label="Toggle Theme"
    >
      {theme === 'dark' ? (
        <>
          <Sun className="w-4 h-4 text-amber-400" />
          {variant === 'badge' && <span>Giao diện Sáng</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 text-slate-600" />
          {variant === 'badge' && <span>Giao diện Tối</span>}
        </>
      )}
    </button>
  );
};

