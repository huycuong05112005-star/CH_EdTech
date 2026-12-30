// ==============================================================================
// CH EdTech — Global Lesson Video Recorder Control (Quay Video Buổi Học .webm)
// Backed by persistent Zustand store so switching tabs/pages never drops recording.
// ==============================================================================

import React, { useState } from 'react';
import { Video, Square, Pause, Play, Mic, MicOff, ChevronDown, Monitor } from 'lucide-react';
import { useLessonRecorderStore } from '../../core/recording/lessonRecorderStore';

interface LessonRecorderControlProps {
  lessonTitle?: string;
}

export const LessonRecorderControl: React.FC<LessonRecorderControlProps> = ({
  lessonTitle = 'bai_giang_ch_edtech',
}) => {
  const {
    status,
    activeMode,
    seconds,
    includeMic,
    errorTip,
    setIncludeMic,
    startRecording,
    togglePause,
    stopRecording,
  } = useLessonRecorderStore();

  const [menuOpen, setMenuOpen] = useState(false);

  const formatDuration = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, '0');
    const secs = (s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  if (status !== 'idle') {
    return (
      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/95 border border-rose-500/80 text-rose-100 text-xs font-semibold shadow-sm shrink-0">
        <span
          className={`w-2 h-2 rounded-full ${
            status === 'recording' ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'
          }`}
        />
        <span className="text-[10px] uppercase tracking-wider text-rose-300 hidden xl:inline">
          {activeMode === 'screen' ? 'Full' : 'Web'}
        </span>
        <span className="font-mono tabular-nums">{formatDuration(seconds)}</span>
        <button
          onClick={togglePause}
          className="p-1 rounded hover:bg-rose-900/80 text-rose-200"
          title={status === 'recording' ? 'Tạm dừng quay' : 'Tiếp tục quay'}
        >
          {status === 'recording' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          onClick={() => stopRecording(lessonTitle)}
          className="px-1.5 py-0.5 rounded bg-rose-600 hover:bg-rose-500 text-white font-bold flex items-center gap-1 text-[11px]"
          title="Dừng quay & Tải video (.webm) về máy"
        >
          <Square className="w-3 h-3 fill-current" />
          <span>Lưu Video</span>
        </button>
      </div>
    );
  }

  return (
    <div className="relative shrink-0">
      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-200 border border-rose-200 dark:border-rose-700/60 font-semibold flex items-center gap-1 text-xs transition-colors whitespace-nowrap"
        title="Quay video buổi học xuyên suốt (không bị ngắt khi chuyển bảng / trang)"
      >
        <Video className="w-3.5 h-3.5 text-rose-500 dark:text-rose-400 shrink-0" />
        <span className="hidden md:inline">Quay bài</span>
        <ChevronDown className="w-3 h-3 opacity-70" />
      </button>

      {menuOpen && (
        <div
          onMouseLeave={() => setMenuOpen(false)}
          className="absolute right-0 top-9 z-50 w-72 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 space-y-1.5 text-xs text-slate-200"
        >
          <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-800/80">
            <span className="flex items-center gap-1.5 text-[11px] font-medium">
              {includeMic ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5 text-slate-400" />}
              Thu âm Micro giọng giảng
            </span>
            <button
              onClick={() => setIncludeMic(!includeMic)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                includeMic ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {includeMic ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          <button
            onClick={() => {
              setMenuOpen(false);
              startRecording('web_board', lessonTitle);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-100 font-semibold flex items-start gap-2"
          >
            <Video className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div>Quay Vùng Bảng Web (Liên Tục)</div>
              <div className="text-[10px] text-rose-200/75 font-normal">
                Chuyển giữa Bảng Phấn, Vẽ & Dựng Hình, 3D, Trang mới không bị dừng quay
              </div>
            </div>
          </button>

          <button
            onClick={() => {
              setMenuOpen(false);
              startRecording('screen', lessonTitle);
            }}
            className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-start gap-2"
          >
            <Monitor className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div>Quay Toàn Màn Hình / Full App</div>
              <div className="text-[10px] text-slate-400 font-normal">
                Quay đầy đủ cả thanh công cụ, Casio 580VN & chuyển trang không ngắt
              </div>
            </div>
          </button>
        </div>
      )}

      {errorTip && (
        <div className="absolute right-0 top-10 z-50 w-64 px-2.5 py-1.5 rounded-lg bg-rose-900 text-rose-100 text-[11px] shadow-xl border border-rose-500">
          {errorTip}
        </div>
      )}
    </div>
  );
};
