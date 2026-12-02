import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Command,
  Sparkles,
  ArrowRight,
  Shapes,
  Box,
  LineChart,
  Binary,
  PenTool,
  Download,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { ToolRegistry } from '../../core/tools/ToolRegistry';
import { useWorkspaceStore } from '../../store/workspaceStore';
import { useThemeStore } from '../../store/themeStore';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onExecuteCommand?: (cmdString: string) => void;
}

export const CommandPalette: React.FC<CommandPaletteProps> = ({
  isOpen,
  onClose,
  onExecuteCommand,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const { setMode, setTool2D, exportScene } = useWorkspaceStore();
  const { theme, toggleTheme } = useThemeStore();

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setTimeout(() => inputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  // Global Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (isOpen) {
          onClose();
        } else {
          // Open handled by parent or state
        }
      } else if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  // Filter tools and actions
  const tools = ToolRegistry.search(query);

  const systemActions = [
    {
      id: 'mode_2d',
      label: 'Chuyển sang: Bảng vẽ Hình học 2D',
      category: 'Chế độ làm việc',
      icon: Shapes,
      action: () => setMode('geometry-2d'),
    },
    {
      id: 'mode_3d',
      label: 'Chuyển sang: Không gian Hình học 3D',
      category: 'Chế độ làm việc',
      icon: Box,
      action: () => setMode('geometry-3d'),
    },
    {
      id: 'mode_graph_2d',
      label: 'Chuyển sang: Đồ thị Hàm số 2D',
      category: 'Chế độ làm việc',
      icon: LineChart,
      action: () => setMode('graphing-2d'),
    },
    {
      id: 'mode_algebra',
      label: 'Chuyển sang: Bảng Đại số & Quản lý Biến',
      category: 'Chế độ làm việc',
      icon: Binary,
      action: () => setMode('algebra'),
    },
    {
      id: 'mode_whiteboard',
      label: 'Chuyển sang: Bảng Vẽ Tự Do & Giảng Dạy',
      category: 'Chế độ làm việc',
      icon: PenTool,
      action: () => setMode('whiteboard'),
    },
    {
      id: 'toggle_theme',
      label: `Chuyển sang giao diện ${theme === 'dark' ? 'Sáng' : 'Tối'}`,
      category: 'Giao diện',
      icon: theme === 'dark' ? Sun : Moon,
      action: toggleTheme,
    },
    {
      id: 'export_json',
      label: 'Lưu tài liệu hiện tại (.chmath JSON)',
      category: 'Tệp',
      icon: Download,
      action: () => {
        const scene = exportScene();
        const blob = new Blob([JSON.stringify(scene, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `ch_edtech_workspace_${Date.now()}.chmath`;
        a.click();
        URL.revokeObjectURL(url);
      },
    },
  ];

  const filteredActions = systemActions.filter((a) =>
    a.label.toLowerCase().includes(query.toLowerCase())
  );

  // Check if input looks like a direct mathematical command (e.g. "A = (2, 3)" or "Circle(A, 4)")
  const isDirectMathCommand =
    query.includes('=') || query.includes('(') || /^[A-Za-z]\s*\(/.test(query);

  const handleSelectAction = (action: () => void) => {
    action();
    onClose();
  };

  const handleExecuteDirectCommand = () => {
    if (!query.trim()) return;
    onExecuteCommand?.(query.trim());
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/60 backdrop-blur-sm z-50 flex items-start justify-center pt-24 p-4 animate-in fade-in duration-150">
      <div className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col font-sans transition-colors">
        {/* Search Bar Input */}
        <div className="h-14 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center space-x-3 shrink-0">
          <Search className="w-5 h-5 text-primary-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Tìm công cụ, chuyển chế độ hoặc nhập lệnh (VD: P = (2, 3))..."
            className="flex-1 bg-transparent text-sm text-slate-800 dark:text-slate-100 placeholder-slate-400 focus:outline-none"
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                if (isDirectMathCommand) {
                  handleExecuteDirectCommand();
                } else if (tools.length > 0) {
                  setTool2D(tools[0].id as any);
                  onClose();
                } else if (filteredActions.length > 0) {
                  handleSelectAction(filteredActions[0].action);
                }
              }
            }}
          />
          <kbd className="hidden sm:inline-flex items-center px-2 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 dark:bg-slate-800 rounded border border-slate-200 dark:border-slate-700">
            ESC để đóng
          </kbd>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-96 overflow-y-auto p-2 space-y-1 text-xs">
          {/* Direct Math Command execution preview */}
          {isDirectMathCommand && (
            <button
              onClick={handleExecuteDirectCommand}
              className="w-full text-left p-3 rounded-xl bg-primary-50 dark:bg-primary-950/40 border border-primary-200 dark:border-primary-800 flex items-center justify-between text-primary-700 dark:text-primary-300 transition-colors"
            >
              <div className="flex items-center space-x-2 font-mono">
                <Sparkles className="w-4 h-4 text-primary-500" />
                <span>Thực thi lệnh toán học: <strong>{query}</strong></span>
              </div>
              <ArrowRight className="w-4 h-4" />
            </button>
          )}

          {/* Mathematical Tools */}
          {tools.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Công cụ Toán học ({tools.length})
              </div>
              {tools.slice(0, 6).map((tool) => (
                <button
                  key={tool.id}
                  onClick={() => {
                    setMode('geometry-2d');
                    setTool2D(tool.id as any);
                    onClose();
                  }}
                  className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-200 transition-colors"
                >
                  <div className="flex items-center space-x-2.5">
                    <span className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 flex items-center justify-center font-bold text-primary-500 font-mono text-xs">
                      {tool.shortcut || '•'}
                    </span>
                    <div>
                      <span className="font-semibold">{tool.name}</span>
                      <p className="text-[11px] text-slate-400 line-clamp-1">{tool.description}</p>
                    </div>
                  </div>
                  <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded font-mono">
                    {tool.category}
                  </span>
                </button>
              ))}
            </div>
          )}

          {/* Workspace Actions */}
          {filteredActions.length > 0 && (
            <div className="space-y-1">
              <div className="px-2 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Thao tác & Chuyển chế độ ({filteredActions.length})
              </div>
              {filteredActions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => handleSelectAction(item.action)}
                    className="w-full text-left px-3 py-2 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-between text-slate-700 dark:text-slate-200 transition-colors"
                  >
                    <div className="flex items-center space-x-2.5">
                      <Icon className="w-4 h-4 text-slate-400" />
                      <span>{item.label}</span>
                    </div>
                    <span className="text-[10px] text-slate-400 font-mono">{item.category}</span>
                  </button>
                );
              })}
            </div>
          )}

          {tools.length === 0 && filteredActions.length === 0 && !isDirectMathCommand && (
            <div className="py-8 text-center text-slate-400">
              Không tìm thấy lệnh hoặc công cụ phù hợp với "{query}".
            </div>
          )}
        </div>

        {/* Footer shortcuts helper */}
        <div className="h-9 px-4 bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] text-slate-400 shrink-0">
          <div className="flex items-center space-x-3">
            <span>↑↓ để di chuyển</span>
            <span>↵ để chọn</span>
          </div>
          <div className="flex items-center space-x-1 font-mono text-[10px]">
            <Command className="w-3 h-3 inline" /> + K
          </div>
        </div>
      </div>
    </div>
  );
};
