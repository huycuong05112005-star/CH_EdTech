export type WorkspaceMode =
  | 'freeform-draw'
  | 'geometry-2d'
  | 'geometry-3d'
  | 'graphing-2d'
  | 'graphing-3d'
  | 'algebra'
  | 'whiteboard'
  | 'page-document'
  | 'classroom';

export interface WorkspaceModeInfo {
  id: WorkspaceMode;
  name: string;
  shortName: string;
  description: string;
  iconName: string;
}

export const WORKSPACE_MODES: WorkspaceModeInfo[] = [
  {
    id: 'freeform-draw',
    name: 'Vẽ Tự Do & Vector CAD',
    shortName: 'Vẽ Tự Do',
    description: 'Vẽ tự do đỉnh cao: Bút, cọ, Bézier, phác thảo tay, nhận diện hình học, chỉnh sửa node và đùn khối 3D.',
    iconName: 'PenTool',
  },
  {
    id: 'geometry-2d',
    name: 'Hình Học Phẳng 2D',
    shortName: 'Hình 2D',
    description: 'Dựng hình động: Điểm, đoạn, tia, đường tròn đa dạng, cung tròn, tiếp tuyến, đa giác và phép biến hình.',
    iconName: 'Shapes',
  },
  {
    id: 'geometry-3d',
    name: 'Hình Học Không Gian 3D',
    shortName: 'Hình 3D',
    description: 'Không gian 3D: Mặt phẳng, đường vuông góc, khối đa diện, hình chóp, lăng trụ và các bước dựng hình SGK.',
    iconName: 'Box',
  },
  {
    id: 'graphing-2d',
    name: 'Đồ Thị Hàm Số 2D',
    shortName: 'Đồ thị 2D',
    description: 'Vẽ hàm số, phương trình, bất phương trình, thanh trượt tham số, tiếp tuyến, đạo hàm và tích phân.',
    iconName: 'LineChart',
  },
  {
    id: 'graphing-3d',
    name: 'Đồ Thị Không Gian 3D',
    shortName: 'Đồ thị 3D',
    description: 'Khảo sát mặt cong z = f(x, y), mặt tròn xoay, mặt bậc hai (ellipsoid, paraboloid, hyperboloid).',
    iconName: 'Globe',
  },
  {
    id: 'algebra',
    name: 'Đại Số & Tính Toán',
    shortName: 'Đại số',
    description: 'Quản lý biểu thức, định nghĩa biến số, lập bảng giá trị, giải nghiệm và tính toán giải tích.',
    iconName: 'Binary',
  },
  {
    id: 'whiteboard',
    name: 'Bảng Vẽ Tự Do',
    shortName: 'Bảng tự do',
    description: 'Bảng phấn kỹ thuật số, bút lông, thước đo góc, thước kẻ và ghi chú giảng dạy.',
    iconName: 'PenTool',
  },
  {
    id: 'page-document',
    name: 'Soạn Đề & Giáo Án A4',
    shortName: 'Tài Liệu A4',
    description: 'Biên soạn đề kiểm tra, phiếu bài tập, giáo án chuẩn trang A4 in ấn, nhúng khối 3D và công thức toán.',
    iconName: 'FileText',
  },
  {
    id: 'classroom',
    name: 'Không Gian Giảng Dạy',
    shortName: 'Lớp học số',
    description: 'Phòng học trực tuyến, đồng bộ bảng vẽ thời gian thực giữa máy giáo viên và học sinh.',
    iconName: 'Users',
  },
];

