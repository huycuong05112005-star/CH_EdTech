import { GeometryDocument } from './types';

export const PYRAMID_ABCD_PRESET: GeometryDocument = {
  title: 'Hình chóp tứ giác đều S.ABCD',
  description: 'Mô hình chuẩn SGK: Đáy hình vuông ABCD tâm O, đường cao SO vuông góc với mặt phẳng đáy (ABCD). Cạnh khuất nét đứt.',
  mode: '3D',
  points: [
    { id: 'p_A', name: 'A', coords: [-2, 0, -2], color: '#3b82f6', size: 0.12 },
    { id: 'p_B', name: 'B', coords: [2, 0, -2], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [2, 0, 2], color: '#3b82f6', size: 0.12 },
    { id: 'p_D', name: 'D', coords: [-2, 0, 2], color: '#3b82f6', size: 0.12 },
    { id: 'p_O', name: 'O', coords: [0, 0, 0], color: '#10b981', size: 0.1 },
    { id: 'p_S', name: 'S', coords: [0, 4.5, 0], color: '#f59e0b', size: 0.14 },
  ],
  segments: [
    // Base edges: AB, BC, CD (solid), DA (dashed or AB dashed depending on perspective)
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CD', startPointId: 'p_C', endPointId: 'p_D', label: 'CD', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DA', startPointId: 'p_D', endPointId: 'p_A', label: 'DA', color: '#64748b', dashed: true, thickness: 2 },
    // Base diagonals: AC and BD
    { id: 'seg_AC', startPointId: 'p_A', endPointId: 'p_C', label: 'AC', color: '#94a3b8', dashed: true, thickness: 1 },
    { id: 'seg_BD', startPointId: 'p_B', endPointId: 'p_D', label: 'BD', color: '#94a3b8', dashed: true, thickness: 1 },
    // Height SO
    { id: 'seg_SO', startPointId: 'p_S', endPointId: 'p_O', label: 'SO', color: '#ef4444', dashed: true, thickness: 2.5 },
    // Lateral edges: SA, SB, SC, SD
    { id: 'seg_SA', startPointId: 'p_S', endPointId: 'p_A', label: 'SA', color: '#f59e0b', dashed: true, thickness: 2 },
    { id: 'seg_SB', startPointId: 'p_S', endPointId: 'p_B', label: 'SB', color: '#f59e0b', dashed: false, thickness: 2 },
    { id: 'seg_SC', startPointId: 'p_S', endPointId: 'p_C', label: 'SC', color: '#f59e0b', dashed: false, thickness: 2 },
    { id: 'seg_SD', startPointId: 'p_S', endPointId: 'p_D', label: 'SD', color: '#f59e0b', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C', 'p_D'], label: 'Mặt đáy (ABCD)', color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_SCD', vertexIds: ['p_S', 'p_C', 'p_D'], label: 'Mặt bên (SCD)', color: '#fbbf24', opacity: 0.12 },
    { id: 'poly_SBC', vertexIds: ['p_S', 'p_B', 'p_C'], label: 'Mặt bên (SBC)', color: '#f472b6', opacity: 0.12 },
    { id: 'poly_SAB', vertexIds: ['p_S', 'p_A', 'p_B'], label: 'Mặt bên (SAB)', color: '#10b981', opacity: 0.12 },
    { id: 'poly_SDA', vertexIds: ['p_S', 'p_D', 'p_A'], label: 'Mặt bên (SDA)', color: '#8b5cf6', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy hình vuông ABCD', description: 'Vẽ tứ giác biểu diễn hình vuông ABCD trên mặt phẳng đáy với cạnh AB và AD khuất (nét đứt).', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Xác định tâm O của đáy', description: 'Dựng hai đường chéo AC và BD cắt nhau tại tâm đối xứng O.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base', 'seg_AC', 'seg_BD', 'p_O'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Dựng đường cao SO vuông góc với đáy', description: 'Từ tâm O dựng đoạn thẳng thẳng đứng vuông góc với mặt phẳng đáy, lấy điểm S.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base', 'seg_AC', 'seg_BD', 'p_O', 'p_S', 'seg_SO'] },
    { id: 'step_4', stepNumber: 4, title: 'Bước 4: Hoàn thiện các cạnh bên SA, SB, SC, SD', description: 'Nối đỉnh S với các đỉnh A, B, C, D của đáy. Cạnh SA nằm phía sau nên vẽ nét đứt.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base', 'seg_AC', 'seg_BD', 'p_O', 'p_S', 'seg_SO', 'seg_SA', 'seg_SB', 'seg_SC', 'seg_SD', 'poly_SCD', 'poly_SBC'] },
  ],
};

export const TETRAHEDRON_PRESET: GeometryDocument = {
  title: 'Tứ diện S.ABC (Hình chóp tam giác)',
  description: 'Khối tứ diện đều với đáy tam giác ABC, đường cao SH hạ từ đỉnh S xuống trọng tâm H.',
  mode: '3D',
  points: [
    { id: 'p_A', name: 'A', coords: [-2, 0, -1.15], color: '#3b82f6', size: 0.12 },
    { id: 'p_B', name: 'B', coords: [2, 0, -1.15], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [0, 0, 2.31], color: '#3b82f6', size: 0.12 },
    { id: 'p_H', name: 'H', coords: [0, 0, 0], color: '#10b981', size: 0.1 },
    { id: 'p_S', name: 'S', coords: [0, 3.8, 0], color: '#f59e0b', size: 0.14 },
  ],
  segments: [
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CA', startPointId: 'p_C', endPointId: 'p_A', label: 'CA', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_SH', startPointId: 'p_S', endPointId: 'p_H', label: 'SH', color: '#ef4444', dashed: true, thickness: 2 },
    { id: 'seg_SA', startPointId: 'p_S', endPointId: 'p_A', label: 'SA', color: '#f59e0b', dashed: true, thickness: 2 },
    { id: 'seg_SB', startPointId: 'p_S', endPointId: 'p_B', label: 'SB', color: '#f59e0b', dashed: false, thickness: 2 },
    { id: 'seg_SC', startPointId: 'p_S', endPointId: 'p_C', label: 'SC', color: '#f59e0b', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C'], label: 'Mặt đáy (ABC)', color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_SBC', vertexIds: ['p_S', 'p_B', 'p_C'], label: 'Mặt bên (SBC)', color: '#f472b6', opacity: 0.12 },
    { id: 'poly_SAB', vertexIds: ['p_S', 'p_A', 'p_B'], label: 'Mặt bên (SAB)', color: '#10b981', opacity: 0.12 },
    { id: 'poly_SCA', vertexIds: ['p_S', 'p_C', 'p_A'], label: 'Mặt bên (SCA)', color: '#8b5cf6', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy tam giác ABC', description: 'Vẽ tam giác ABC với cạnh AB khuất (nét đứt).', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA', 'poly_base'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng đường cao SH', description: 'Từ trọng tâm H dựng đường thẳng đứng, lấy đỉnh S.', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA', 'poly_base', 'p_H', 'p_S', 'seg_SH'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Dựng các cạnh bên SA, SB, SC', description: 'Nối đỉnh S với các đỉnh của đáy để hoàn thành tứ diện.', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA', 'poly_base', 'p_H', 'p_S', 'seg_SH', 'seg_SA', 'seg_SB', 'seg_SC', 'poly_SBC'] },
  ],
};

export const CUBOID_PRESET: GeometryDocument = {
  title: 'Hình hộp chữ nhật ABCD.A\'B\'C\'D\'',
  description: 'Khối hộp chữ nhật với 6 mặt chữ nhật, các cạnh khuất hiển thị nét đứt theo góc nhìn chuẩn 3D.',
  mode: '3D',
  points: [
    { id: 'p_A', name: 'A', coords: [-2, 0, -1.5], color: '#3b82f6', size: 0.12 },
    { id: 'p_B', name: 'B', coords: [2, 0, -1.5], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [2, 0, 1.5], color: '#3b82f6', size: 0.12 },
    { id: 'p_D', name: 'D', coords: [-2, 0, 1.5], color: '#3b82f6', size: 0.12 },
    { id: 'p_A1', name: "A'", coords: [-2, 3.5, -1.5], color: '#ec4899', size: 0.12 },
    { id: 'p_B1', name: "B'", coords: [2, 3.5, -1.5], color: '#ec4899', size: 0.12 },
    { id: 'p_C1', name: "C'", coords: [2, 3.5, 1.5], color: '#ec4899', size: 0.12 },
    { id: 'p_D1', name: "D'", coords: [-2, 3.5, 1.5], color: '#ec4899', size: 0.12 },
  ],
  segments: [
    // Bottom
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CD', startPointId: 'p_C', endPointId: 'p_D', label: 'CD', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DA', startPointId: 'p_D', endPointId: 'p_A', label: 'DA', color: '#64748b', dashed: true, thickness: 2 },
    // Vertical
    { id: 'seg_AA1', startPointId: 'p_A', endPointId: 'p_A1', label: "AA'", color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BB1', startPointId: 'p_B', endPointId: 'p_B1', label: "BB'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CC1', startPointId: 'p_C', endPointId: 'p_C1', label: "CC'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DD1', startPointId: 'p_D', endPointId: 'p_D1', label: "DD'", color: '#0284c7', dashed: false, thickness: 2 },
    // Top
    { id: 'seg_A1B1', startPointId: 'p_A1', endPointId: 'p_B1', label: "A'B'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_B1C1', startPointId: 'p_B1', endPointId: 'p_C1', label: "B'C'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_C1D1', startPointId: 'p_C1', endPointId: 'p_D1', label: "C'D'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_D1A1', startPointId: 'p_D1', endPointId: 'p_A1', label: "D'A'", color: '#0284c7', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C', 'p_D'], label: "Mặt đáy (ABCD)", color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_top', vertexIds: ['p_A1', 'p_B1', 'p_C1', 'p_D1'], label: "Mặt trên (A'B'C'D')", color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_front', vertexIds: ['p_D', 'p_C', 'p_C1', 'p_D1'], label: "Mặt trước (DCC'D')", color: '#f472b6', opacity: 0.12 },
    { id: 'poly_right', vertexIds: ['p_C', 'p_B', 'p_B1', 'p_C1'], label: "Mặt phải (BCC'B')", color: '#fbbf24', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy dưới ABCD', description: 'Vẽ hình chữ nhật biểu diễn đáy dưới ABCD, các cạnh AB và AD vẽ nét đứt.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng các cạnh bên vuông góc', description: 'Từ các đỉnh dựng các đoạn thẳng thẳng đứng có độ dài bằng nhau.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'p_A1', 'p_B1', 'p_C1', 'p_D1', 'seg_AA1', 'seg_BB1', 'seg_CC1', 'seg_DD1'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Nối các đỉnh đáy trên', description: 'Nối các đỉnh đáy trên tạo thành hình hộp chữ nhật hoàn chỉnh.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'p_A1', 'p_B1', 'p_C1', 'p_D1', 'seg_AA1', 'seg_BB1', 'seg_CC1', 'seg_DD1', 'seg_A1B1', 'seg_B1C1', 'seg_C1D1', 'seg_D1A1', 'poly_top', 'poly_front'] },
  ],
};

export const PRISM_PRESET: GeometryDocument = {
  title: 'Hình lăng trụ tam giác ABC.A\'B\'C\'',
  description: 'Hình lăng trụ đứng với 2 đáy là tam giác ABC và A\'B\'C\', các mặt bên là các hình chữ nhật.',
  mode: '3D',
  points: [
    { id: 'p_A', name: 'A', coords: [-2, 0, -1.15], color: '#3b82f6', size: 0.12 },
    { id: 'p_B', name: 'B', coords: [2, 0, -1.15], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [0, 0, 2.31], color: '#3b82f6', size: 0.12 },
    { id: 'p_A1', name: "A'", coords: [-2, 3.5, -1.15], color: '#a855f7', size: 0.12 },
    { id: 'p_B1', name: "B'", coords: [2, 3.5, -1.15], color: '#a855f7', size: 0.12 },
    { id: 'p_C1', name: "C'", coords: [0, 3.5, 2.31], color: '#a855f7', size: 0.12 },
  ],
  segments: [
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CA', startPointId: 'p_C', endPointId: 'p_A', label: 'CA', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_AA1', startPointId: 'p_A', endPointId: 'p_A1', label: "AA'", color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BB1', startPointId: 'p_B', endPointId: 'p_B1', label: "BB'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CC1', startPointId: 'p_C', endPointId: 'p_C1', label: "CC'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_A1B1', startPointId: 'p_A1', endPointId: 'p_B1', label: "A'B'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_B1C1', startPointId: 'p_B1', endPointId: 'p_C1', label: "B'C'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_C1A1', startPointId: 'p_C1', endPointId: 'p_A1', label: "C'A'", color: '#0284c7', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C'], label: "Mặt đáy dưới (ABC)", color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_top', vertexIds: ['p_A1', 'p_B1', 'p_C1'], label: "Mặt đáy trên (A'B'C')", color: '#a855f7', opacity: 0.18 },
    { id: 'poly_front', vertexIds: ['p_A', 'p_C', 'p_C1', 'p_A1'], label: "Mặt bên (ACC'A')", color: '#38bdf8', opacity: 0.12 },
    { id: 'poly_right', vertexIds: ['p_C', 'p_B', 'p_B1', 'p_C1'], label: "Mặt bên (BCC'B')", color: '#fbbf24', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy tam giác ABC', description: 'Vẽ tam giác ABC với cạnh AB khuất (nét đứt).', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng các cạnh bên song song và bằng nhau', description: 'Dựng AA\', BB\', CC\' song song và có cùng độ dài.', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA', 'p_A1', 'p_B1', 'p_C1', 'seg_AA1', 'seg_BB1', 'seg_CC1'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Nối đáy trên A\'B\'C\'', description: 'Nối các đỉnh A\', B\', C\' tạo mặt phẳng đáy trên song song với đáy dưới.', elementIds: ['p_A', 'p_B', 'p_C', 'seg_AB', 'seg_BC', 'seg_CA', 'p_A1', 'p_B1', 'p_C1', 'seg_AA1', 'seg_BB1', 'seg_CC1', 'seg_A1B1', 'seg_B1C1', 'seg_C1A1', 'poly_top', 'poly_front'] },
  ],
};

export const PLANE_PROJECTED_LINE_PRESET: GeometryDocument = {
  title: 'Mặt phẳng (P) & Đường thẳng xiên a (Chuẩn SGK 11)',
  description: 'Định lý ba đường vuông góc: Đường thẳng xiên a cắt mp (P) tại I, hình chiếu a\', đường cao MH ⊥ (P), đường d ⊂ (P) ⊥ a\'.',
  mode: '3D',
  points: [
    // 4 góc của mặt phẳng (P)
    { id: 'p_P1', name: 'P₁', coords: [-4.0, 0, -3.0], color: '#64748b', size: 0.08 },
    { id: 'p_P2', name: 'P₂', coords: [4.0, 0, -3.0], color: '#64748b', size: 0.08 },
    { id: 'p_P3', name: 'P₃', coords: [3.0, 0, 3.0], color: '#64748b', size: 0.08 },
    { id: 'p_P4', name: 'P₄', coords: [-5.0, 0, 3.0], color: '#64748b', size: 0.08 },
    // Điểm M trong không gian và hình chiếu H trên (P)
    { id: 'p_M', name: 'M', coords: [-1.0, 3.2, -0.2], color: '#f59e0b', size: 0.14 },
    { id: 'p_H', name: 'H', coords: [-1.0, 0, -0.2], color: '#ef4444', size: 0.12 },
    // Giao điểm I giữa đường xiên a và mặt phẳng (P)
    { id: 'p_I', name: 'I', coords: [1.6, 0, 1.2], color: '#0284c7', size: 0.13 },
    // Đỉnh trên và điểm dưới của đường thẳng xiên a
    { id: 'p_a_top', name: 'a (trên)', coords: [-2.1, 4.5, -0.8], color: '#0284c7', size: 0.08 },
    { id: 'p_a_bot', name: 'a (dưới)', coords: [2.8, -1.6, 1.9], color: '#64748b', size: 0.08 },
    // Hai đầu của hình chiếu a'
    { id: 'p_aprime_L', name: "a' (trái)", coords: [-3.0, 0, -1.3], color: '#10b981', size: 0.08 },
    { id: 'p_aprime_R', name: "a' (phải)", coords: [3.2, 0, 2.1], color: '#10b981', size: 0.08 },
    // Giao điểm K và hai đầu đường thẳng d nằm trong (P) vuông góc a'
    { id: 'p_K', name: 'K', coords: [0.3, 0, 0.5], color: '#8b5cf6', size: 0.11 },
    { id: 'p_d_1', name: 'd₁', coords: [-1.0, 0, 2.6], color: '#8b5cf6', size: 0.08 },
    { id: 'p_d_2', name: 'd₂', coords: [1.6, 0, -1.6], color: '#8b5cf6', size: 0.08 },
  ],
  segments: [
    // Viền mặt phẳng (P)
    { id: 'seg_P1P2', startPointId: 'p_P1', endPointId: 'p_P2', label: '(P)', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_P2P3', startPointId: 'p_P2', endPointId: 'p_P3', label: '', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_P3P4', startPointId: 'p_P3', endPointId: 'p_P4', label: '', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_P4P1', startPointId: 'p_P4', endPointId: 'p_P1', label: '', color: '#0284c7', dashed: false, thickness: 2 },
    // Đường cao MH ⊥ (P)
    { id: 'seg_MH', startPointId: 'p_M', endPointId: 'p_H', label: 'MH ⊥ (P)', color: '#ef4444', dashed: false, thickness: 2.8 },
    // Đường thẳng xiên a (phần trên nhìn thấy, phần dưới nét đứt)
    { id: 'seg_a_upper', startPointId: 'p_a_top', endPointId: 'p_I', label: 'Đường xiên a', color: '#0284c7', dashed: false, thickness: 2.5 },
    { id: 'seg_a_lower', startPointId: 'p_I', endPointId: 'p_a_bot', label: 'a (khuất)', color: '#64748b', dashed: true, thickness: 1.8 },
    // Hình chiếu a' nằm trên (P)
    { id: 'seg_aprime', startPointId: 'p_aprime_L', endPointId: 'p_aprime_R', label: "Hình chiếu a'", color: '#10b981', dashed: false, thickness: 2.2 },
    // Đường thẳng d ⊂ (P) vuông góc a'
    { id: 'seg_d', startPointId: 'p_d_1', endPointId: 'p_d_2', label: 'Đường thẳng d ⊂ (P)', color: '#8b5cf6', dashed: false, thickness: 2.2 },
  ],
  polygons: [
    { id: 'poly_plane_P', vertexIds: ['p_P1', 'p_P2', 'p_P3', 'p_P4'], label: 'Mặt phẳng (P)', color: '#38bdf8', opacity: 0.22 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Biểu diễn mặt phẳng (P)', description: 'Dựng hình bình hành đại diện cho mặt phẳng (P) trong không gian.', elementIds: ['p_P1', 'p_P2', 'p_P3', 'p_P4', 'seg_P1P2', 'seg_P2P3', 'seg_P3P4', 'seg_P4P1', 'poly_plane_P'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng đường thẳng xiên a cắt (P) tại I', description: 'Đường thẳng xiên a đi qua điểm M và cắt mặt phẳng (P) tại giao điểm I.', elementIds: ['p_P1', 'p_P2', 'p_P3', 'p_P4', 'seg_P1P2', 'seg_P2P3', 'seg_P3P4', 'seg_P4P1', 'poly_plane_P', 'p_M', 'p_I', 'p_a_top', 'p_a_bot', 'seg_a_upper', 'seg_a_lower'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Hạ MH vuông góc với mặt phẳng (P)', description: 'Hình chiếu vuông góc của M lên (P) là điểm H. Đường thẳng a\' đi qua H và I là hình chiếu vuông góc của a lên (P).', elementIds: ['p_P1', 'p_P2', 'p_P3', 'p_P4', 'seg_P1P2', 'seg_P2P3', 'seg_P3P4', 'seg_P4P1', 'poly_plane_P', 'p_M', 'p_I', 'p_a_top', 'p_a_bot', 'seg_a_upper', 'seg_a_lower', 'p_H', 'seg_MH', 'p_aprime_L', 'p_aprime_R', 'seg_aprime'] },
    { id: 'step_4', stepNumber: 4, title: 'Bước 4: Định lý ba đường vuông góc', description: 'Cho đường thẳng d nằm trong (P). Nếu d ⊥ a\' thì d ⊥ a và ngược lại.', elementIds: ['p_P1', 'p_P2', 'p_P3', 'p_P4', 'seg_P1P2', 'seg_P2P3', 'seg_P3P4', 'seg_P4P1', 'poly_plane_P', 'p_M', 'p_I', 'p_a_top', 'p_a_bot', 'seg_a_upper', 'seg_a_lower', 'p_H', 'seg_MH', 'p_aprime_L', 'p_aprime_R', 'seg_aprime', 'p_K', 'p_d_1', 'p_d_2', 'seg_d'] },
  ],
};

export const COORDINATE_OXYZ_PRESET: GeometryDocument = {
  title: 'Hệ trục tọa độ không gian Oxyz (Lớp 12)',
  description: 'Hệ tọa độ Đề-các vuông góc Oxyz với các vectơ đơn vị i, j, k và điểm M(x₀, y₀, z₀).',
  mode: '3D',
  points: [
    { id: 'p_O', name: 'O', coords: [0, 0, 0], color: '#ef4444', size: 0.12 },
    { id: 'p_X', name: 'x', coords: [4.0, 0, 0], color: '#3b82f6', size: 0.1 },
    { id: 'p_Y', name: 'y', coords: [0, 0, 4.0], color: '#10b981', size: 0.1 },
    { id: 'p_Z', name: 'z', coords: [0, 4.5, 0], color: '#f59e0b', size: 0.1 },
    // Điểm M không gian và các hình chiếu
    { id: 'p_M', name: 'M(x₀, y₀, z₀)', coords: [2.5, 3.2, 2.8], color: '#ec4899', size: 0.14 },
    { id: 'p_Mxy', name: "M'(x₀, y₀, 0)", coords: [2.5, 0, 2.8], color: '#94a3b8', size: 0.1 },
    { id: 'p_Mx', name: 'x₀', coords: [2.5, 0, 0], color: '#3b82f6', size: 0.09 },
    { id: 'p_My', name: 'y₀', coords: [0, 0, 2.8], color: '#10b981', size: 0.09 },
    { id: 'p_Mz', name: 'z₀', coords: [0, 3.2, 0], color: '#f59e0b', size: 0.09 },
  ],
  segments: [
    // 3 Trục tọa độ
    { id: 'axis_Ox', startPointId: 'p_O', endPointId: 'p_X', label: 'Trục Ox', color: '#3b82f6', dashed: false, thickness: 3 },
    { id: 'axis_Oy', startPointId: 'p_O', endPointId: 'p_Y', label: 'Trục Oy', color: '#10b981', dashed: false, thickness: 3 },
    { id: 'axis_Oz', startPointId: 'p_O', endPointId: 'p_Z', label: 'Trục Oz', color: '#f59e0b', dashed: false, thickness: 3 },
    // Đường dóng hình chiếu nét đứt
    { id: 'proj_Ox_Mxy', startPointId: 'p_Mx', endPointId: 'p_Mxy', label: '', color: '#94a3b8', dashed: true, thickness: 1.8 },
    { id: 'proj_Oy_Mxy', startPointId: 'p_My', endPointId: 'p_Mxy', label: '', color: '#94a3b8', dashed: true, thickness: 1.8 },
    { id: 'proj_Mxy_M', startPointId: 'p_Mxy', endPointId: 'p_M', label: 'z₀', color: '#ec4899', dashed: true, thickness: 2 },
    { id: 'proj_Mz_M', startPointId: 'p_Mz', endPointId: 'p_M', label: '', color: '#94a3b8', dashed: true, thickness: 1.8 },
  ],
  polygons: [
    { id: 'poly_Oxy', vertexIds: ['p_O', 'p_Mx', 'p_Mxy', 'p_My'], label: 'Mặt phẳng (Oxy)', color: '#38bdf8', opacity: 0.18 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Hệ ba trục tọa độ Ox, Oy, Oz', description: 'Ba trục đôi một vuông góc tại gốc O(0, 0, 0).', elementIds: ['p_O', 'p_X', 'p_Y', 'p_Z', 'axis_Ox', 'axis_Oy', 'axis_Oz'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Tọa độ điểm M(x₀, y₀, z₀)', description: 'Hình chiếu vuông góc của M lên mặt phẳng (Oxy) là M\'. Chiếu tiếp lên Ox, Oy, Oz để xác định tọa độ.', elementIds: ['p_O', 'p_X', 'p_Y', 'p_Z', 'axis_Ox', 'axis_Oy', 'axis_Oz', 'p_M', 'p_Mxy', 'p_Mx', 'p_My', 'p_Mz', 'proj_Ox_Mxy', 'proj_Oy_Mxy', 'proj_Mxy_M', 'proj_Mz_M', 'poly_Oxy'] },
  ],
};

export const TRUNCATED_PYRAMID_PRESET: GeometryDocument = {
  title: "Hình chóp cụt tứ giác ABCD.A'B'C'D'",
  description: 'Khối chóp cụt với hai đáy là hai hình vuông đồng dạng song song ABCD và A\'B\'C\'D\'.',
  mode: '3D',
  points: [
    // Đáy dưới lớn
    { id: 'p_A', name: 'A', coords: [-2.5, 0, -2.0], color: '#3b82f6', size: 0.12 },
    { id: 'p_B', name: 'B', coords: [2.5, 0, -2.0], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [2.5, 0, 2.0], color: '#3b82f6', size: 0.12 },
    { id: 'p_D', name: 'D', coords: [-2.5, 0, 2.0], color: '#3b82f6', size: 0.12 },
    // Đáy trên nhỏ
    { id: 'p_A1', name: "A'", coords: [-1.2, 3.5, -1.0], color: '#a855f7', size: 0.12 },
    { id: 'p_B1', name: "B'", coords: [1.2, 3.5, -1.0], color: '#a855f7', size: 0.12 },
    { id: 'p_C1', name: "C'", coords: [1.2, 3.5, 1.0], color: '#a855f7', size: 0.12 },
    { id: 'p_D1', name: "D'", coords: [-1.2, 3.5, 1.0], color: '#a855f7', size: 0.12 },
  ],
  segments: [
    // Đáy dưới (AB và AD nét đứt khuất)
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CD', startPointId: 'p_C', endPointId: 'p_D', label: 'CD', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DA', startPointId: 'p_D', endPointId: 'p_A', label: 'DA', color: '#64748b', dashed: true, thickness: 2 },
    // Cạnh bên (AA' nét đứt khuất)
    { id: 'seg_AA1', startPointId: 'p_A', endPointId: 'p_A1', label: "AA'", color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BB1', startPointId: 'p_B', endPointId: 'p_B1', label: "BB'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CC1', startPointId: 'p_C', endPointId: 'p_C1', label: "CC'", color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DD1', startPointId: 'p_D', endPointId: 'p_D1', label: "DD'", color: '#0284c7', dashed: false, thickness: 2 },
    // Đáy trên
    { id: 'seg_A1B1', startPointId: 'p_A1', endPointId: 'p_B1', label: "A'B'", color: '#a855f7', dashed: false, thickness: 2 },
    { id: 'seg_B1C1', startPointId: 'p_B1', endPointId: 'p_C1', label: "B'C'", color: '#a855f7', dashed: false, thickness: 2 },
    { id: 'seg_C1D1', startPointId: 'p_C1', endPointId: 'p_D1', label: "C'D'", color: '#a855f7', dashed: false, thickness: 2 },
    { id: 'seg_D1A1', startPointId: 'p_D1', endPointId: 'p_A1', label: "D'A'", color: '#a855f7', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C', 'p_D'], label: 'Mặt đáy dưới (ABCD)', color: '#38bdf8', opacity: 0.15 },
    { id: 'poly_top', vertexIds: ['p_A1', 'p_B1', 'p_C1', 'p_D1'], label: "Mặt đáy trên (A'B'C'D')", color: '#a855f7', opacity: 0.18 },
    { id: 'poly_front', vertexIds: ['p_D', 'p_C', 'p_C1', 'p_D1'], label: "Mặt bên (DCC'D')", color: '#f472b6', opacity: 0.12 },
    { id: 'poly_right', vertexIds: ['p_C', 'p_B', 'p_B1', 'p_C1'], label: "Mặt bên (BCC'B')", color: '#fbbf24', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy lớn ABCD', description: 'Vẽ tứ giác đáy lớn ABCD với cạnh AB và AD nét đứt.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng các cạnh bên chóp cụt', description: 'Dựng các cạnh bên nghiêng hướng về đỉnh tưởng tượng S.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'p_A1', 'p_B1', 'p_C1', 'p_D1', 'seg_AA1', 'seg_BB1', 'seg_CC1', 'seg_DD1'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Nối đáy trên A\'B\'C\'D\'', description: 'Hoàn thành khối chóp cụt tứ giác.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'p_A1', 'p_B1', 'p_C1', 'p_D1', 'seg_AA1', 'seg_BB1', 'seg_CC1', 'seg_DD1', 'seg_A1B1', 'seg_B1C1', 'seg_C1D1', 'seg_D1A1', 'poly_top', 'poly_front'] },
  ],
};

export const PYRAMID_SA_PERP_PRESET: GeometryDocument = {
  title: 'Hình chóp S.ABCD (SA ⊥ đáy ABCD)',
  description: 'Mô hình chuẩn đề thi THPT: Cạnh bên SA vuông góc với đáy hình vuông/hình chữ nhật ABCD. Cạnh SA, AB, AD khuất (nét đứt).',
  mode: '3D',
  points: [
    { id: 'p_A', name: 'A', coords: [-2, 0, -1.8], color: '#ef4444', size: 0.14 },
    { id: 'p_B', name: 'B', coords: [2.2, 0, -1.8], color: '#3b82f6', size: 0.12 },
    { id: 'p_C', name: 'C', coords: [2.2, 0, 1.8], color: '#3b82f6', size: 0.12 },
    { id: 'p_D', name: 'D', coords: [-2, 0, 1.8], color: '#3b82f6', size: 0.12 },
    { id: 'p_S', name: 'S', coords: [-2, 4.5, -1.8], color: '#f59e0b', size: 0.14 },
  ],
  segments: [
    { id: 'seg_AB', startPointId: 'p_A', endPointId: 'p_B', label: 'AB', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_BC', startPointId: 'p_B', endPointId: 'p_C', label: 'BC', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_CD', startPointId: 'p_C', endPointId: 'p_D', label: 'CD', color: '#0284c7', dashed: false, thickness: 2 },
    { id: 'seg_DA', startPointId: 'p_D', endPointId: 'p_A', label: 'DA', color: '#64748b', dashed: true, thickness: 2 },
    { id: 'seg_AC', startPointId: 'p_A', endPointId: 'p_C', label: 'AC', color: '#94a3b8', dashed: true, thickness: 1 },
    { id: 'seg_SA', startPointId: 'p_S', endPointId: 'p_A', label: 'SA ⊥ (ABCD)', color: '#ef4444', dashed: true, thickness: 2.8 },
    { id: 'seg_SB', startPointId: 'p_S', endPointId: 'p_B', label: 'SB', color: '#f59e0b', dashed: false, thickness: 2 },
    { id: 'seg_SC', startPointId: 'p_S', endPointId: 'p_C', label: 'SC', color: '#f59e0b', dashed: false, thickness: 2 },
    { id: 'seg_SD', startPointId: 'p_S', endPointId: 'p_D', label: 'SD', color: '#f59e0b', dashed: false, thickness: 2 },
  ],
  polygons: [
    { id: 'poly_base', vertexIds: ['p_A', 'p_B', 'p_C', 'p_D'], label: 'Mặt đáy (ABCD)', color: '#38bdf8', opacity: 0.16 },
    { id: 'poly_SCD', vertexIds: ['p_S', 'p_C', 'p_D'], label: 'Mặt bên (SCD)', color: '#fbbf24', opacity: 0.12 },
    { id: 'poly_SBC', vertexIds: ['p_S', 'p_B', 'p_C'], label: 'Mặt bên (SBC)', color: '#f472b6', opacity: 0.12 },
  ],
  solids: [],
  steps: [
    { id: 'step_1', stepNumber: 1, title: 'Bước 1: Dựng đáy ABCD', description: 'Vẽ tứ giác đáy ABCD, với AB và AD nét đứt.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base'] },
    { id: 'step_2', stepNumber: 2, title: 'Bước 2: Dựng đường cao SA ⊥ (ABCD)', description: 'Từ đỉnh A dựng SA thẳng đứng vuông góc mặt phẳng đáy.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base', 'p_S', 'seg_SA'] },
    { id: 'step_3', stepNumber: 3, title: 'Bước 3: Nối SB, SC, SD', description: 'Hoàn thành các cạnh bên, tạo thành tam giác vuông SAB và SAD tại A.', elementIds: ['p_A', 'p_B', 'p_C', 'p_D', 'seg_AB', 'seg_BC', 'seg_CD', 'seg_DA', 'poly_base', 'p_S', 'seg_SA', 'seg_SB', 'seg_SC', 'seg_SD', 'poly_SCD', 'poly_SBC'] },
  ],
};

export const PRESETS: Record<string, GeometryDocument> = {
  pyramid: PYRAMID_ABCD_PRESET,
  pyramid_sa_perp: PYRAMID_SA_PERP_PRESET,
  tetrahedron: TETRAHEDRON_PRESET,
  cuboid: CUBOID_PRESET,
  prism: PRISM_PRESET,
  plane_projected_line: PLANE_PROJECTED_LINE_PRESET,
  coordinate_oxyz: COORDINATE_OXYZ_PRESET,
  truncated_pyramid: TRUNCATED_PYRAMID_PRESET,
};

