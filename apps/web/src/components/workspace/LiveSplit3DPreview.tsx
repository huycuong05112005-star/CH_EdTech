// ==============================================================================
// CH EdTech — Live Synchronized 2D | 3D Split Preview & Inline 360° Orbit Pane
// Renders real-time interactive 360° 3D WebGL reconstruction right inside
// Freeform Drawing mode. Supports auto-rotate 360°, camera presets & full zoom.
// ==============================================================================

import React, { useEffect, useMemo, useState } from 'react';
import { Box, Maximize2, Minimize2, RotateCw, X, ExternalLink } from 'lucide-react';
import { useDrawingStore } from '../../store/drawingStore';
import { extractSketchGeometry, buildCustomSolidFromVertices } from '../../core/modeling3d/TrueSketchTo3D';
import { GeometryCanvas3D, CameraPreset } from '../../pages/workspace/GeometryCanvas3D';
import { polyhedronToGeometryDocument } from '../../pages/workspace/GeometryWorkspace';

interface LiveSplit3DPreviewProps {
  onExpand3D: () => void;
  onClose: () => void;
}

export const LiveSplit3DPreview: React.FC<LiveSplit3DPreviewProps> = ({
  onExpand3D,
  onClose,
}) => {
  const objects = useDrawingStore((s) => s.document.objects);
  const [debouncedObjects, setDebouncedObjects] = useState(objects);
  const [autoRotate, setAutoRotate] = useState(false);
  const [isExpandedInline, setIsExpandedInline] = useState(false);
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('isometric');

  // Debounce 3D topology rebuilds slightly so rapid multi-stroke sketching stays 120fps fluid
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedObjects(objects);
    }, 110);
    return () => window.clearTimeout(timer);
  }, [objects]);

  const { solid, geometryDoc, objectCount } = useMemo(() => {
    const allObjs = Object.values(debouncedObjects);
    const geom = extractSketchGeometry(allObjs);
    const builtSolid = buildCustomSolidFromVertices(geom, undefined, 4.5);
    return {
      solid: builtSolid,
      geometryDoc: polyhedronToGeometryDocument(builtSolid),
      objectCount: allObjs.length,
    };
  }, [debouncedObjects]);

  const camButtons: { id: CameraPreset; label: string }[] = [
    { id: 'isometric', label: '3D' },
    { id: 'front', label: 'Trước' },
    { id: 'top', label: 'Trên' },
    { id: 'right', label: 'Cạnh' },
  ];

  return (
    <div
      className={`${
        isExpandedInline
          ? 'absolute inset-0 z-40 w-full h-full'
          : 'w-[44%] min-w-[340px] max-w-[640px] h-full border-l border-slate-200 dark:border-slate-800 shrink-0'
      } bg-slate-950 flex flex-col relative animate-in slide-in-from-right-4 duration-200`}
    >
      {/* Compact Header with 360° & Angle Controls */}
      <div className="h-10 px-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100 truncate">
            {objectCount > 0 ? solid.label : 'Vẽ bên trái hoặc dán ảnh (Ctrl+V)'}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {/* Quick Camera Views */}
          <div className="hidden sm:flex items-center bg-slate-800/80 rounded-md p-0.5 border border-slate-700/70">
            {camButtons.map((cam) => (
              <button
                key={cam.id}
                onClick={() => setCameraPreset(cam.id)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-semibold transition-colors ${
                  cameraPreset === cam.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {cam.label}
              </button>
            ))}
          </div>

          {/* 360 Auto-Rotate Toggle */}
          <button
            onClick={() => setAutoRotate((v) => !v)}
            className={`px-2 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap ${
              autoRotate
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-slate-800 text-slate-200 hover:bg-slate-700 border border-slate-700'
            }`}
            title="Tự động xoay 360° liên tục quanh mô hình"
          >
            <RotateCw className={`w-3 h-3 ${autoRotate ? 'animate-spin' : ''}`} />
            <span>Xoay 360°</span>
          </button>

          {/* Expand 360° Inline inside Freeform Draw */}
          <button
            onClick={() => setIsExpandedInline((v) => !v)}
            className="p-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition-colors"
            title={isExpandedInline ? 'Thu về song song 2D | 3D' : 'Phóng to xoay 360° toàn khung tại chỗ'}
          >
            {isExpandedInline ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>

          {/* Jump to Full 3D Workspace Studio */}
          <button
            onClick={onExpand3D}
            className="px-2 py-1 rounded-md bg-primary-600 hover:bg-primary-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Mở trong Không Gian 3D đầy đủ công cụ"
          >
            <ExternalLink className="w-3 h-3" />
            <span className="hidden md:inline">Studio 3D</span>
          </button>

          <button
            onClick={() => {
              setIsExpandedInline(false);
              onClose();
            }}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Thu gọn khung 3D"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 360° WebGL Viewport */}
      <div className="flex-1 relative overflow-hidden">
        <GeometryCanvas3D
          document={geometryDoc}
          tool="orbit"
          activeStepId={null}
          selectedElementId={null}
          onSelectElement={() => {}}
          onAddPoint={() => {}}
          onAddSegment={() => {}}
          freehandStrokes={[]}
          onAddStroke={() => {}}
          showGrid={true}
          showAxes={true}
          cameraPreset={cameraPreset}
          autoHiddenEdges={true}
          polyhedron={solid}
          autoRotate={autoRotate}
        />

        {/* Bottom 360° Navigation Hint */}
        <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-slate-900/80 backdrop-blur-md border border-slate-700/80 text-[10px] text-slate-300 whitespace-nowrap shadow-md">
          Kéo chuột để xoay 360° tự do • Cuộn để phóng to/thu nhỏ • Chuột phải để dịch khung
        </div>
      </div>
    </div>
  );
};
