# CH EdTech — Kế Hoạch Tái Thiết Kế & Nâng Cấp Toàn Diện (Redesign Plan)

**Mục tiêu:** Xóa bỏ hoàn toàn cảm giác website nguyên mẫu (prototype), kiến tạo ứng dụng phần mềm toán học chuyên nghiệp (Professional Mathematical Application).

---

## 1. Kiến Trúc Khung Ứng Dụng Mới (Application Shell Architecture)

```
+-----------------------------------------------------------------------------------------------------+
| 1. MAIN MENU BAR (28px) [Tệp | Chỉnh sửa | Hiển thị | Vẽ | Hình học | Không gian 3D | Đồ thị | ...]      |
+-----------------------------------------------------------------------------------------------------+
| 2. APPLICATION HEADER (44px)                                                                        |
|    [Logo CH EdTech] [Tên tài liệu inline edit] [Đã lưu ✓] [Undo/Redo] [Mode Switcher] [⌘K] [Theme] [Auth]|
+-----------------------------------------------------------------------------------------------------+
| 3. CONTEXTUAL TOOL OPTIONS BAR (36px - Tự động thay đổi tùy chọn theo công cụ đang chọn)            |
|    [Màu nét] [Độ dày slider] [Độ mờ] [Loại node: Góc/Mượt/Đối xứng] [Chế độ lưới: Kỹ thuật/Chấm]     |
+-------+-------------------------------------------------------------------------------+-------------+
| 4.    |                                                                               | 6.          |
| LEFT  |                             5. CENTRAL WORKSPACE                              | RIGHT       |
| TOOL  |                  (Canvas Trắng / Lưới Kỹ Thuật / Three.js 3D)                 | INSPECTOR   |
| RAIL  |                 Chiếm 85%+ diện tích màn hình, không bị che khuất             | (280px)     |
| (48px)|                                                                               | [Thuộc tính]|
|       |                                                                               | [Đối tượng] |
|       |                                                                               | [Lớp Layer] |
+-------+-------------------------------------------------------------------------------+-------------+
| 7. BOTTOM STATUS BAR (28px) [Tọa độ World X, Y | Công cụ hiện tại & Hướng dẫn | Snap | Zoom %]       |
+-----------------------------------------------------------------------------------------------------+
```

---

## 2. Kế hoạch chi tiết 5 Bước Thực Thi

### Bước 1: Chuẩn hóa Desktop Application Shell
- **Thanh Menu Chính (DesktopMenuBar):** Chuẩn hóa nhãn tiếng Việt trong sáng (`Tệp`, `Chỉnh sửa`, `Hiển thị`, `Vẽ`, `Hình học`, `Không gian 3D`, `Đồ thị`, `Đại số`, `Cửa sổ`, `Trợ giúp`).
- **Thanh Header Ứng Dụng (Application Header):** Chiều cao tinh gọn 44px, hiển thị logo, tên tài liệu cho phép sửa trực tiếp, trạng thái lưu, nút hoàn tác/làm lại và các chế độ chính.
- **Thanh Tùy Chọn Ngữ Cảnh (ContextualToolOptions):** Chiều cao 36px, hiển thị tức thì các thông số của công cụ đang kích hoạt.

### Bước 2: Tái cấu trúc Left Tool Rail & Flyout Drawers
- Tách biệt rõ ràng 7 nhóm:
  1. *Lựa chọn (Selection):* Chọn đối tượng (`V`), Chọn điểm nút / Direct Select (`A`), Chọn vùng Lasso.
  2. *Vẽ tự do (Drawing):* Bút vẽ (`P`), Bút chì, Cọ vẽ (`B`), Bút nhớ (`H`), Tẩy (`E`).
  3. *Đường cong (Paths):* Bézier pen (`G`), Polyline, Arc.
  4. *Hình học cơ bản (Shapes):* Chữ nhật (`R`), Tròn (`C`), Elip, Đa giác đều, Đoạn thẳng.
  5. *Dựng hình chính xác (Geometry):* Điểm, Đoạn thẳng, Đường tròn, Trung điểm, Vuông góc, Song song.
  6. *Mô hình 3D (3D Modeling):* Extrude từ sketch, Chọn mặt phẳng ($XY, XZ, YZ$), Khối đa diện.
  7. *Đo đạc (Measure):* Thước đo khoảng cách, Thước đo góc, Diện tích.

### Bước 3: Nâng cấp Central Canvas & Nền Kỹ Thuật
- Thiết lập tài liệu ban đầu là **Trang Trắng Hoàn Toàn (Blank Canvas)**, xóa bỏ tình trạng ép nạp bài toán mẫu hình chóp.
- Hỗ trợ 4 chế độ nền Canvas:
  - `technical`: Lưới milimet kỹ thuật cao cấp.
  - `dotted`: Lưới chấm tối giản.
  - `plain`: Trắng sạch phẳng.
  - `dark`: Nền tối chuẩn CAD.
- Hỗ trợ phím tắt và thao tác chuột chuẩn máy tính:
  - `Space + Drag` hoặc Chuột phải: Pan vùng nhìn.
  - Cuộn chuột: Phóng to/thu nhỏ tập trung tại vị trí con trỏ (Zoom centered on cursor).
  - `Ctrl + 0`: Đặt lại tỷ lệ 100% và đưa hình vào giữa khung (Fit View).

### Bước 4: Tối ưu Right Inspector (3 Tab Thông Minh)
- **Tab 1 — Thuộc tính:** Cập nhật theo đối tượng được chọn. Khi chưa chọn, hiển thị bảng thiết lập nét vẽ mặc định và thống kê kích thước canvas nhỏ gọn.
- **Tab 2 — Đối tượng:** Cây đối tượng phân cấp, có nút khóa, ẩn/hiện, xóa. Đồng bộ 2 chiều với thao tác trên Canvas.
- **Tab 3 — Lớp (Layers):** Quản lý layer theo chuẩn Photoshop / Illustrator / CAD.

### Bước 5: Thiết kế lại Trang Chủ (Landing Page) Đẳng Cấp Công Nghệ
- Xóa bỏ các card thông tin quảng cáo cứng nhắc.
- Tích hợp **Interactive Mini-Canvas Playground** ngay tại Hero Section: Khách truy cập có thể tương tác trực tiếp với các công cụ hình học trước khi vào ứng dụng.
- Phân định rõ 4 cột trụ công nghệ toán học chuyên sâu.
- Nút hành động trực tiếp dẫn vào Workspace với tài liệu mới.

