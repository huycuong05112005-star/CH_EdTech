# CH EDTECH – ĐÁNH GIÁ CHUYÊN SÂU MATHEMATICAL WORKSPACE
**Thời điểm khảo sát:** 2026-11-07  
**Lõi tính toán:** `@ch-edtech/geometry-core` (TypeScript / ES2022 / NodeNext)  
**Tầng hiển thị:** HTML5 2D Canvas (Hi-DPI) + WebGL Three.js

---

## 1. ĐÁNH GIÁ CHI TIẾT 7 CHẾ ĐỘ LÀM VIỆC (WORKSPACE MODES)

Hệ thống đã xây dựng khung đa chế độ trong `apps/web/src/pages/workspace/AdvancedWorkspace.tsx`. Dưới đây là kết quả kiểm định chuyên sâu từng phân hệ:

### 1.1. Phân hệ Hình học phẳng 2D (`GeometryCanvas2D`)
- **Đối tượng hình học đã có:** Điểm tự do, Đoạn thẳng, Đường thẳng vô hạn, Tia, Trung điểm, Đường trung trực, Đường tròn tâm-bán kính, Đường tròn tâm-điểm, Đường tròn qua 3 điểm (Ngoại tiếp), Cung tròn qua 3 điểm, Nửa đường tròn đường kính $AB$, Đa giác khép kín.
- **Khả năng tương tác kéo thả:** Cho phép nhấp giữ và kéo các điểm tự do bằng chuột. Khi di chuyển đỉnh tam giác, tâm đường tròn ngoại tiếp tự động dịch chuyển theo.
- **Hạn chế kỹ thuật phát hiện được:**
  1. Chưa có bộ giải điểm giao tổng quát (Intersection Engine): Khi kẻ 2 đường thẳng bất kỳ hoặc 1 đường thẳng cắt 1 đường tròn, hệ thống chưa cho phép click vào điểm giao để tạo thành điểm phụ thuộc tự động.
  2. Chưa có menu nhóm công cụ lồng nhau (Flyout Sub-tools) theo chuẩn CAD/GeoGebra.
  3. Cơ chế cập nhật phụ thuộc đang viết tĩnh trong `recalculateDependencies` thay vì một đồ thị phụ thuộc tổng quát (Directed Acyclic Graph - DAG).

### 1.2. Phân hệ Hình học không gian 3D (`GeometryWorkspace`)
- **Đối tượng không gian đã có:** Điểm 3D $(x, y, z)$, Đoạn thẳng, Cạnh khuất nét đứt (Dashed Lines), Mặt phẳng đa giác bán trong suốt, Khối đa diện (Hình chóp $S.ABCD$, Tứ diện đều $S.ABC$, Hình hộp chữ nhật, Hình lăng trụ tam giác).
- **Trình chiếu sư phạm:** Thanh dòng thời gian dựng hình từng bước (Construction Steps Timeline) có nút Auto-play.
- **Hệ thống Camera:** Sử dụng Three.js `OrbitControls`, người dùng chủ động xoay 360°, pan và zoom bằng chuột; **tuyệt đối không tự động xoay**.
- **Hạn chế kỹ thuật phát hiện được:**
  - Chưa hỗ trợ dựng mặt phẳng cắt tuỳ ý để sinh thiết diện (Cross Section) động trên khối đa diện.
  - Thao tác đặt điểm 3D mới hiện tại dựa trên mặt phẳng lưới đất $y=0$, chưa cho phép chọn một mặt bên bất kỳ làm mặt phẳng làm việc (Work Plane).

### 1.3. Phân hệ Đồ thị 2D (`GraphingCanvas2D`)
- **Khảo sát hàm số:** Hỗ trợ biểu thức $y = f(x)$ với các hàm đa thức, lượng giác ($\sin, \cos, \tan$), phân thức, căn thức, hàm mũ.
- **Thanh trượt tham số động:** Hỗ trợ khai báo các tham số $a, b, c$. Khi kéo trượt, đồ thị biến dạng tức thì với tần số 60fps.
- **Giải tích và số học:**
  - Dựng tiếp tuyến di động tại $x_0$: $y = f'(x_0)(x - x_0) + f(x_0)$.
  - Đường cong đạo hàm $y = f'(x)$ vẽ bằng vi phân số học trung tâm.
  - Tích phân xác định: Tô bóng miền diện tích $\int_a^b f(x)dx$ và tính số trị bằng quy tắc Simpson 1/3.
  - Tự động quét và đánh dấu nghiệm thực ($f(x)=0$), cực đại, cực tiểu.
  - Bảng giá trị (Table of Values) với bước nhảy $\Delta x$ tuỳ chỉnh.
- **Hạn chế kỹ thuật phát hiện được:**
  - Chưa có công cụ vẽ bất phương trình và tô bóng miền nghiệm ($y > f(x)$, $y \le g(x)$).
  - Chưa hỗ trợ đường cong tham số $x(t), y(t)$ và tọa độ cực $r(\theta)$.

### 1.4. Phân hệ Đồ thị Không gian 3D (`GraphingCanvas3D`)
- **Khảo sát mặt cong $z = f(x, y)$:** Đã xây dựng lưới parametric mesh 3D với bản đồ màu biến thiên theo cao độ $z$ (Color Map Gradient).
- **Hạn chế kỹ thuật phát hiện được:**
  - Chưa hỗ trợ phương trình mặt cong ẩn dạng $F(x, y, z) = 0$ (cần thuật toán Marching Cubes).

### 1.5. Phân hệ Đại số & Biểu thức (`AlgebraPanel`)
- Quản lý danh sách các biến và biểu thức toán học.
- Bảng ký hiệu toán học nhanh ($\pi, e, \sqrt{\Box}, x^2, \le, \ge, \int$).
- **Hạn chế kỹ thuật phát hiện được:**
  - Chưa có liên kết 2 chiều đồng bộ: Khi người dùng tạo một điểm $A=(2, 3)$ trong AlgebraPanel, điểm này chưa tự động xuất hiện trên `GeometryCanvas2D` hoặc `GraphingCanvas2D`.

### 1.6. Phân hệ Bảng vẽ tự do (`WhiteboardCanvas`)
- Hoạt động xuất sắc: Bút phấn, bút dạ quang, tẩy, thước vẽ hình chữ nhật, hình tròn, xuất ảnh PNG.

### 1.7. Phân hệ Giảng dạy & Lớp học trực tuyến (`ClassroomLiveBoard`)
- Đã kết nối STOMP WebSocket `/ws-geometry`.
- **Hạn chế kỹ thuật:** Chưa nối các sự kiện vẽ (vẽ điểm, vẽ đường, xoay góc) vào lệnh gửi `/app/classroom/{id}/board/action` để đồng bộ sang màn hình học sinh.

---

## 2. ĐÁNH GIÁ MÔ HÌNH ĐỐI TƯỢNG TOÁN HỌC (MATHEMATICAL OBJECT MODEL)

Hiện tại, mô hình đối tượng toán học được chia thành 2 lớp:
1. **Lớp Thuật toán Toán học (`@ch-edtech/geometry-core`):**
   - Rất chuẩn mực và độc lập hoàn toàn với Renderer.
   - Các class `Point2D`, `Line2D`, `Circle2D`, `Arc2D`, `Polygon2D`, `Vector3`, `Plane3D` đều tính toán toạ độ thực, không dùng pixel hay SVG thô.
   - Có unit tests kiểm chứng sai số bằng $\epsilon = 10^{-9}$.
2. **Lớp Giao diện (UI Canvas State):**
   - Đang dùng mảng đối tượng trong `useState`.
   - **Điểm yếu kiến trúc:** Thiếu một `MathematicalScene` có cấu trúc đồ thị có hướng (DAG), trong đó mỗi đối tượng lưu danh sách `parents` (cha) và `dependents` (con). Khi một node cha thay đổi toạ độ, hệ thống cần duyệt Topological Sort để cập nhật các node con theo đúng thứ tự nhân quả hình học.

