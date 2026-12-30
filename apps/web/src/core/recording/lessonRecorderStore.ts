// ==============================================================================
// CH EdTech — Persistent Global Lesson Video Recorder Store (Zustand)
// Lives outside individual canvas components so recording NEVER stops or drops
// when switching between Bảng Phấn, Vẽ & Dựng Hình, 3D, Đồ Thị, or changing pages.
// ==============================================================================

import { create } from 'zustand';

export type RecordingMode = 'web_board' | 'screen';
export type RecordingStatus = 'idle' | 'recording' | 'paused';

interface RecorderRuntime {
  recorder: MediaRecorder | null;
  chunks: BlobPart[];
  streams: MediaStream[];
  rafId: number | null;
  timerId: number | null;
  compositeCanvas: HTMLCanvasElement | null;
}

const runtime: RecorderRuntime = {
  recorder: null,
  chunks: [],
  streams: [],
  rafId: null,
  timerId: null,
  compositeCanvas: null,
};

function cleanupRuntime() {
  if (runtime.rafId !== null) {
    cancelAnimationFrame(runtime.rafId);
    runtime.rafId = null;
  }
  if (runtime.timerId !== null) {
    window.clearInterval(runtime.timerId);
    runtime.timerId = null;
  }
  runtime.streams.forEach((s) => s.getTracks().forEach((t) => t.stop()));
  runtime.streams = [];
  runtime.recorder = null;
  runtime.compositeCanvas = null;
}

interface LessonRecorderState {
  status: RecordingStatus;
  activeMode: RecordingMode;
  seconds: number;
  includeMic: boolean;
  errorTip: string;
  setIncludeMic: (v: boolean) => void;
  clearError: () => void;
  startRecording: (mode: RecordingMode, lessonTitle: string) => Promise<void>;
  togglePause: () => void;
  stopRecording: (lessonTitle: string) => void;
}

export const useLessonRecorderStore = create<LessonRecorderState>((set, get) => ({
  status: 'idle',
  activeMode: 'web_board',
  seconds: 0,
  includeMic: true,
  errorTip: '',

  setIncludeMic: (v) => set({ includeMic: v }),
  clearError: () => set({ errorTip: '' }),

  startRecording: async (mode, lessonTitle) => {
    if (get().status !== 'idle') return;
    set({ errorTip: '' });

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
        runtime.streams.push(videoStream);
      } else {
        // Persistent Multi-Canvas Composite Loop: follows ANY active canvas across tabs/pages!
        const viewportEl = document.getElementById('ch-workspace-viewport') || document.body;
        const vRect = viewportEl.getBoundingClientRect();
        const cw = Math.max(960, Math.min(1920, Math.round(vRect.width || 1280)));
        const ch = Math.max(540, Math.min(1080, Math.round(vRect.height || 720)));

        const composite = document.createElement('canvas');
        composite.width = cw;
        composite.height = ch;
        const cctx = composite.getContext('2d');
        if (!cctx) throw new Error('Không thể khởi tạo luồng ghi hình.');
        runtime.compositeCanvas = composite;

        const drawFrame = () => {
          const root = document.getElementById('ch-workspace-viewport') || document.body;
          const rootRect = root.getBoundingClientRect();
          const rw = Math.max(1, rootRect.width);
          const rh = Math.max(1, rootRect.height);

          cctx.fillStyle = '#0f172a';
          cctx.fillRect(0, 0, cw, ch);

          const canvases = Array.from(root.querySelectorAll('canvas'));
          for (const cv of canvases) {
            const r = cv.getBoundingClientRect();
            if (r.width < 40 || r.height < 40 || cv.width === 0 || cv.height === 0) continue;
            const dx = ((r.left - rootRect.left) / rw) * cw;
            const dy = ((r.top - rootRect.top) / rh) * ch;
            const dw = (r.width / rw) * cw;
            const dh = (r.height / rh) * ch;
            try {
              cctx.drawImage(cv, dx, dy, dw, dh);
            } catch {
              // Skip unreadable/unready canvas frame gracefully
            }
          }
          runtime.rafId = requestAnimationFrame(drawFrame);
        };
        drawFrame();

        videoStream = composite.captureStream(30);
        runtime.streams.push(videoStream);
      }

      const finalTracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];
      const sysAudioTracks = videoStream.getAudioTracks();
      if (sysAudioTracks.length > 0) finalTracks.push(...sysAudioTracks);

      if (get().includeMic && navigator.mediaDevices?.getUserMedia) {
        try {
          const micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
          runtime.streams.push(micStream);
          finalTracks.push(...micStream.getAudioTracks());
        } catch {
          // Graceful fallback without mic if blocked or missing hardware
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

      runtime.chunks = [];
      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) runtime.chunks.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(runtime.chunks, { type: mimeType || 'video/webm' });
        if (blob.size > 0) {
          const url = URL.createObjectURL(blob);
          const safeTitle = (lessonTitle || 'bai_giang_ch_edtech')
            .replace(/[\\/:*?"<>|]+/g, '_')
            .replace(/\s+/g, '_')
            .slice(0, 48);
          const a = document.createElement('a');
          a.href = url;
          a.download = `video_${safeTitle}_${Date.now()}.webm`;
          a.click();
          setTimeout(() => URL.revokeObjectURL(url), 5000);
        }
        cleanupRuntime();
        set({ status: 'idle', seconds: 0 });
      };

      // Handle user clicking browser's native "Stop sharing" button in screen mode
      videoStream.getVideoTracks()[0]?.addEventListener('ended', () => {
        if (recorder.state !== 'inactive') recorder.stop();
      });

      runtime.recorder = recorder;
      recorder.start(1000);
      set({ status: 'recording', activeMode: mode, seconds: 0 });

      runtime.timerId = window.setInterval(() => {
        set((s) => ({ seconds: s.seconds + 1 }));
      }, 1000);
    } catch (err) {
      cleanupRuntime();
      set({
        status: 'idle',
        seconds: 0,
        errorTip: err instanceof Error ? err.message : 'Không thể bắt đầu quay video.',
      });
      setTimeout(() => set({ errorTip: '' }), 4000);
    }
  },

  togglePause: () => {
    const rec = runtime.recorder;
    const st = get().status;
    if (!rec) return;
    if (st === 'recording' && rec.state === 'recording') {
      rec.pause();
      if (runtime.timerId !== null) {
        window.clearInterval(runtime.timerId);
        runtime.timerId = null;
      }
      set({ status: 'paused' });
    } else if (st === 'paused' && rec.state === 'paused') {
      rec.resume();
      runtime.timerId = window.setInterval(() => {
        set((s) => ({ seconds: s.seconds + 1 }));
      }, 1000);
      set({ status: 'recording' });
    }
  },

  stopRecording: (_lessonTitle) => {
    const rec = runtime.recorder;
    if (rec && rec.state !== 'inactive') {
      rec.stop();
    } else {
      cleanupRuntime();
      set({ status: 'idle', seconds: 0 });
    }
  },
}));
