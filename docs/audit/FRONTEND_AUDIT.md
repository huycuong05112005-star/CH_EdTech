# CH EDTECH – ĐÁNH GIÁ CHI TIẾT FRONTEND (FRONTEND AUDIT)
**Thời điểm khảo sát:** 2026-11-07  
**Công nghệ:** React 18, TypeScript 5.6.3, Vite 5.4.10, Tailwind CSS 3.4.14, Three.js 0.170.0, Zustand 5.0.1, TanStack Query 5.59

---

## 1. CẤU TRÚC ĐIỀU HƯỚNG VÀ ROUTING

Hệ thống sử dụng `react-router-dom` v6 trong `apps/web/src/App.tsx`.

### 1.1. Bảng phân loại Routes:

| Route Path | Component | Phân quyền bảo vệ | Trạng thái kỹ thuật |
|---|---|---|---|
| `/` | `LandingPage` | Công khai (Public) | **Hoạt động đầy đủ**. Guest-first, CTA trực tiếp vào `/workspace`, widget giám sát hạ tầng thực tế. |
| `/login` | `LoginPage` | Công khai (Public) | **Hoạt động đầy đủ**. Đăng nhập với JWT, tự động điều hướng theo Role (Admin/Teacher/Student). |
| `/workspace` & `/board` | `AdvancedWorkspace` | Công khai (Guest-first) | **Hoạt động đầy đủ**. Chạy toàn màn hình, chuyển đổi 6 chế độ làm việc. |
| `/classroom/:classroomId/board` | `ClassroomLiveBoard` | `ProtectedRoute` | **Hoạt động một phần**. Đã kết nối STOMP broker `/ws-geometry`, nhưng UI chưa có nút tương tác phát lệnh cho giáo viên. |
| `/student` | `StudentDashboard` | `ROLE_STUDENT`, `ROLE_ADMIN` | **Hoạt động đầy đủ**. Dữ liệu lấy từ API thực, có chức năng nhập mã lớp học và danh sách bản vẽ. |
| `/teacher` | `TeacherDashboard` | `ROLE_TEACHER`, `ROLE_ADMIN` | **Hoạt động đầy đủ**. Dữ liệu lấy từ API thực, tạo lớp học, sinh và sao chép mã tham gia, danh sách bản vẽ. |
| `/admin` | `AdminDashboard` | `ROLE_ADMIN` | **Hoạt động đầy đủ**. Xem số liệu hệ thống, kết nối giám sát Prometheus/Grafana. |

---

## 2. ĐÁNH GIÁ THIẾT KẾ GIAO DIỆN & TRẢI NGHIỆM NGƯỜI DÙNG (UI/UX)

### 2.1. Điểm mạnh hiện tại:
- Bảng màu tối (Slate 900/950) mang cảm giác studio chuyên nghiệp, không gây mỏi mắt khi vẽ hình học.
- Đã tuân thủ nguyên tắc Guest-First: không ép buộc khách phải đăng nhập để trải nghiệm công cụ cốt lõi.
- Typography sắc nét, sử dụng font sans và monospace cho toạ độ và giá trị số.

### 2.2. Hạn chế và điểm cần tái thiết kế:
1. **Thiết kế dạng Card tràn lan tại Teacher & Student Dashboard:**  
   - Các trang Dashboard hiện dùng quá nhiều card nổi (shadow box), tạo cảm giác chia cắt và lãng phí diện tích màn hình.
   - Thiếu chế độ xem dạng bảng tinh gọn (Data Table) giống Notion/Linear cho danh sách học sinh và danh sách lớp học.
   - Thiếu khu vực quản trị bài giảng và lịch dạy của giáo viên.
2. **Thanh công cụ trong Workspace chưa có Flyout Grouping:**  
   - Hiện tại thanh công cụ bên trái của `GeometryCanvas2D` xếp thẳng đứng các nút bấm. Khi mở rộng sang hàng chục công cụ (Conic, phép biến hình, đo góc, tiếp tuyến), màn hình sẽ bị quá tải.
   - Cần thiết kế Flyout Tool Groups (ví dụ: bấm giữ hoặc bấm mũi tên nhỏ ở nút Điểm sẽ mở ra menu: Điểm tự do, Trung điểm, Giao điểm, Điểm trên đối tượng).
3. **Chưa hỗ trợ chuyển đổi Light Mode / Dark Mode:**  
   - Nhiều giáo viên và học sinh cần nền sáng (Light Theme) khi trình chiếu lên máy chiếu tại lớp học hoặc in ấn tài liệu bài giảng.

---

## 3. ĐÁNH GIÁ STATE MANAGEMENT & DATA SHARING

- **State Xác thực (`authStore.ts`):** Rất tốt. Sử dụng Zustand `persist` middleware, giữ phiên đăng nhập trong `localStorage`, phân quyền tức thì trên Navbar.
- **State Workspace hiện tại:** Đang nằm rải rác cục bộ trong từng component (`useState` trong `GeometryCanvas2D`, `GeometryWorkspace`, `GraphingCanvas2D`).
- **Nhu cầu tái cấu trúc:** Cần tạo một `workspaceStore.ts` tập trung để:
  - Lưu trữ `activeMode` (`geometry-2d`, `geometry-3d`, `graphing-2d`, `graphing-3d`, `algebra`, `whiteboard`, `classroom`).
  - Quản lý danh sách đối tượng toán học toàn cục (`MathematicalObject[]`).
  - Quản lý ngăn xếp lịch sử Hoàn tác / Làm lại (Undo / Redo Stack).
  - Đồng bộ danh sách biến số từ phân hệ Đại số sang phân hệ Đồ thị và Hình học.

---

## 4. ĐÁNH GIÁ BUILD & BUNDLE SIZES

Kết quả phân tích bundle production (`npm run build --prefix apps/web`):
- `dist/assets/three-DmgEJ6Vv.js`: 476.06 kB (Three.js isolated chunk, gzip: 120.63 kB) &mdash; **Tối ưu tốt**.
- `dist/assets/vendor-DxlGajBE.js`: 215.44 kB (React, Router, Zustand, i18n, gzip: 68.97 kB) &mdash; **Rất nhẹ**.
- `dist/assets/index-DxLA5c6R.js`: 210.23 kB (Mã nguồn ứng dụng toàn bộ các canvas, gzip: 53.90 kB).
- `dist/assets/index-BSF0fl1o.css`: 30.45 kB (Tailwind CSS, gzip: 5.84 kB).
- Thời gian build: **~6.96 giây**. Không có cảnh báo hoặc lỗi TypeScript.

