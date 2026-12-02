# CH EdTech — Báo Cáo Kiểm Định Giao Diện & Trải Nghiệm Sản Phẩm (Product UI Audit)

**Ngày thực hiện:** 08/11/2026  
**Mục tiêu:** Rà soát toàn diện hiện trạng giao diện Trang chủ và Workspace, chỉ rõ các điểm nghẽn nghiệp dư và xác lập tiêu chuẩn phần mềm chuyên nghiệp.  
**Trạng thái:** Hoàn tất chẩn đoán & Chuyển sang thực thi tái cấu trúc.

---

## 1. Đánh giá chi tiết Trang Chủ (Landing Page)

### 1.1. Các tồn tại hiện trạng
1. **Hero Section đơn điệu:**
   - Tiêu đề và mô tả nằm trơ trọi ở giữa, khoảng trắng bao quanh quá lớn nhưng không toát lên được đẳng cấp của một phần mềm toán học chuyên nghiệp.
   - Thiếu hình ảnh trực quan hoặc khu vực thao tác trực tiếp thể hiện năng lực cốt lõi của sản phẩm.
2. **Nội dung giới thiệu mang tính khẩu hiệu chung chung:**
   - Sử dụng các cụm từ quảng cáo không định lượng được tính năng kỹ thuật.
   - Tiếng Việt và tiếng Anh bị pha trộn thiếu quy chuẩn (ví dụ: vừa có "Guest First", "See Mathematics" vừa có tiếng Việt rải rác).
3. **Các card chức năng dạng template:**
   - 4 card dạng website thông tin truyền thống (Information Card), không có khả năng tương tác, không phản ánh được chiều sâu của Computational Geometry hay Three.js WebGL.
4. **Thiếu khu vực tương tác mẫu (Interactive Playground):**
   - Khách truy cập không được "chạm" vào sản phẩm ngay tại trang chủ để cảm nhận độ mượt của nét vẽ hay khả năng xoay mô hình 3D.

### 1.2. Giải pháp tái thiết kế
- Tái cấu trúc theo chuẩn sản phẩm công nghệ đồ họa (như Figma, Desmos, OnShape, Blender):
  - Hero Section 2 cột hoặc Hero rộng tích hợp **Live Interactive Mini-Canvas**: Cho phép khách vẽ thử nét cọ, uốn nắn đường cong Bézier, hoặc xoay khối 3D ngay lập tức.
  - Phân vùng năng lực sản phẩm thành 4 trụ cột công nghệ rõ ràng:
    1. **Bảng Vẽ Kỹ Thuật Số & Vector CAD (Freeform Drawing)**.
    2. **Động Cơ Dựng Hình Không Gian 3D & Trải Hình Phẳng (3D Kinematics)**.
    3. **Đồ Thị Hàm Số & Khảo Sát Bậc Cao (Graphing & Calculus)**.
    4. **Trợ Lý Toán Học Trí Tuệ Nhân Tạo (Mathematical Copilot)**.
  - Lối truy cập tức thì: Nút bấm nổi bật "Mở Workspace Ngay" và "Khám Phá Mẫu Bài Giảng".

---

## 2. Đánh giá chi tiết Không Gian Làm Việc (Mathematical Workspace)

### 2.1. Các tồn tại hiện trạng
1. **Bố cục thanh công cụ chồng chéo (Double/Triple Toolbar Clutter):**
   - Tồn tại nhiều tầng thanh ngang: Menu bar phía trên, Header ứng dụng 52px, thanh phụ 40px và các nút chức năng dồn cục bộ.
   - Nút quá nhỏ, mật độ dày đặc, thiếu phân cấp thị giác khiến người dùng bối rối.
2. **Khuynh hướng demo cứng nhắc (Prototype / Scenario Lock):**
   - Mở màn hình 3D mặc định nạp sẵn hình chóp $S.ABCD$, có nút riêng "Scenario A" phục vụ kịch bản mẫu thay vì một tài liệu trắng sẵn sàng cho người dùng tự do sáng tạo.
3. **Thanh thuộc tính bên phải (Right Inspector) chưa tối ưu diện tích:**
   - Khi chưa chọn đối tượng, hiển thị một khoảng trống lớn kèm dòng thông báo "Chưa chọn phần tử nào", lãng phí không gian thao tác.
   - Cần chia tab rõ ràng: `Thuộc tính` (Properties), `Đối tượng` (Objects Tree), `Lớp` (Layers).
4. **Canvas chưa đạt cảm giác phần mềm đồ họa cao cấp:**
   - Lưới tọa độ màu sắc chưa đa dạng (thiếu lựa chọn lưới kỹ thuật milimet, lưới chấm, plain canvas).
   - Tỷ lệ hiển thị của mô hình 3D trong viewport cần được căn chỉnh tự động (Fit View).
5. **Thiếu thanh tùy chọn ngữ cảnh (Contextual Tool Options):**
   - Khi chọn một công cụ (như Pen hay Bézier), các tùy chọn như độ dày nét, màu sắc, loại node bị phân tán rải rác ở Inspector hoặc toolbar thay vì hiển thị ngay một thanh ngữ cảnh tinh gọn phía trên Canvas.

---

## 3. Ma Trận So Sánh Hiện Trạng & Mục Tiêu Chuẩn

| Tiêu chí | Hiện trạng (Prototype Feel) | Mục tiêu mới (Real Software) |
| :--- | :--- | :--- |
| **Bản dựng ban đầu** | Nạp cứng bài toán hình chóp $S.ABCD$ | Mặc định là tài liệu trống (Blank Canvas); có menu bài mẫu riêng |
| **Thanh Menu Desktop** | Viết lẫn lộn `Tệp (File)`, `Chỉnh sửa (Edit)` | Chuẩn tiếng Việt tự nhiên: `Tệp`, `Chỉnh sửa`, `Hiển thị`, `Vẽ`, `Hình học`, `Không gian 3D` |
| **Tùy chọn công cụ** | Nằm lẫn trong Inspector hoặc ẩn | **Contextual Tool Options Bar** tự động đổi theo công cụ đang chọn |
| **Inspector bên phải** | Trống trải khi chưa chọn đối tượng | 3 Tab chuẩn mực (`Thuộc tính`, `Đối tượng`, `Lớp`), đồng bộ 2 chiều |
| **Trang chủ** | Card tĩnh quảng cáo chung chung | Hero công nghệ cao tích hợp **Interactive Live Mini-Canvas** |
| **Nền Canvas** | Một kiểu lưới cố định | 4 chế độ: Lưới kỹ thuật (Technical), Lưới chấm (Dotted), Trắng sạch (Plain), Tối kỹ thuật (Dark) |

