// ==============================================================================
// CH EdTech — Lesson Video Recorder (Quay Video Buổi Học .webm)
// Supports Board+Mic direct capture (instant start, zero popup) and Full Screen+3D capture.
// ==============================================================================

import React, { useEffect, useRef, useState } from 'react';
import { Video, Square, Pause, Play, Mic, MicOff, ChevronDown, Monitor } from 'lucide-react';

interface LessonRecorderControlProps {
  boardCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  overlayCanvasRef: React.RefObject<HTMLCanvasElement | null>;
  lessonTitle: string;
}

type RecordMode = 'board' | 'screen';

export const LessonRecorderControl: React.FC<LessonRecorderControlProps> = ({
  boardCanvasRef,
  overlayCanvasRef,
  lessonTitle,
}) => {
  const [status, setStatus] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [seconds, setSeconds] = useState<number>(0);
  const [includeMic, setIncludeMic] = useState<boolean>(true);
  const [menuOpen, setMenuOpen] = useState<boolean>(false);
  const [errorTip, setErrorTip] = useState<string>('');

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const streamsRef = useRef<MediaStream[]>([]);
  const rafRef = useRef<number | null>(null);
  const timerRef = useRef<number | null>(null);

  const cleanupStreams = () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    streamsRef.current.forEach((s) => s.getTracks().forEach((t) => t.stop()));
    streamsRef.current = [];
  };

  useEffect(() => () => cleanupStreams(), []);

  const formatDuration = (s: number) => {
    const mins = Math.floor(s / 60).toString().padStart(2, '0');
    const secs = (s % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const startRecording = async (mode: RecordMode) => {
    setMenuOpen(false);
    setErrorTip('');

    try {
      let videoStream: MediaStream;

      if (mode === 'screen') {
        if (!navigator.mediaDevices?.getDisplayMedia) {
          throw new Error('Trình duyệt không hỗ trợ quay toàn màn hình.');
        }
        videoStream = await navigator.mediaDevices.getDisplayMedia({
          video: { frameRate: 30 },
          audio: true,
        });
        streamsRef.current.push(videoStream);
      } else {
        const baseCanvas = boardCanvasRef.current;
        if (!baseCanvas) throw new Error('Chưa tìm thấy bảng viết.');

        const composite = document.createElement('canvas');
        composite.width = Math.max(640, Math.min(1920, baseCanvas.clientWidth || 1280));
        composite.height = Math.max(360, Math.min(1080, baseCanvas.clientHeight || 720));
        const cctx = composite.getContext('2d');
        if (!cctx) throw new Error('Không tạo được luồng ghi hình bảng.');

        const drawFrame = () => {
          const b = boardCanvasRef.current;
          const o = overlayCanvasRef.current;
          if (b) cctx.drawImage(b, 0, 0, composite.width, composite.height);
          if (o) cctx.drawImage(o, 0, 0, composite.width, composite.height);
          rafRef.current = requestAnimationFrame(drawFrame);
        };
        drawFrame();

        videoStream = composite.captureStream(30);
        streamsRef.current.push(videoStream);
      }

      const finalTracks = [...videoStream.getVideoTracks()];
      const sysAudioTracks = videoStream.getAudioTracks();
      if (sysAudioTracks.length > 0) finalTracks.push(...sysAudioTracks);

      if (includeMic && navigator.mediaDevices?.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          streamsRef.current.push(micStream);
          finalTracks.push(...micStream.getAudioTracks());
        } catch {
          // Graceful silent video fallback if no mic permission / device
        }
      }

      const combinedStream = new MediaStream(finalTracks);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
        ? 'video/webm;codecs=vp9,opus'
        : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : '';

      const recorder = mimeType
        ? new MediaRecorder(combinedStream, { mimeType })
        : new MediaRecorder(combinedStream);

      chunksRef.current = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const safeTitle = (lessonTitle || 'bai_giang')
            .replace(/[\\/:*?"<>|]+/g, '_')
            .replace(/\s+/g, '_')
            .slice(0, 48);
          const a = document.createElement('a');
          a.href = url;
          a.download = `video_${safeTitle}_${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }
        cleanupStreams();
        setStatus('idle');
        setSeconds(0);
      };

      // Handle browser "Stop sharing" button in screen mode
      videoStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorder.state !== 'inactive') recorder.stop();
      });

      recorderRef.current = recorder;
      recorder.start(1000);
      setSeconds(0);
      setStatus('recording');
      timerRef.current = window.setInterval(() => {
        setSeconds((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      cleanupStreams();
      setStatus('idle');
      setErrorTip(err instanceof Error ? err.message : 'Không thể bắt đầu quay video.');
      setTimeout(() => setErrorTip(''), 4000);
    }
  };

  const togglePause = () => {
    const rec = recorderRef.current;
    if (!rec) return;
    if (status === 'recording' && rec.state === 'recording') {
      rec.pause();
      if (timerRef.current !== null) {
        window.clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setStatus('paused');
    } else if (status === 'paused' && rec.state === 'paused') {
      rec.resume();
      timerRef.current = window.setInterval(() => setSeconds((p) => p + 1), 1000);
      setStatus('recording');
    }
  };

  const stopRecording = () => {
    const rec = recorderRef.current;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupStreams();
      setStatus('idle');
    }
  };

  if (status !== 'idle') {
    return (
      <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-950/90 border border-rose-500/70 text-rose-100 text-xs font-semibold shadow-sm">
        <span
          className={`w-2 h-2 rounded-full ${
            status === 'recording' ? 'bg-rose-500 animate-pulse' : 'bg-amber-400'
          }`}
        />
        <span className="font-mono tabular-nums">{formatDuration(seconds)}</span>
        <button
          onClick={togglePause}
          className="p-1 rounded hover:bg-rose-900/80 text-rose-200"
          title={status === 'recording' ? 'Tạm dừng quay' : 'Tiếp tục quay'}
        >
          {status === 'recording' ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
        </button>
        <button
          onClick={stopRecording}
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
    <div className="relative">
      <button
        onClick={() => setMenuOpen((v) => !v)}
        className="px-2.5 py-1.5 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-200 border border-rose-700/60 font-semibold flex items-center gap-1 text-xs transition-colors"
        title="Quay video buổi học & lưu file .webm về máy"
      >
        <Video className="w-3.5 h-3.5 text-rose-400" />
        <span className="hidden lg:inline">Quay bài</span>
        <ChevronDown className="w-3 h-3 opacity-70" />
      </button>

      {menuOpen && (
        <div
          onMouseLeave={() => setMenuOpen(false)}
          className="absolute right-0 top-9 z-50 w-64 bg-slate-900 border border-slate-700 rounded-xl shadow-2xl p-2 space-y-1.5 text-xs text-slate-200"
        >
          <div className="flex items-center justify-between px-2 py-1 rounded-lg bg-slate-800/80">
            <span className="flex items-center gap-1.5 text-[11px] font-medium">
              {includeMic ? <Mic className="w-3.5 h-3.5 text-emerald-400" /> : <MicOff className="w-3.5 h-3.5 text-slate-400" />}
              Thu âm Micro giọng giảng
            </span>
            <button
              onClick={() => setIncludeMic((v) => !v)}
              className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                includeMic ? 'bg-emerald-600 text-white' : 'bg-slate-700 text-slate-300'
              }`}
            >
              {includeMic ? 'BẬT' : 'TẮT'}
            </button>
          </div>

          <button
            onClick={() => startRecording('board')}
            className="w-full text-left px-2.5 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/35 border border-rose-500/40 text-rose-100 font-semibold flex items-start gap-2"
          >
            <Video className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <div>Quay Bảng Viết Ngay</div>
              <div className="text-[10px] text-rose-200/75 font-normal">Ghi hình 30fps bảng viết + Mic, lưu .webm</div>
            </div>
          </button>

          <button
            onClick={() => startRecording('screen')}
            className="w-full text-left px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold flex items-start gap-2"
          >
            <Monitor className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
            <div>
              <div>Quay Toàn Màn Hình + 3D</div>
              <div className="text-[10px] text-slate-400 font-normal">Ghi cả Bảng, Casio 580VN và xoay 3D</div>
            </div>
          </button>
        </div>
      )}

      {errorTip && (
        <div className="absolute right-0 top-10 z-50 w-60 px-2.5 py-1.5 rounded-lg bg-rose-900 text-rose-100 text-[11px] shadow-xl border border-rose-500">
          {errorTip}
        </div>
      )}
    </div>
  );
};
