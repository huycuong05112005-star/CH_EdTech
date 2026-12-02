// ==============================================================================
// CH EdTech — Dockable Properties Inspector & Object Hierarchy Panel
// ==============================================================================

import React, { useState } from 'react';
import { useDrawingStore } from '../../store/drawingStore';
import { NodeType } from '../../core/drawing/types';
import {
  Sliders,
  Layers,
  Eye,
  EyeOff,
  Lock,
  Unlock,
  Trash2,
  ChevronRight,
  ChevronLeft,
  ArrowUpRight,
} from 'lucide-react';

interface InspectorProps {
  onOpen3DStudio?: () => void;
}

export const DockablePropertiesInspector: React.FC<InspectorProps> = ({ onOpen3DStudio }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'properties' | 'objects' | 'layers'>('properties');
  const [extrudeHeight, setExtrudeHeight] = useState<number>(3.0);

  const {
    document,
    stroke,
    fill,
    setStroke,
    setFill,
    updateObject,
    removeObject,
    selectObject,
    convertNodeType,
    deleteNode,
    extrudeSelected,
  } = useDrawingStore();

  const selectedId = document.selectedIds[0];
  const selectedObj = selectedId ? document.objects[selectedId] : null;

  const colorPalette = [
    '#38bdf8', // Sky Blue
    '#3b82f6', // Royal Blue
    '#10b981', // Emerald
    '#f59e0b', // Amber
    '#ef4444', // Red
    '#ec4899', // Pink
    '#8b5cf6', // Violet
    '#ffffff', // White
    '#0f172a', // Slate 900
  ];

  if (!isOpen) {
    return (
      <button
        onClick={() => setIsOpen(true)}
        className="absolute right-3 top-3 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border border-slate-200 dark:border-slate-800 px-2.5 py-1.5 rounded-lg shadow-md text-slate-600 dark:text-slate-300 hover:text-primary-600 dark:hover:text-primary-400 flex items-center gap-1.5 text-xs font-semibold transition-all hover:border-primary-500/50"
        title="Mở Bảng Thuộc Tính Đối Tượng"
      >
        <Sliders className="w-3.5 h-3.5 text-primary-500" />
        <span>Thuộc tính</span>
        <ChevronLeft className="w-3.5 h-3.5 text-slate-400" />
      </button>
    );
  }

  return (
    <div className="absolute right-0 top-8 bottom-8 w-72 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-l border-slate-200 dark:border-slate-800 shadow-xl flex flex-col text-xs transition-colors">
      {/* Top Header & Tabs */}
      <div className="h-10 border-b border-slate-200 dark:border-slate-800 px-2 flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setActiveTab('properties')}
            className={`px-2 py-1 rounded-md font-semibold flex items-center space-x-1 transition-colors ${
              activeTab === 'properties'
                ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Sliders className="w-3.5 h-3.5" />
            <span>Thuộc tính</span>
          </button>
          <button
            onClick={() => setActiveTab('objects')}
            className={`px-2 py-1 rounded-md font-semibold flex items-center space-x-1 transition-colors ${
              activeTab === 'objects'
                ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <span>Đối tượng</span>
          </button>
          <button
            onClick={() => setActiveTab('layers')}
            className={`px-2 py-1 rounded-md font-semibold flex items-center space-x-1 transition-colors ${
              activeTab === 'layers'
                ? 'bg-primary-50 dark:bg-primary-950/50 text-primary-600 dark:text-primary-400'
                : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Lớp</span>
          </button>
        </div>
        <button
          onClick={() => setIsOpen(false)}
          className="p-1 rounded hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-400"
          title="Thu gọn bảng"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {/* TAB 1: PROPERTIES */}
        {activeTab === 'properties' && (
          <div className="space-y-4">
            {selectedObj ? (
              <div className="bg-slate-50 dark:bg-slate-800/50 p-2.5 rounded-lg border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-slate-800 dark:text-slate-200 flex items-center justify-between">
                  <span>{selectedObj.name}</span>
                  <span className="text-[10px] uppercase font-mono px-1.5 py-0.5 rounded bg-primary-100 dark:bg-primary-950 text-primary-600 dark:text-primary-400">
                    {selectedObj.type}
                  </span>
                </div>
              </div>
            ) : (
              <div className="bg-slate-50 dark:bg-slate-800/40 p-2 rounded-lg border border-slate-200 dark:border-slate-800 flex items-center justify-between text-slate-500 text-[11px]">
                <span>Chưa chọn đối tượng</span>
                <span className="font-mono bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 rounded text-[10px]">Nét vẽ mặc định</span>
              </div>
            )}

            {/* Stroke Color & Width */}
            <div className="space-y-2">
              <label className="font-semibold text-slate-700 dark:text-slate-300">Màu viền & Nét vẽ</label>
              <div className="flex flex-wrap gap-1.5">
                {colorPalette.map((c) => (
                  <button
                    key={c}
                    onClick={() => {
                      if (selectedId) {
                        const baseStroke = selectedObj?.stroke || stroke || { color: '#0284c7', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' };
                        updateObject(selectedId, { stroke: { ...baseStroke, color: c } });
                      } else {
                        setStroke({ color: c });
                      }
                    }}
                    style={{ backgroundColor: c }}
                    className={`w-6 h-6 rounded-md border ${
                      (selectedObj?.stroke?.color || stroke?.color || '#0284c7') === c
                        ? 'ring-2 ring-primary-500 border-white'
                        : 'border-slate-300 dark:border-slate-700'
                    }`}
                  />
                ))}
              </div>

              {/* Stroke Width Slider */}
              <div className="pt-2">
                <div className="flex justify-between text-slate-500 mb-1">
                  <span>Độ dày nét</span>
                  <span className="font-mono">
                    {selectedObj?.stroke?.width ?? stroke?.width ?? 2} px
                  </span>
                </div>
                <input
                  type="range"
                  min="1"
                  max="20"
                  step="0.5"
                  value={selectedObj?.stroke?.width ?? stroke?.width ?? 2}
                  onChange={(e) => {
                    const w = parseFloat(e.target.value);
                    if (selectedId) {
                      const baseStroke = selectedObj?.stroke || stroke || { color: '#0284c7', width: 2, opacity: 1, lineCap: 'round', lineJoin: 'round' };
                      updateObject(selectedId, { stroke: { ...baseStroke, width: w } });
                    } else {
                      setStroke({ width: w });
                    }
                  }}
                  className="w-full accent-primary-600"
                />
              </div>
            </div>

            {/* Fill Controls */}
            <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Tô màu (Fill)</label>
                <input
                  type="checkbox"
                  checked={selectedObj ? !!selectedObj.fill?.enabled : (fill?.enabled ?? false)}
                  onChange={(e) => {
                    const enabled = e.target.checked;
                    if (selectedId) {
                      updateObject(selectedId, {
                        fill: {
                          color: selectedObj?.fill?.color || '#0284c7',
                          opacity: selectedObj?.fill?.opacity || 0.2,
                          enabled,
                        },
                      });
                    } else {
                      setFill({ enabled });
                    }
                  }}
                  className="accent-primary-600 rounded"
                />
              </div>
            </div>

            {/* Bézier Node Controls */}
            {selectedObj && selectedObj.type === 'bezier_path' && (
              <div className="space-y-2 pt-2 border-t border-slate-200 dark:border-slate-800">
                <label className="font-semibold text-slate-700 dark:text-slate-300">Chế độ Nút Bézier</label>
                {document.activeNodeId && document.activeNodeId.objectId === selectedId ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-3 gap-1">
                      {(['corner', 'smooth', 'symmetric'] as NodeType[]).map((t) => (
                        <button
                          key={t}
                          onClick={() => convertNodeType(selectedId, document.activeNodeId!.nodeId, t)}
                          className="px-2 py-1 rounded bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-[11px] capitalize text-slate-700 dark:text-slate-300"
                        >
                          {t === 'corner' ? 'Góc' : t === 'smooth' ? 'Mượt' : 'Đối xứng'}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={() => deleteNode(selectedId, document.activeNodeId!.nodeId)}
                      className="w-full py-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-950/30 rounded border border-red-200 dark:border-red-900 text-xs"
                    >
                      Xóa nút đang chọn
                    </button>
                  </div>
                ) : (
                  <div className="text-slate-400 italic">
                    Chuyển sang công cụ Direct Select (A) và nhấp vào một nút để chỉnh sửa.
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: OBJECT HIERARCHY */}
        {activeTab === 'objects' && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold mb-2">
              <span>Đối tượng ({Object.keys(document.objects).length})</span>
              <span className="text-[10px] text-slate-400">Đồng bộ 2 chiều</span>
            </div>
            {Object.values(document.objects).length === 0 ? (
              <div className="text-slate-400 italic text-center py-6 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                Bản vẽ chưa có đối tượng nào.
                <div className="text-[11px] text-slate-500 mt-1">Dùng Bút (P) hoặc Hình học để bắt đầu vẽ.</div>
              </div>
            ) : (
              Object.values(document.objects).map((obj) => {
                const isSelected = document.selectedIds.includes(obj.id);
                return (
                  <div
                    key={obj.id}
                    onClick={() => selectObject(obj.id)}
                    className={`p-2 rounded-lg border flex items-center justify-between cursor-pointer transition-colors ${
                      isSelected
                        ? 'bg-primary-50 dark:bg-primary-950/40 border-primary-300 dark:border-primary-800 shadow-xs'
                        : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <div className="flex items-center space-x-2 truncate">
                      <div
                        className="w-3 h-3 rounded-full shrink-0 border border-black/20"
                        style={{ backgroundColor: obj.stroke?.color || (obj as any).fillColor || '#0284c7' }}
                      />
                      <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                        {obj.name}
                      </span>
                    </div>

                    <div className="flex items-center space-x-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => updateObject(obj.id, { visible: !obj.visible })}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        title={obj.visible ? 'Ẩn đối tượng' : 'Hiện đối tượng'}
                      >
                        {obj.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5 text-slate-500" />}
                      </button>
                      <button
                        onClick={() => updateObject(obj.id, { locked: !obj.locked })}
                        className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                        title={obj.locked ? 'Mở khóa đối tượng' : 'Khóa đối tượng'}
                      >
                        {obj.locked ? <Lock className="w-3.5 h-3.5 text-amber-500" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        onClick={() => removeObject(obj.id)}
                        className="p-1 text-slate-400 hover:text-red-500"
                        title="Xóa đối tượng"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* TAB 3: LAYERS MANAGEMENT */}
        {activeTab === 'layers' && (
          <div className="space-y-4">
            <div className="flex items-center justify-between text-slate-700 dark:text-slate-300 font-semibold">
              <span>Hệ thống Lớp (Layers)</span>
              <button
                onClick={() => {}}
                className="px-2 py-0.5 rounded bg-primary-50 dark:bg-primary-950 text-primary-600 dark:text-primary-400 text-[11px] font-bold"
              >
                + Thêm Lớp
              </button>
            </div>

            {document.layers.map((l) => (
              <div
                key={l.id}
                className="p-2.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/40 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">{l.name}</span>
                  <div className="flex items-center space-x-1">
                    <button className="p-1 text-slate-400 hover:text-slate-600">
                      <Eye className="w-3.5 h-3.5" />
                    </button>
                    <button className="p-1 text-slate-400 hover:text-slate-600">
                      <Unlock className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center space-x-2 text-[11px] text-slate-500">
                  <span>Độ mờ:</span>
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={l.opacity}
                    onChange={() => {}}
                    className="w-full accent-primary-600 h-1"
                  />
                  <span>{Math.round(l.opacity * 100)}%</span>
                </div>
              </div>
            ))}

            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <div className="font-semibold text-slate-700 dark:text-slate-300">Đùn Khối 3D (Extrude)</div>
              <p className="text-slate-500 text-[11px]">
                Chọn một hình khép kín trên Canvas và đùn thành khối 3D.
              </p>
              <div className="flex justify-between text-slate-500 text-[11px]">
                <span>Chiều cao đùn:</span>
                <span className="font-mono">{extrudeHeight} units</span>
              </div>
              <input
                type="range"
                min="0.5"
                max="10.0"
                step="0.5"
                value={extrudeHeight}
                onChange={(e) => setExtrudeHeight(parseFloat(e.target.value))}
                className="w-full accent-primary-600 h-1"
              />
              <button
                onClick={() => {
                  const solid = extrudeSelected(extrudeHeight);
                  if (solid && onOpen3DStudio) {
                    onOpen3DStudio();
                  }
                }}
                disabled={!selectedObj}
                className="w-full py-1.5 bg-primary-600 hover:bg-primary-500 disabled:opacity-40 text-white rounded-lg font-semibold flex items-center justify-center space-x-1.5 shadow-sm text-xs transition-colors"
              >
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Extrude sang 3D</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

