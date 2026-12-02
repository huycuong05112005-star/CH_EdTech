import React, { useState, useRef, useEffect } from 'react';
import { Tool2D } from './GeometryCanvas2D';
import {
  MousePointer,
  Trash2,
  Dot,
  Divide,
  Crosshair,
  Minus,
  Maximize2,
  ArrowUpRight,
  GitCommit,
  Circle,
  Shapes,
  Ruler,
  Compass,
  Scissors,
} from 'lucide-react';

export interface ToolItem {
  id: Tool2D;
  name: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  shortcut?: string;
}

export interface ToolGroup {
  id: string;
  name: string;
  defaultTool: Tool2D;
  tools: ToolItem[];
}

export const TOOL_GROUPS: ToolGroup[] = [
  {
    id: 'pointer',
    name: 'Con trỏ & Thao tác',
    defaultTool: 'select',
    tools: [
      { id: 'select', name: 'Chọn & Di chuyển', description: 'Kéo thả điểm và đối tượng tự do (Phím: V)', icon: MousePointer, shortcut: 'V' },
      { id: 'eraser', name: 'Xóa đối tượng', description: 'Bấm vào điểm, đoạn thẳng hoặc đường tròn để xóa (Phím: Del)', icon: Trash2, shortcut: 'Del' },
    ],
  },
  {
    id: 'points',
    name: 'Công cụ Điểm',
    defaultTool: 'point',
    tools: [
      { id: 'point', name: 'Điểm tự do', description: 'Tạo điểm tại vị trí click chuột (Phím: P)', icon: Dot, shortcut: 'P' },
      { id: 'midpoint', name: 'Trung điểm', description: 'Chọn 2 điểm để xác định trung điểm chính giữa', icon: Divide },
      { id: 'intersection', name: 'Giao điểm tự động', description: 'Chọn 2 đường thẳng hoặc đường tròn để tìm giao điểm', icon: Crosshair },
    ],
  },
  {
    id: 'lines',
    name: 'Công cụ Đường thẳng',
    defaultTool: 'segment',
    tools: [
      { id: 'segment', name: 'Đoạn thẳng', description: 'Nối 2 điểm tạo đoạn thẳng có giới hạn (Phím: S)', icon: Minus, shortcut: 'S' },
      { id: 'line', name: 'Đường thẳng vô hạn', description: 'Đường thẳng đi qua 2 điểm kéo dài vô tận', icon: Maximize2 },
      { id: 'ray', name: 'Tia', description: 'Tia xuất phát từ điểm gốc đi qua điểm định hướng', icon: ArrowUpRight },
      { id: 'perp_bisector', name: 'Đường trung trực', description: 'Đường thẳng vuông góc tại trung điểm đoạn thẳng', icon: GitCommit },
      { id: 'perpendicular', name: 'Đường vuông góc', description: 'Đường thẳng qua 1 điểm và vuông góc với 1 đường', icon: GitCommit },
      { id: 'parallel', name: 'Đường song song', description: 'Đường thẳng qua 1 điểm và song song với 1 đường', icon: Minus },
      { id: 'angle_bisector', name: 'Đường phân giác', description: 'Đường phân giác tạo bởi góc 3 điểm A-B-C', icon: Scissors },
      { id: 'tangent', name: 'Tiếp tuyến đường tròn', description: 'Tiếp tuyến từ điểm ngoài đến đường tròn', icon: Compass },
    ],
  },
  {
    id: 'circles',
    name: 'Đường tròn & Cung tròn',
    defaultTool: 'circle_center_point',
    tools: [
      { id: 'circle_center_point', name: 'Tròn qua Tâm & Điểm', description: 'Chọn tâm rồi chọn điểm nằm trên đường tròn (Phím: C)', icon: Circle, shortcut: 'C' },
      { id: 'circle_3pts', name: 'Tròn qua 3 điểm (Ngoại tiếp)', description: 'Đường tròn đi qua 3 điểm phân biệt', icon: Circle },
      { id: 'arc_3pts', name: 'Cung tròn qua 3 điểm', description: 'Cung tròn xác định bởi điểm đầu, điểm giữa và điểm cuối', icon: Compass },
      { id: 'semicircle', name: 'Nửa đường tròn (Đường kính)', description: 'Nửa đường tròn nhận đoạn thẳng AB làm đường kính', icon: Circle },
    ],
  },
  {
    id: 'polygons',
    name: 'Công cụ Đa giác',
    defaultTool: 'polygon',
    tools: [
      { id: 'polygon', name: 'Đa giác tự do', description: 'Click lần lượt các đỉnh và click lại đỉnh đầu để khép kín', icon: Shapes },
      { id: 'regular_polygon', name: 'Đa giác đều n-cạnh', description: 'Chọn 2 đỉnh đáy và nhập số cạnh đều (3, 4, 5, 6...)', icon: Shapes },
    ],
  },
  {
    id: 'measurements',
    name: 'Đo lường & Nhãn',
    defaultTool: 'measure_distance',
    tools: [
      { id: 'measure_distance', name: 'Đo khoảng cách / Độ dài', description: 'Đo khoảng cách giữa 2 điểm hoặc chiều dài đoạn thẳng', icon: Ruler },
      { id: 'measure_angle', name: 'Đo góc (Độ / Radian)', description: 'Đo số đo góc tạo bởi 3 điểm A-B-C', icon: Compass },
      { id: 'measure_area', name: 'Đo diện tích', description: 'Tính diện tích hình phẳng của đa giác hoặc hình tròn', icon: Shapes },
    ],
  },
];

interface FlyoutToolbarProps {
  activeTool: Tool2D;
  onSelectTool: (tool: Tool2D) => void;
}

export const FlyoutToolbar: React.FC<FlyoutToolbarProps> = ({ activeTool, onSelectTool }) => {
  const [openGroupId, setOpenGroupId] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close flyout when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpenGroupId(null);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Determine which group owns the active tool
  const getActiveGroup = (): ToolGroup => {
    const found = TOOL_GROUPS.find((group) => group.tools.some((t) => t.id === activeTool));
    return found || TOOL_GROUPS[0];
  };

  const activeGroup = getActiveGroup();

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center py-2.5 px-1.5 space-y-1.5 bg-white/95 dark:bg-slate-900/95 border-r border-slate-200 dark:border-slate-800 backdrop-blur-md shadow-sm z-30 select-none w-14 shrink-0 transition-colors"
    >
      {TOOL_GROUPS.map((group) => {
        // Is this group active?
        const isGroupActive = group.id === activeGroup.id;
        // The representative tool to show on the main button
        const representativeTool =
          group.tools.find((t) => t.id === activeTool) ||
          group.tools.find((t) => t.id === group.defaultTool) ||
          group.tools[0];
        const Icon = representativeTool.icon;
        const isOpen = openGroupId === group.id;

        return (
          <div key={group.id} className="relative group/btn">
            {/* Main Group Button */}
            <button
              type="button"
              onClick={() => {
                onSelectTool(representativeTool.id);
                setOpenGroupId(isOpen ? null : group.id);
              }}
              onContextMenu={(e) => {
                e.preventDefault();
                setOpenGroupId(isOpen ? null : group.id);
              }}
              className={`relative p-2.5 rounded-xl flex items-center justify-center transition-all ${
                isGroupActive
                  ? 'bg-primary-600 text-white shadow-md shadow-primary-600/20'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
              title={`${group.name} (Click mở menu con)`}
            >
              <Icon className="w-5 h-5" />
              {/* Flyout indicator corner dot / mini chevron */}
              <span className="absolute bottom-1 right-1 w-1.5 h-1.5 rounded-full bg-slate-400/60 dark:bg-slate-600 group-hover/btn:bg-primary-400" />
            </button>

            {/* Flyout Submenu */}
            {isOpen && (
              <div
                className="absolute left-full top-0 ml-2 w-64 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-2xl p-1.5 space-y-1 z-50 animate-in fade-in slide-in-from-left-2 duration-150"
              >
                <div className="px-2.5 py-1 text-[11px] font-bold text-slate-500 uppercase tracking-wider border-b border-slate-100 dark:border-slate-800/80 mb-1 flex items-center justify-between">
                  <span>{group.name}</span>
                  <span className="text-[10px] lowercase text-slate-400">chọn công cụ</span>
                </div>

                {group.tools.map((item) => {
                  const ItemIcon = item.icon;
                  const isItemActive = activeTool === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onSelectTool(item.id);
                        setOpenGroupId(null);
                      }}
                      className={`w-full px-2.5 py-2 rounded-xl text-left flex items-start space-x-2.5 transition-colors ${
                        isItemActive
                          ? 'bg-primary-50 dark:bg-primary-950/60 text-primary-700 dark:text-primary-300 font-semibold'
                          : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      <div
                        className={`p-1.5 rounded-lg shrink-0 mt-0.5 ${
                          isItemActive
                            ? 'bg-primary-600 text-white'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <ItemIcon className="w-4 h-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium leading-tight">{item.name}</span>
                          {item.shortcut && (
                            <span className="text-[10px] px-1 py-0.2 bg-slate-200 dark:bg-slate-800 rounded text-slate-500 font-mono">
                              {item.shortcut}
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-snug mt-0.5 line-clamp-2">
                          {item.description}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
