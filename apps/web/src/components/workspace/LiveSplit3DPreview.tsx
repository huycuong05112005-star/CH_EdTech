// ==============================================================================
// CH EdTech — Live Synchronized 2D | 3D Split Preview Pane
// Renders real-time 3D WebGL reconstruction right beside the 2D drawing canvas.
// ==============================================================================

import React, { useMemo } from 'react';
import { Box, Maximize2, X } from 'lucide-react';
import { useDrawingStore } from '../../store/drawingStore';
import { extractSketchGeometry, buildCustomSolidFromVertices } from '../../core/modeling3d/TrueSketchTo3D';
import { GeometryCanvas3D } from '../../pages/workspace/GeometryCanvas3D';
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

  const { solid, geometryDoc, objectCount } = useMemo(() => {
    const allObjs = Object.values(objects);
    const geom = extractSketchGeometry(allObjs);
    const builtSolid = buildCustomSolidFromVertices(geom, undefined, 4.5);
    return {
      solid: builtSolid,
      geometryDoc: polyhedronToGeometryDocument(builtSolid),
      objectCount: allObjs.length,
    };
  }, [objects]);

  return (
    <div className="w-[42%] min-w-[340px] max-w-[620px] h-full border-l border-slate-200 dark:border-slate-800 bg-slate-950 flex flex-col relative shrink-0 animate-in slide-in-from-right-4 duration-200">
      {/* Compact Header */}
      <div className="h-10 px-3 bg-slate-900/95 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse shrink-0" />
          <Box className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          <span className="text-xs font-semibold text-slate-100 truncate">
            {objectCount > 0 ? solid.label : 'Vẽ bên trái để xem 3D trực tiếp'}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={onExpand3D}
            className="px-2 py-1 rounded-md bg-primary-600 hover:bg-primary-500 text-white text-[11px] font-semibold flex items-center gap-1 transition-colors whitespace-nowrap"
            title="Mở toàn màn hình Không Gian 3D"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Mở 3D</span>
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            title="Đóng xem trước song song"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Interactive 3D Viewport */}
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
          cameraPreset="isometric"
          autoHiddenEdges={true}
          polyhedron={solid}
        />
      </div>
    </div>
  );
};
