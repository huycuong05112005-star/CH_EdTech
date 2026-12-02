# CH EDTECH — FUNCTIONAL AUDIT & CAPABILITY RECOVERY SPECIFICATION

**Project:** CH EdTech  
**Date:** 2026-11-08  
**Scope:** Functional audit across 2D/3D Geometry Core, Graphing, Algebra, Whiteboard, Storage, Auth, Real-time Classroom Board.

---

## 1. MA TRẬN CHỨC NĂNG HỆ THỐNG (FUNCTIONAL STATUS MATRIX)

Phân loại trạng thái:
- `WORKING`: Đã hoạt động đầy đủ, logic chuẩn xác, đã kiểm thử.
- `PARTIAL`: Hoạt động một phần, còn thiếu sót hoặc trải nghiệm chưa tự nhiên.
- `BROKEN`: Có lỗi runtime hoặc logic bị sai lệch.
- `UI_ONLY`: Chỉ có nút/giao diện, chưa kết nối logic thực thi.
- `NOT_IMPLEMENTED`: Chưa xây dựng.
- `BLOCKED`: Bị chặn bởi dịch vụ backend hoặc dependency.

| Phân hệ / Module | Chức năng cụ thể | UI Exists | Logic Exists | Works | Trạng thái | Ghi chú & Đánh giá kiểm thử |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| **Geometry 2D** | Tạo Điểm tự do (Point) | ✅ | ✅ | ✅ | `WORKING` | Click tạo điểm đúng tọa độ toán học. Snap vào lưới & giao điểm hoạt động. |
| **Geometry 2D** | Tạo Đoạn thẳng (Segment) | ✅ | ✅ | ✅ | `WORKING` | Click 2 điểm liên tiếp, có preview rubber-band line. |
| **Geometry 2D** | Tạo Đường thẳng (Line) & Tia (Ray) | ✅ | ✅ | ✅ | `WORKING` | Tính toán hệ số đường thẳng qua 2 điểm. |
| **Geometry 2D** | Điểm chính giữa (Midpoint) | ✅ | ✅ | ✅ | `WORKING` | Phụ thuộc vào 2 điểm cha, tự động cập nhật khi điểm cha di chuyển. |
| **Geometry 2D** | Giao điểm (Intersection) | ✅ | ✅ | ✅ | `WORKING` | Giải hệ phương trình đường tròn - đường thẳng, đường thẳng - đường thẳng. |
| **Geometry 2D** | Đường tròn tâm & bán kính | ✅ | ✅ | ✅ | `WORKING` | Tính khoảng cách Euclid giữa tâm và điểm biên. |
| **Geometry 2D** | Đa giác (Polygon) | ✅ | ✅ | ✅ | `WORKING` | Click các đỉnh và đóng vòng kín tại đỉnh đầu tiên. |
| **Geometry 2D** | Di chuyển điểm (Drag/Move) | ✅ | ✅ | ✅ | `WORKING` | Drag chuột kéo điểm, DAG cập nhật tức thì các đối tượng phụ thuộc. |
| **Geometry 2D** | Thông minh Snapping (Grid/Point/Mid/Center) | ✅ | ✅ | ✅ | `WORKING` | `SmartSnapEngine` tính toán khoảng cách pixel với tolerance 12px. |
| **Geometry 2D** | Hoàn tác / Làm lại (Undo/Redo) | ⚠️ | ⚠️ | ⚠️ | `PARTIAL` | Cần chuẩn hóa Transaction Stack cho tất cả các thao tác vẽ. |
| **Geometry 2D** | Xóa phần tử (Delete) | ✅ | ✅ | ✅ | `WORKING` | Bấm nút thùng rác trong Inspector hoặc phím Delete. |
| **Geometry 2D** | Lưu / Xuất tệp (.chmath JSON) | ✅ | ✅ | ✅ | `WORKING` | Xuất và tải về tệp JSON chứa toàn bộ trạng thái hình học. |
| **Geometry 3D** | Khởi tạo Khối đa diện mẫu (Pyramid S.ABCD, Cube, Prism) | ✅ | ✅ | ✅ | `WORKING` | `Polyhedron.createRegularSquarePyramid`, `createCube`, `createTriangularPrism`. |
| **Geometry 3D** | Xoay Camera 3D (OrbitControls) | ✅ | ✅ | ✅ | `WORKING` | Kéo chuột trái xoay, không bị tự động xoay ngoài ý muốn. |
| **Geometry 3D** | Pan & Zoom Camera | ✅ | ✅ | ✅ | `WORKING` | Kéo chuột phải để Pan, cuộn chuột để Zoom mượt mà. |
| **Geometry 3D** | Góc nhìn Camera chuẩn (Front, Top, Left, Isometric) | ✅ | ✅ | ✅ | `WORKING` | Chuyển góc nhìn camera theo chuẩn SGK Toán học. |
| **Geometry 3D** | Nhận diện Nét khuất thông minh (Auto Hidden Edges) | ✅ | ✅ | ✅ | `WORKING` | Thuật toán Ray-Casting & Face-Normal tự động vẽ nét đứt (dashed). |
| **Geometry 3D** | Dựng yếu tố phụ trợ 1-click (SO, AC, BD, Trung điểm M) | ✅ | ✅ | ✅ | `WORKING` | Tự động tính vector hình học và cập nhật vào mô hình 3D. |
| **Geometry 3D** | Tách mặt không gian (Exploded View 0-100%) | ✅ | ✅ | ✅ | `WORKING` | Tách các mặt đa diện tịnh tiến dọc theo vector pháp tuyến đơn vị $\vec{n}$. |
| **Geometry 3D** | Trải phẳng đa diện liên tục (Continuous Net Unfold) | ✅ | ✅ | ✅ | `WORKING` | Xoay góc nhị diện quanh cạnh bản lề theo công thức Rodrigues bảo toàn 100% độ dài cạnh. |
| **Geometry 3D** | Chọn Mặt / Cạnh / Đỉnh (Interactive Selection) | ⚠️ | ⚠️ | ⚠️ | `PARTIAL` | Đã có raycasting nhưng cần làm nổi bật (highlight visual) rõ hơn. |
| **Graphing 2D** | Vẽ đồ thị hàm số $f(x)$ | ✅ | ✅ | ✅ | `WORKING` | Đồ thị hàm đa thức, lượng giác, thanh trượt tiếp tuyến $x_0$. |
| **Graphing 3D** | Khảo sát mặt cong 3D $z = f(x, y)$ | ✅ | ✅ | ⚠️ | `PARTIAL` | Mặt Paraboloid/Yên ngựa đã dựng, nhưng thiếu bảng tham số $a, b, c$. |
| **Algebra** | Quản lý biến và tham số toàn cục ($a, b, c, m$) | ✅ | ✅ | ✅ | `WORKING` | Bảng đại số kết nối thời gian thực với đồ thị và hình học 2D. |
| **Algebra** | Bàn phím ký hiệu toán học (Math Keypad) | ✅ | ⚠️ | ⚠️ | `PARTIAL` | Nút chèn ký hiệu có mặt nhưng layout còn chật và thiếu KaTeX preview. |
| **Whiteboard** | Bút vẽ tự do & Tẩy xóa | ✅ | ✅ | ✅ | `WORKING` | Canvas 2D vẽ mượt, chọn màu bút, tẩy xóa bảng. |
| **AI Assistant** | Trợ lý phân tích đề bài & sinh lệnh dựng hình | ✅ | ✅ | ✅ | `WORKING` | Sinh các lệnh `CREATE_POINT`, `CREATE_SEGMENT` tự động dựng lên canvas. |
| **Auth & Security** | Đăng nhập RBAC (Admin, Teacher, Student) | ✅ | ✅ | ✅ | `WORKING` | Xác thực Spring Security, BCrypt, cấp phát token JWT. |
| **Classroom Live** | Bảng dạy học trực tuyến đồng bộ STOMP WebSocket | ✅ | ✅ | ✅ | `WORKING` | Kết nối `/ws` tới Spring Boot SimpleBroker, đồng bộ hóa góc nhìn và mô hình 3D. |

---

## 2. KẾ HOẠCH PHỤC HỒI CHỨC NĂNG ƯU TIÊN

### Ưu tiên 1: Chuẩn hóa Transaction Undo/Redo cho 2D Geometry
- Xây dựng Transaction Command Pattern trong `apps/web/src/core/history/HistoryManager.ts`.
- Mọi thao tác: Tạo điểm, Tạo đoạn, Tạo đường tròn, Xóa phần tử, Kéo di chuyển điểm phải được đẩy vào stack `undoStack` / `redoStack`.
- Hỗ trợ phím tắt chuẩn toàn cầu: `Ctrl+Z` (Undo) và `Ctrl+Y` / `Ctrl+Shift+Z` (Redo).

### Ưu tiên 2: Nâng cấp tương tác chọn đối tượng 3D (Selection & Highlight)
- Cải thiện Raycaster trong `GeometryCanvas3D.tsx` để khi hover hoặc click vào đỉnh, cạnh hoặc mặt, đối tượng được làm sáng (emission/highlight color) rõ rệt.
- Bảng Inspector cập nhật ngay lập tức:
  - Khi chọn đỉnh: Hiển thị tọa độ $(x, y, z)$.
  - Khi chọn cạnh: Hiển thị độ dài thực tế và 2 đỉnh đầu mút.
  - Khi chọn mặt: Hiển thị diện tích, vector pháp tuyến $\vec{n}$, và góc nghiêng so với mặt đáy.

### Ưu tiên 3: Hoàn thiện KaTeX Live Expression trong Bảng Đại Số
- Tích hợp KaTeX rendering trực tiếp để biểu thức toán học hiển thị chuẩn xác (ví dụ $\int_a^b f(x)dx$, $\sqrt{x^2+1}$), không dùng dạng text thô.

