/**
 * CH EdTech – Mathematical Tool Registry & Lifecycle
 * Defines a declarative, extensible system for all 2D/3D and Graphing mathematical tools.
 */

export type ToolCategory =
  | 'pointer'
  | 'point'
  | 'line'
  | 'circle'
  | 'polygon'
  | 'transform'
  | 'measure'
  | 'calculus'
  | 'solid';

export interface ToolStep {
  stepIndex: number;
  prompt: string;
  expectedType: 'point' | 'line' | 'circle' | 'polygon' | 'any';
}

export interface MathematicalTool {
  id: string;
  name: string;
  category: ToolCategory;
  shortcut: string;
  description: string;
  cursor: 'default' | 'crosshair' | 'pointer';
  steps: ToolStep[];
  keywords: string[];
}

export class ToolRegistry {
  private static tools: Map<string, MathematicalTool> = new Map();

  public static register(tool: MathematicalTool) {
    this.tools.set(tool.id, tool);
  }

  public static get(id: string): MathematicalTool | undefined {
    return this.tools.get(id);
  }

  public static getAll(): MathematicalTool[] {
    return Array.from(this.tools.values());
  }

  public static getByCategory(category: ToolCategory): MathematicalTool[] {
    return this.getAll().filter((t) => t.category === category);
  }

  public static search(query: string): MathematicalTool[] {
    const q = query.toLowerCase().trim();
    if (!q) return this.getAll();
    return this.getAll().filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.id.toLowerCase().includes(q) ||
        t.shortcut.toLowerCase() === q ||
        t.keywords.some((k) => k.toLowerCase().includes(q))
    );
  }
}

// Pre-register standard tools
const STANDARD_TOOLS: MathematicalTool[] = [
  {
    id: 'select',
    name: 'Chọn & Kéo (Move)',
    category: 'pointer',
    shortcut: 'V',
    description: 'Chọn và kéo điểm để kiểm tra tính bảo toàn và quan hệ động.',
    cursor: 'default',
    steps: [{ stepIndex: 0, prompt: 'Nhấp hoặc kéo điểm để biến hình động.', expectedType: 'any' }],
    keywords: ['chọn', 'kéo', 'move', 'select', 'pointer'],
  },
  {
    id: 'point',
    name: 'Điểm tự do',
    category: 'point',
    shortcut: 'P',
    description: 'Đặt một điểm toán học mới trên mặt phẳng tọa độ.',
    cursor: 'crosshair',
    steps: [{ stepIndex: 0, prompt: 'Nhấp vào mặt phẳng để đặt điểm mới.', expectedType: 'any' }],
    keywords: ['điểm', 'point', 'tọa độ'],
  },
  {
    id: 'midpoint',
    name: 'Trung điểm',
    category: 'point',
    shortcut: 'M',
    description: 'Dựng trung điểm của 2 điểm hoặc của đoạn thẳng.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm thứ nhất.', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm thứ hai để xác định trung điểm.', expectedType: 'point' },
    ],
    keywords: ['trung điểm', 'midpoint', 'chia đôi'],
  },
  {
    id: 'intersection',
    name: 'Giao điểm tự động',
    category: 'point',
    shortcut: 'I',
    description: 'Xác định giao điểm giữa 2 đường thẳng hoặc giữa đường thẳng và đường tròn.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn đối tượng thứ nhất.', expectedType: 'any' },
      { stepIndex: 1, prompt: 'Chọn đối tượng thứ hai để sinh giao điểm.', expectedType: 'any' },
    ],
    keywords: ['giao điểm', 'intersection', 'cắt nhau'],
  },
  {
    id: 'segment',
    name: 'Đoạn thẳng',
    category: 'line',
    shortcut: 'S',
    description: 'Nối hai điểm bằng một đoạn thẳng giới hạn có chiều dài đo được.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm đầu đoạn thẳng.', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm cuối đoạn thẳng.', expectedType: 'point' },
    ],
    keywords: ['đoạn thẳng', 'segment', 'nối'],
  },
  {
    id: 'line',
    name: 'Đường thẳng',
    category: 'line',
    shortcut: 'L',
    description: 'Dựng đường thẳng vô hạn đi qua hai điểm.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm thứ nhất.', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm thứ hai để định hướng đường thẳng.', expectedType: 'point' },
    ],
    keywords: ['đường thẳng', 'line', 'vô hạn'],
  },
  {
    id: 'perp_bisector',
    name: 'Đường trung trực',
    category: 'line',
    shortcut: 'B',
    description: 'Dựng đường thẳng vuông góc với đoạn thẳng tại trung điểm của nó.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm đầu hoặc đoạn thẳng.', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm thứ hai để sinh đường trung trực.', expectedType: 'point' },
    ],
    keywords: ['trung trực', 'perpendicular bisector'],
  },
  {
    id: 'tangent',
    name: 'Tiếp tuyến',
    category: 'line',
    shortcut: 'T',
    description: 'Dựng tiếp tuyến của đường tròn tại một điểm hoặc từ một điểm ngoài.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn đường tròn.', expectedType: 'circle' },
      { stepIndex: 1, prompt: 'Chọn điểm nằm trên hoặc ngoài đường tròn.', expectedType: 'point' },
    ],
    keywords: ['tiếp tuyến', 'tangent', 'tiếp xúc'],
  },
  {
    id: 'circle_center_point',
    name: 'Đường tròn (Tâm & Điểm)',
    category: 'circle',
    shortcut: 'C',
    description: 'Dựng đường tròn với tâm xác định và đi qua một điểm chu vi.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm làm tâm đường tròn.', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm nằm trên đường tròn.', expectedType: 'point' },
    ],
    keywords: ['đường tròn', 'circle', 'tâm bán kính'],
  },
  {
    id: 'circle_3pts',
    name: 'Đường tròn qua 3 điểm (Ngoại tiếp)',
    category: 'circle',
    shortcut: '3',
    description: 'Dựng đường tròn ngoại tiếp đi qua 3 điểm không thẳng hàng.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Chọn điểm thứ nhất (A).', expectedType: 'point' },
      { stepIndex: 1, prompt: 'Chọn điểm thứ hai (B).', expectedType: 'point' },
      { stepIndex: 2, prompt: 'Chọn điểm thứ ba (C).', expectedType: 'point' },
    ],
    keywords: ['ngoại tiếp', 'circumcircle', '3 điểm'],
  },
  {
    id: 'polygon',
    name: 'Đa giác',
    category: 'polygon',
    shortcut: 'G',
    description: 'Dựng đa giác lồi hoặc lõm bằng cách chọn chuỗi các đỉnh.',
    cursor: 'pointer',
    steps: [
      { stepIndex: 0, prompt: 'Nhấp chọn lần lượt các đỉnh, nhấp lại đỉnh đầu để khép kín.', expectedType: 'point' },
    ],
    keywords: ['đa giác', 'polygon', 'tam giác', 'tứ giác'],
  },
];

STANDARD_TOOLS.forEach((tool) => ToolRegistry.register(tool));

