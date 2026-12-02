# CH EDTECH — UI/UX AUDIT & EXPERIENCE QUALITY REPORT

**Project:** CH EdTech (Interactive Mathematical Computing & Learning Platform)  
**Audit Date:** 2026-11-08  
**Audit Methodology:** Headless Chromium/Edge CDP live browser inspection, full route screenshot analysis, DOM tree evaluation, WCAG 2.1 AA contrast audit, typography & spacing inspection.

---

## 1. TỔNG QUAN KẾT QUẢ KIỂM TRA

Đợt audit toàn diện trên 11 route và màn hình chính của CH EdTech cho thấy hệ thống đã có nền tảng tính toán hình học mạnh (Geometry Engine, Three.js, STOMP realtime, Spring Boot backend), tuy nhiên trải nghiệm UI/UX và thiết kế giao diện gặp 5 nhóm khiếm khuyết lớn:

1. **Thiếu Design System tập trung**: Mỗi trang (`LandingPage`, `AdvancedWorkspace`, `GeometryWorkspace`, `StudentDashboard`, `TeacherDashboard`, `AdminDashboard`) tự khai báo màu sắc, padding, border radius và typography riêng lẻ.
2. **Xung đột Dark/Light Theme nghiêm trọng**:
   - `AppLayout` áp đặt cứng `bg-slate-950` cho toàn bộ layout.
   - Các trang Dashboard dùng `text-slate-900` kết hợp với `bg-slate-950`, dẫn đến chữ tiêu đề bị **tối đen trên nền đen (tàng hình hoàn toàn)**, vi phạm nghiêm trọng chuẩn tương phản WCAG 2.1 AA.
   - Các panel toán học (`GraphingCanvas3D`, `AlgebraPanel`, `WhiteboardCanvas`) cố định nền đen kể cả khi người dùng chọn Light Theme.
3. **Lỗi 2 Header chồng đè (Double Header) tại 3D Workspace**:
   - Khi vào `workspace?mode=geometry-3d`, Header toàn cục của `AdvancedWorkspace` và Header riêng của `GeometryWorkspace` xếp chồng lên nhau, chiếm mất hơn 112px chiều cao màn hình, làm canvas 3D bị co hẹp vô lý.
4. **Không nhất quán về bố cục & phân cấp thị giác**:
   - Kích thước nút bấm không đồng nhất (nút cao 28px, nút cao 48px cạnh nhau).
   - Radius biến thiên tùy tiện (`rounded`, `rounded-md`, `rounded-lg`, `rounded-xl`, `rounded-2xl`, `rounded-full`).
   - Lạm dụng hiệu ứng đổ bóng màu neon (`shadow-primary-500/20`, gradient rực rỡ) kiểu website bán hàng/marketing thay vì phần mềm khoa học chuyên sâu.
5. **Context Inspector và Toolbars phân mảnh**:
   - Chế độ 2D có Inspector và Tool rail riêng (`FlyoutToolbar`, `ContextualInspector`).
   - Chế độ 3D có Inspector nội bộ và thanh nút ngang riêng.
   - Chưa có một Shell làm việc thống nhất chuẩn khoa học (Scientific Workspace Shell).

---

## 2. BẢNG ĐÁNH GIÁ CHI TIẾT THEO TIÊU CHÍ (CRITERIA MATRIX)

| Màn hình / Module | Visual Hierarchy | Layout | Typography | Spacing | Alignment | Responsiveness | Theme Sync | Trạng thái chung |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **01. Landing Page** (`/`) | ⚠️ Trung bình | ⚠️ Card template | ❌ Quá to, lạm dụng gradient | ⚠️ Không đều | ✅ Thẳng hàng | ⚠️ Trung bình | ❌ Không hỗ trợ đổi theme ở ngoài | **Cần tinh gọn chuẩn EdTech** |
| **02. 2D Geometry Workspace** (`/workspace`) | ✅ Rõ ràng | ✅ Canvas trung tâm | ⚠️ Font nhãn nhỏ (11px) | ✅ 4px grid | ✅ Chuẩn | ✅ Co giãn tốt | ✅ Sáng/Tối đồng bộ | **Tốt - cần chuẩn hóa Inspector** |
| **03. 3D Geometry Studio** (`/workspace?mode=geometry-3d`) | ⚠️ Rối | ❌ Bị Double Header | ⚠️ Không đồng nhất | ❌ Header kép chiếm chỗ | ⚠️ Lệch toolbar | ✅ Co giãn | ❌ Nền đen cố định trong theme sáng | **Cần gộp Header & Tool Rail** |
| **04. 2D Graphing** (`/workspace?mode=graphing-2d`) | ⚠️ Trung bình | ⚠️ Card đen trên nền sáng | ⚠️ Inputs thô | ⚠️ Padding quá dày | ✅ Tốt | ✅ Co giãn | ❌ Trộn lẫn sáng/tối | **Cần chuẩn hóa Expression Panel** |
| **05. 3D Graphing** (`/workspace?mode=graphing-3d`) | ⚠️ Trung bình | ⚠️ Header sáng, canvas đen | ⚠️ Nhãn nhỏ | ⚠️ Trống trải | ✅ Tốt | ⚠️ Thiếu Inspector | ❌ Lệch theme | **Cần bổ sung Context Inspector** |
| **06. Algebra Panel** (`/workspace?mode=algebra`) | ⚠️ Yếu | ❌ Form thông thường, chưa đạt | ❌ Math keypad icon xấu | ❌ Card quá cao | ✅ Tốt | ⚠️ Khá hẹp | ❌ Nền đen cố định | **Cần thiết kế lại Formula Studio** |
| **07. Whiteboard** (`/workspace?mode=whiteboard`) | ⚠️ Tối giản | ⚠️ Thanh công cụ nổi | ⚠️ Thiếu nhãn | ⚠️ Thanh nổi lệch | ✅ Tốt | ✅ Co giãn | ❌ Nền đen cố định | **Cần bổ sung Palette & Pen Size** |
| **08. Login Page** (`/login`) | ✅ Khá | ✅ Hộp giữa màn hình | ✅ Dễ đọc | ✅ Đều | ✅ Thẳng hàng | ✅ Tốt | ⚠️ Nền đen ngoài | **Khá tốt** |
| **09. Student Dashboard** (`/student`) | ❌ Lỗi nặng | ❌ Card trắng trên nền đen | ❌ **Chữ đen trên nền đen (tàng hình)** | ⚠️ Nút không cùng kích thước | ⚠️ Lệch | ⚠️ Trung bình | ❌ Lỗi hiển thị màu tương phản | **Khẩn cấp: Sửa Contrast & Shell** |
| **10. Teacher Dashboard** (`/teacher`) | ❌ Lỗi nặng | ❌ Card trắng trên nền đen | ❌ **Chữ đen trên nền đen (tàng hình)** | ⚠️ Nút không cùng kích thước | ⚠️ Lệch | ⚠️ Trung bình | ❌ Lỗi hiển thị màu tương phản | **Khẩn cấp: Sửa Contrast & Shell** |
| **11. Admin Dashboard** (`/admin`) | ✅ Khá | ⚠️ Bố cục dashboard tĩnh | ✅ Đọc được | ✅ Đều | ✅ Chuẩn | ✅ Tốt | ⚠️ Nền tối cố định | **Cần nâng cấp thành Admin Portal** |
| **12. Classroom Live Board** (`/classroom/:id/board`) | ⚠️ Khá | ⚠️ Header riêng biệt | ⚠️ Tương tự 3D Studio | ⚠️ Khá chật | ✅ Chuẩn | ✅ Co giãn | ⚠️ Nền tối | **Cần đồng bộ với Workspace Shell** |

---

## 3. DANH MỤC LỖI QUAN SÁT VÀ NGUYÊN NHÂN TRONG MÃ NGUỒN

### Lỗi 1: Tương phản màu làm mất chữ (Text Invisibility Bug)
- **Màn hình**: `StudentDashboard.tsx`, `TeacherDashboard.tsx`.
- **Hiện tượng**: Tiêu đề "Chào mừng trở lại..." và mô tả gần như tàng hình trên màn hình (xem ảnh `audit/09_student_dashboard_authed.png`).
- **Nguyên nhân code**: Component sử dụng `className="text-slate-900 dark:text-slate-100"`. Tuy nhiên, thẻ bao bọc ngoài cùng tại `App.tsx` áp đặt cứng `bg-slate-950`. Khi `theme === 'light'`, class `text-slate-900` (đen sẫm) được kích hoạt đè lên nền `bg-slate-950` (đen tuyền) => Độ tương phản gần như 1:1, hoàn toàn không đọc được.
- **Mức độ**: **Critical (Nghiêm trọng)**.
- **Giải pháp**: Xóa bỏ áp đặt `bg-slate-950` đơn lẻ, sử dụng token hệ thống `bg-surface-0` và `text-primary` đồng bộ theo thuộc tính `dark` của `<html>`.

### Lỗi 2: Double Header (Hai thanh tiêu đề xếp chồng)
- **Màn hình**: `AdvancedWorkspace.tsx` khi chuyển sang `mode === 'geometry-3d'`.
- **Hiện tượng**: Thanh điều hướng Master (56px) nằm ngay trên thanh Toolbar phụ của `GeometryWorkspace` (56px), tạo ra 2 hàng nút song song làm lãng phí không gian thao tác vẽ.
- **Nguyên nhân code**: `AdvancedWorkspace.tsx` đã bọc toàn bộ bằng `<header>`, sau đó component con `GeometryWorkspace.tsx` lại tự render một `<header>` khác bên trong.
- **Mức độ**: **High (Cao)**.
- **Giải pháp**: Tái cấu trúc thành 1 thanh Application Header duy nhất. Các công cụ ngữ cảnh của 3D (Khối 3D, Tách mặt, Trải hình) được đưa vào Primary Tool Rail bên trái hoặc Context Header tinh gọn.

### Lỗi 3: Không đồng bộ Light/Dark Theme trong Workspace
- **Màn hình**: `GraphingCanvas3D`, `AlgebraPanel`, `WhiteboardCanvas`, `GeometryWorkspace`.
- **Hiện tượng**: Khi người dùng bấm nút đổi theme sang Sáng (Light Mode), thanh Header chuyển sang màu trắng nhưng vùng vẽ hoặc bảng công thức vẫn giữ nguyên màu đen kịt.
- **Nguyên nhân code**: Các component này sử dụng các class Tailwind cứng như `bg-slate-900`, `bg-slate-950`, không có biến thể `bg-white dark:bg-slate-950`.
- **Mức độ**: **High (Cao)**.
- **Giải pháp**: Chuẩn hóa toàn bộ thành phần theo tokens: `bg-white dark:bg-slate-950`, `border-slate-200 dark:border-slate-800`, `text-slate-800 dark:text-slate-100`.

### Lỗi 4: Phân mảnh kích thước nút và biểu tượng
- **Màn hình**: Toàn bộ hệ thống.
- **Hiện tượng**: Nút hành động chính cao từ 32px đến 48px, padding từ `px-2` đến `px-6`, radius từ `rounded-md` đến `rounded-full`.
- **Mức độ**: **Medium (Trung bình)**.
- **Giải pháp**: Xây dựng bộ component chuẩn `Button`, `IconButton`, `Input`, `Select`, `Dropdown`, `Panel` theo 3 kích thước chuẩn: `sm` (32px), `md` (36px), `lg` (40px) trên lưới 4px.

---

## 4. KẾ HOẠCH HÀNH ĐỘNG KHẮC PHỤC

1. **Phase B - Design System Foundation**:
   - Khởi tạo `apps/web/src/styles/tokens.css` và cập nhật `tailwind.config.js`.
   - Tạo bộ UI Primitives chuẩn trong `apps/web/src/components/ui/`: `Button`, `IconButton`, `Input`, `Select`, `Tabs`, `Panel`, `Badge`, `Tooltip`, `Card`.
2. **Phase C - Application Shell & Navigation**:
   - Sửa lỗi tương phản tại `App.tsx`, `Navbar.tsx`, `StudentDashboard.tsx`, `TeacherDashboard.tsx`.
   - Đồng bộ hóa chuyển đổi Light/Dark Theme toàn diện trên thẻ `<html>` và `<body>`.
3. **Phase D - Mathematical Workspace Redesign**:
   - Khử triệt để Double Header, đưa canvas làm tâm điểm tối đa hóa diện tích.
   - Thống nhất Primary Tool Rail bên trái cho cả 2D và 3D.
   - Hợp nhất Context Inspector bên phải cho cả đối tượng 2D (Điểm, Đoạn, Tròn) và 3D (Đỉnh, Cạnh, Mặt, Góc nhị diện, Thể tích).
4. **Phase E & F - Functional Restoration & Drawing Quality**:
   - Đảm bảo 100% chức năng vẽ, snap, biến hình, undo/redo hoạt động mượt mà.

