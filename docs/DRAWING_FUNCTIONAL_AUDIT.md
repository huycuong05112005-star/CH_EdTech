# CH EdTech — Báo Cáo Kiểm Định Năng Lực Vẽ & Dựng Hình (Drawing Functional Audit)

**Ngày thực hiện:** 08/11/2026  
**Phạm vi:** Đánh giá động cơ đồ họa vector, các công cụ vẽ tự do, xử lý đường cong Bézier, chỉnh sửa điểm nút và liên kết mô hình 3D.  

---

## 1. Kiểm định Động cơ Vẽ Tự Do (Freeform Drawing Engine)

| Công cụ / Tính năng | Hiện trạng | Yêu cầu chuẩn hóa | Trạng thái kỹ thuật |
| :--- | :--- | :--- | :---: |
| **Bút vẽ vector (Pen)** | Vẽ mượt với Catmull-Rom | Hỗ trợ bắt nét tức thì, không đứt nét, ổn định tọa độ | **SẴN SÀNG** |
| **Bút chì / Cọ nghệ thuật** | Có trong enum, chưa phân biệt kiểu nét | Bổ sung nét cọ đậm nhạt theo tốc độ và áp lực lực nhấn | **CẦN MỞ RỘNG** |
| **Tẩy (Eraser)** | Xóa theo đối tượng thực thể | Hỗ trợ xóa đối tượng khi click hoặc quẹt qua | **HOẠT ĐỘNG** |
| **Nhận diện phác thảo (Sketch Recognition)**| Nhận diện Đường tròn, Tam giác, Chữ nhật, Đoạn thẳng | Giữ banner thông minh 1-click chuyển đổi; bổ sung phím tắt Enter/Esc | **SẴN SÀNG** |
| **Bắt điểm thông minh (Smart Snapping)** | Hít lưới và bắt điểm node | Bổ sung chỉ báo trực quan (Visual Ring & Tooltip) khi con trỏ tới gần | **CẦN NÂNG CẤP** |

---

## 2. Kiểm định Chỉnh Sửa Điểm Nút & Đường Cong Bézier (Node Editing)

| Thao tác | Mô tả yêu cầu | Hiện trạng | Giải pháp |
| :--- | :--- | :--- | :--- |
| **Chọn điểm neo (Anchor)** | Nhấp vào anchor point để chọn; hiển thị tay nắm tiếp tuyến | Đã có trong Direct Select | Tối ưu kích thước hit-test box theo mức zoom |
| **Kéo tay nắm tiếp tuyến** | Kéo handleIn / handleOut làm biến đổi độ cong | Đã hỗ trợ | Đảm bảo tính toán độc lập ở chế độ Corner, ngược hướng ở Smooth |
| **Chuyển kiểu Node** | Đổi giữa Corner (Góc nhọn), Smooth (Mượt), Symmetric (Đối xứng) | Đã có hàm `convertNodeType` | Đưa nút chuyển đổi trực tiếp lên Contextual Options Bar |
| **Xóa Node (Delete Node)** | Xóa 1 node khỏi đường cong mà không phá vỡ path | Đã có | Cho phép bấm phím `Delete` / `Backspace` khi đang chọn node |

---

## 3. Kiểm định Dựng Hình Chính Xác & Đo Đạc (Precision Geometry)

1. **Khái niệm tọa độ thực (World Coordinates):** Mọi điểm phải lưu trữ theo hệ tọa độ thế giới thực, độc lập với độ phân giải màn hình hoặc tỷ lệ zoom.
2. **Quan hệ ràng buộc (Constraints):**
   - Đoạn thẳng $AB$: Cập nhật khi $A$ hoặc $B$ di chuyển.
   - Trung điểm $M$: Ràng buộc cứng $M = (A + B) / 2$.
   - Đường tròn $(O, R)$: Bán kính tính theo khoảng cách Euclid từ tâm tới điểm trên đường viền.
3. **Phép đo toán học:**
   - Khoảng cách hai điểm: $d = \sqrt{(x_2 - x_1)^2 + (y_2 - y_1)^2}$.
   - Góc giữa hai đoạn thẳng: $\theta = \arccos\left(\frac{\vec{u} \cdot \vec{v}}{\|\vec{u}\| \|\vec{v}\|}\right)$.
   - Diện tích đa giác: Công thức Shoelace Formula (Gauss).

---

## 4. Kiểm định Đùn Khối 3D Từ Bản Phác Thảo 2D (Sketch to 3D Extrusion)

- **Cơ chế hoạt động:**
  - Nhận biên dạng khép kín (Closed Polygon / Bézier) từ Canvas 2D.
  - Ánh xạ sang mặt phẳng làm việc ($XY, XZ, YZ$).
  - Nhân đôi số đỉnh theo chiều cao $H$, tạo các mặt bên quad theo chiều ngược kim đồng hồ.
  - Tạo thực thể `Polyhedron` hoàn chỉnh.
- **Yêu cầu nâng cấp:**
  - Khi đùn khối, tự động chuyển vùng nhìn sang không gian 3D và căn giữa mô hình (Fit Model in Viewport).
  - Không nạp sẵn hình chóp mẫu; hiển thị trực tiếp khối vừa đùn từ bản vẽ của người dùng.

