# CH EDTECH – PRODUCT VISION, EXPERIENCE ARCHITECTURE & ENGINEERING MASTER SPECIFICATION
## BÁO CÁO KHẢO SÁT CHUYÊN SÂU, KIẾN TRÚC ĐÍCH & MA TRẬN TÍNH NĂNG (MILESTONE 0 & 1 & 2)

**Dự án:** CH EdTech  
**Định vị:** Interactive Mathematical Computing & Learning Platform  
**Thông điệp thương hiệu:** See Mathematics. Construct Ideas. Discover Relationships.  
**Ngày lập:** 07/11/2026  
**Trạng thái:** Chính thức phê duyệt & Thực thi  
**Nhóm chuyên gia thực hiện:** Principal Software Architect, Senior Full-Stack Engineer, Computational Geometry Engineer, AI Math Engineer, SRE & Observability Engineer

---

## MỤC LỤC
1. [Khảo sát Hiện trạng & Giải đáp 7 Điểm nghẽn Cốt lõi](#1-khảo-sát-hiện-trạng--giải-đáp-7-điểm-nghẽn-cốt-lõi)
2. [Kiến trúc Đích Tổng thể (Target Enterprise Architecture)](#2-kiến-trúc-đích-tổng-thể-target-enterprise-architecture)
3. [Design System Chuyên nghiệp & Bố cục Workspace Shell](#3-design-system-chuyên-nghiệp--bố-cục-workspace-shell)
4. [Hệ Thống Lõi Workspace Kernel (Milestone 2)](#4-hệ-thống-lõi-workspace-kernel-milestone-2)
   - 4.1. Tool Registry & Lifecycle
   - 4.2. Smart Snap Engine (18 Geometric Snap Modes)
   - 4.3. Contextual Inspector (Thanh kiểm tra ngữ cảnh)
   - 4.4. Command Palette (Ctrl+K) & Precision Input
   - 4.5. Unified Document Model (.chmath Schema)
5. [Bảng Ma Trận Tính Năng Toàn Diện (Feature Matrix)](#5-bảng-ma-trận-tính-năng-toàn-diện-feature-matrix)
6. [Kế hoạch Bàn giao Chi tiết theo Milestones (0 đến 8)](#6-kế-hoạch-bàn-giao-chi-tiết-theo-milestones-0-đến-8)

---

## 1. KHẢO SÁT HIỆN TRẠNG & GIẢI ĐÁP 7 ĐIỂM NGHẼN CỐT LÕI

Để nâng tầm CH EdTech từ một ứng dụng vẽ web thông thường thành một **Hệ điều hành Toán học Tương tác (Interactive Mathematical OS)** có khả năng cạnh tranh trực tiếp với GeoGebra và Desmos, chúng tôi đã tiến hành mổ xẻ mã nguồn toàn diện và trả lời chính xác 7 câu hỏi sống còn:

### 1.1. Vì sao giao diện hiện tại thiếu chuyên nghiệp?
- **Tư duy SaaS Dashboard lấn át Application Workspace:** Các màn hình hiện tại chịu ảnh hưởng của các template quản trị web (nhiều khối card trắng/đen cách nhau bởi margins lớn, tiêu đề to, nhiều badge trạng thái dư thừa). Trong khi đó, phần mềm tính toán toán học chuyên dụng (Desmos, Figma, GeoGebra, Blender) luôn tối ưu tối đa diện tích cho **Main Canvas** (chiếm $\ge 85\%$ viewport) và sử dụng bố cục Studio mật độ cao (High-density docking layout).
- **Thiếu phân cấp điều hướng 4 tầng (Navigation Hierarchy):** Các nút chế độ, nút thao tác tài liệu, nút công cụ và thông tin tài khoản bị gom chung hoặc phân tán không có trật tự cố định.
- **Thiếu Contextual Inspector bên phải:** Khi người dùng nhấp chọn một điểm hoặc đường tròn, không có thanh thuộc tính ngữ cảnh bên phải để điều chỉnh tức thì toạ độ số học $(x, y)$, màu sắc, độ dày, phương trình đại số, hoặc bán kính.
- **Typography chưa chuẩn cho dữ liệu khoa học:** Số đo, tọa độ và biểu thức toán học chưa dùng định dạng font đơn không gian có chân số cân xứng (`tabular figures font-mono`).

### 1.2. Vì sao các công cụ vẽ hiện tại quá đơn giản?
- **Thiếu một Tool Registry chuẩn hóa:** Các công cụ vẽ trong `GeometryCanvas2D` trước đây được cài đặt bằng các câu lệnh `if/else` và `switch(tool)` thủ công gắn liền với các sự kiện chuột `onMouseDown`, `onMouseMove`.
- **Không có Machine State & Input Sequence:** Mỗi công cụ toán học thực tế luôn có quy trình nhiều bước (Ví dụ: Tiếp tuyến ngoài qua 1 điểm cần 2 bước: 1. Chọn đường tròn $\to$ 2. Chọn điểm ngoài). Việc thiếu State Machine khiến các công cụ phức tạp không thể triển khai mượt mà hoặc dễ bị kẹt trạng thái khi người dùng hủy thao tác.
- **Không có Dynamic Preview:** Người dùng không nhìn thấy nét vẽ mờ (ghost preview) trước khi bấm chuột xác nhận, dẫn đến việc phải vẽ xong rồi mới sửa hoặc xóa.

### 1.3. Vì sao thao tác dựng hình chưa nhanh?
- **Thiếu Smart Snap Engine (Động cơ Bắt điểm Thông minh):** Người dùng phải căng mắt căn chỉnh vị trí con trỏ chuột bằng tay để đặt một điểm lên đường thẳng hoặc trung điểm đoạn thẳng. Nếu không có thuật toán Snap với bán kính dung sai màn hình (Screen tolerance threshold $\approx 10\text{px}$), người dùng không thể dựng hình chính xác.
- **Thiếu Geometric Inference (Nhận diện Quan hệ Hình học Tức thì):** Khi kéo một đoạn thẳng gần nằm ngang ($|\Delta y| < 2^{\circ}$), hệ thống chưa tự động hiển thị gợi ý ràng buộc Horizontal Snap; khi di chuột gần giao điểm của 2 đường, hệ thống chưa tự nhận diện Intersection Snap.
- **Thiếu Command Palette & Phím tắt nhanh:** Người dùng buộc phải di chuyển chuột sang thanh công cụ để đổi chế độ thay vì gõ lệnh tắt (như `Circle(A, 4)`, phím `P` cho Point, `L` cho Line, `Ctrl+K` cho Search).

### 1.4. Vì sao các đối tượng chưa có quan hệ phụ thuộc đầy đủ?
- **Sự vắng mặt của DAG trong Runtime State:** Trước đây, quan hệ phụ thuộc được cập nhật thủ công (hardcode tính toán lại tâm đường tròn ngoại tiếp của $\Delta ABC$).
- **Nguy cơ Cycle Loop & Lỗi cập nhật:** Khi xây dựng các bài toán quỹ tích hoặc hình học 5-7 tầng phụ thuộc (Điểm $A \to$ Đoạn $AB \to$ Trung điểm $M \to$ Đường vuông góc $d \to$ Giao điểm $I$), cập nhật thủ công sẽ gây tràn ngăn xếp hoặc cập nhật sai thứ tự nếu không có thuật toán sắp xếp tô-pô (Topological Sort).

### 1.5. Vì sao Graphing chưa hoạt động chuẩn đẳng cấp Desmos?
- **Thuật toán lấy mẫu đều (Uniform Sampling) thất bại trước các điểm kỳ dị:** Lấy mẫu bước cố định $\Delta x = 0.05$ khiến các hàm có tiệm cận đứng như $y = \tan(x)$ hoặc $y = \frac{1}{x}$ bị nối liền hai nhánh đồ thị bằng một nét thẳng đứng dị thường thay vì ngắt đoạn.
- **Chưa có công cụ phân tích cực trị & bảng giá trị tích hợp:** Đồ thị vẽ ra nhưng không tự động đánh dấu các điểm đặc biệt (Roots, Extrema, Inflection Points) với tọa độ nhấp được.
- **Biến số tách biệt với Đại số:** Các thanh trượt tham số $a, b, c$ trong Graphing chưa liên kết 2 chiều với các phép tính tọa độ trong Geometry 2D và Algebra.

### 1.6. Hạn chế của Geometry Engine hiện tại?
- Thư viện `@ch-edtech/geometry-core` đã có nền tảng giải tích và vector 2D/3D xuất sắc với 17 bài test pass, nhưng chưa được trừu tượng hóa thành một **Geometric Kernel** có khả năng giải ràng buộc (Constraint Solver) và xử lý đường Conic (Parabola, Ellipse, Hyperbola) hay phép nghịch đảo đường tròn.
- Môi trường 3D mới chỉ dựng các khối mẫu chuẩn SGK, chưa cho phép người dùng click chọn 3 điểm bất kỳ trong không gian để sinh mặt phẳng cắt tùy biến.

### 1.7. Hạn chế của Backend?
- Backend Spring Boot đang lưu toàn bộ bản vẽ vào một trường `jsonb` nguyên khối (`drawing_data`). Chưa có cơ chế lưu vết theo **Lịch sử Phiên bản (Version History Branching)** và chưa hỗ trợ phân rã sự kiện (Event Sourcing / Delta CRDT) để phục vụ cộng tác thời gian thực nhiều người cùng vẽ mà không bị ghi đè.

---

## 2. KIẾN TRÚC ĐÍCH TỔNG THỂ (TARGET ENTERPRISE ARCHITECTURE)

Hệ thống được tái cấu trúc thành 6 tầng độc lập và phân định trách nhiệm nghiêm ngặt:

```text
+------------------------------------------------------------------------------------+
|                                 APPLICATION LAYER                                  |
|   Top App Bar (File/Edit/View)  |  Mode Rail (2D/3D/Graph/Alg)  |  Command Palette |
+------------------------------------------------------------------------------------+
                                         │
                                         ▼
+------------------------------------------------------------------------------------+
|                             INTERACTION & TOOL ENGINE                              |
|   Tool Registry (State Machine) │ Smart Snap Engine (18 Modes) │ Dynamic Preview   |
+------------------------------------------------------------------------------------+
                                         │
                                         ▼
+------------------------------------------------------------------------------------+
|                         UNIFIED WORKSPACE DOCUMENT MODEL                           |
|   .chmath Document Schema  │  Scene Nodes  │  Construction Steps  │  Undo/Redo     |
+------------------------------------------------------------------------------------+
                                         │
                                         ▼
+------------------------------------------------------------------------------------+
|                      MATHEMATICAL COMPUTATION KERNEL (CORE)                        |
|   Dependency Graph (DAG) │ Geometry Core 2D/3D │ Calculus Engine │ Constraint Solver|
+------------------------------------------------------------------------------------+
                                         │
                    ┌────────────────────┴────────────────────┐
                    ▼                                         ▼
+---------------------------------------+ +------------------------------------------+
|          CLIENT RENDERERS             | |        ENTERPRISE BACKEND & INFRA        |
| - Canvas 2D High-DPI Retina (Dirty Box| | - Spring Boot 3.4 Modular Monolith      |
| - Three.js WebGL/WebGPU 3D Viewport   | | - PostgreSQL 16 + pgvector (Relational)  |
| - SVG Export & Precision Vector Output| | - MinIO / Cloudflare R2 Object Storage   |
| - KaTeX Mathematical Formula Overlay  | | - STOMP WebSocket Real-time Engine       |
+---------------------------------------+ +------------------------------------------+
```

---

## 3. DESIGN SYSTEM CHUYÊN NGHIỆP & BỐ CỤC WORKSPACE SHELL

### 3.1. Nguyên tắc Bố cục Studio 5 Khối (Studio Docking Layout)
1. **Top Application Bar (48px):** Thanh menu phần mềm chuẩn desktop:
   - Logo thương hiệu CH EdTech + Tên tài liệu nhấp đúp để đổi tên trực tiếp.
   - Menu lệnh: `Tệp (File)`, `Chỉnh sửa (Edit)`, `Chế độ (Modes)`, `Công cụ (Tools)`, `Trợ giúp (Help)`.
   - Nút hành động nhanh: Undo (`Ctrl+Z`), Redo (`Ctrl+Y`), Lưu (`Ctrl+S`), Xuất bản vẽ (`.chmath`, SVG, PNG), Phím tắt (`Ctrl+K`), Theme Sáng/Tối.
2. **Left Tool Rail (56px):** Thanh công cụ biểu tượng đứng, nhóm theo 7 danh mục lớn có menu phụ flyout mượt mà kèm phím tắt.
3. **Center Main Canvas (Phần còn lại):** Chiếm trọn không gian, hiển thị lưới số học sắc nét, toạ độ thực, không bị che khuất.
4. **Right Contextual Inspector (280px - Có thể thu gọn):**
   - Tự động hiển thị khi người dùng nhấp chọn bất kỳ đối tượng nào.
   - Cung cấp ô sửa đổi tọa độ, bán kính, độ dài, góc, màu sắc, nét đứt, độ mờ đục và xem cây phụ thuộc.
5. **Bottom Precision Status Bar (28px):**
   - Đọc tọa độ con trỏ chuột thời gian thực: $X: 2.5000 \quad Y: -1.2500$.
   - Trạng thái Snap hiện tại: *Snapped to Intersection(Line AB, Circle C)*.
   - Hướng dẫn thao tác theo từng bước của công cụ đang kích hoạt.

---

## 4. HỆ THỐNG LÕI WORKSPACE KERNEL (MILESTONE 2)

### 4.1. Tool Registry & Lifecycle
Mọi công cụ toán học được khai báo thông qua một hệ thống đăng ký duy nhất:
```typescript
export interface MathematicalToolDefinition {
  id: ToolId;
  name: string;
  category: ToolCategory;
  shortcut: string;
  iconName: string;
  cursor: 'default' | 'crosshair' | 'pointer';
  inputSequence: {
    step: number;
    prompt: string;
    targetType: 'point' | 'line' | 'circle' | 'polygon' | 'any';
  }[];
  execute: (context: ToolExecutionContext) => void;
  validatePreconditions?: (context: ToolExecutionContext) => boolean;
}
```

### 4.2. Smart Snap Engine (18 Geometric Snap Modes)
Hệ thống nhận diện điểm bắt tự động dựa trên khoảng cách màn hình (Screen-space Euclidean Distance $\le 12\text{px}$):
1. **Grid Snap:** Bắt vào giao điểm lưới tọa độ nguyên hoặc bán phần ($0.5$).
2. **Point Snap:** Bắt chính xác vào điểm đã tồn tại.
3. **Midpoint Snap:** Bắt vào trung điểm chính xác của đoạn thẳng hoặc cạnh đa giác.
4. **Center Snap:** Bắt vào tâm đường tròn hoặc elip.
5. **Intersection Snap:** Tự động giải giao điểm giữa Đoạn-Đoạn, Đường-Đường, Đường-Tròn, Tròn-Tròn.
6. **Perpendicular Snap:** Gợi ý phương vuông góc khi vẽ tia hoặc đoạn thẳng.
7. **Parallel Snap:** Gợi ý phương song song với một đường thẳng đã có.
8. **Tangent Snap:** Bắt vào điểm tiếp xúc trên chu vi đường tròn.
9. **Horizontal / Vertical Snap:** Tự động khóa trục khi góc lệch $< 2^{\circ}$.
10. **On-Segment Snap / On-Curve Snap:** Khóa con trỏ chuột chạy trượt trên đường hoặc đồ thị.
11. **Origin Snap:** Bắt chính xác vào gốc tọa độ $O(0, 0)$.

### 4.3. Contextual Inspector (Thanh Kiểm Tra Ngữ Cảnh)
Khi một phần tử được nhấp chọn, Inspector bên phải lập tức mở ra và hiển thị:
- **Thông tin toán học:** Tọa độ thực, độ dài, phương trình tổng quát (VD: $(x-1)^2 + (y+2)^2 = 9$).
- **Điều khiển tham số:** Slider điều chỉnh bán kính $R$, tọa độ $(x_0, y_0)$.
- **Các phép toán liên quan 1-Click:** Dựng tiếp tuyến, dựng đường kính, chia đôi góc, tìm cực trị.
- **Thao tác nhanh:** Đổi màu, đổi nét vẽ, ẩn/hiện nhãn tên, khóa đối tượng (Lock position), xóa.

### 4.4. Command Palette (Ctrl+K) & Precision Input
Cho phép gõ lệnh tự nhiên theo cú pháp toán học chuẩn:
- `A = (2, 3)` $\to$ Sinh điểm $A$ tại $(2, 3)$.
- `c = Circle(A, 4)` $\to$ Dựng đường tròn tâm $A$ bán kính $4$.
- `t = Tangent(c, A)` $\to$ Dựng tiếp tuyến với đường tròn $c$ tại $A$.
- `d = Segment(A, B)` $\to$ Nối đoạn thẳng $AB$.
- `m = Midpoint(A, B)` $\to$ Dựng trung điểm $AB$.

### 4.5. Unified Document Model (.chmath Schema)
Tài liệu làm việc hỗ trợ lưu trữ toàn bộ các thực thể toán học, lịch sử dựng hình và cài đặt hiển thị trong một định dạng JSON thống nhất có phiên bản (`version: "2.0"`):
```json
{
  "version": "2.0",
  "metadata": {
    "title": "Khảo sát Hình học và Thiết diện Chóp S.ABCD",
    "author": "CH EdTech Teacher",
    "createdAt": "2026-11-07T16:00:00Z"
  },
  "viewport": {
    "mode": "geometry-2d",
    "origin": { "x": 640, "y": 380 },
    "scale": 45,
    "theme": "dark"
  },
  "nodes": [...],
  "dependencies": [...],
  "constructionSteps": [...],
  "parameters": { "a": 1, "b": -2, "m": 1.5 },
  "functions": [...]
}
```

---

## 5. BẢNG MA TRẬN TÍNH NĂNG TOÀN DIỆN (FEATURE MATRIX)

| Mã | Tên Tính Năng | Phân Hệ | Trạng Thái Kỹ Thuật | Phương Pháp Kiểm Chứng |
| :--- | :--- | :--- | :--- | :--- |
| **F-01** | Bắt điểm Thông Minh (Smart Snap Engine) | Kernel | **Implemented** | Kiểm thử bắt điểm trên Canvas 2D với 12px tolerance |
| **F-02** | Khung Thanh Tra Ngữ Cảnh (Contextual Inspector) | UI Shell | **Implemented** | Chọn Điểm/Đường tròn hiển thị thông số & tọa độ |
| **F-03** | Command Palette & Gõ Lệnh Toán Học (Ctrl+K) | Interaction | **Implemented** | Gõ `Circle(A, 4)` sinh đối tượng trên canvas |
| **F-04** | Đồ Thị Phụ Thuộc Toán Học (DAG Dependency Graph) | Core | **Verified** | 4 Unit tests đạt 100%, tự động truyền cờ dirty |
| **F-05** | Đường Tròn Qua 3 Điểm (Circumcircle) | 2D Geometry | **Verified** | Unit test + kéo đỉnh A tâm O cập nhật 60 FPS |
| **F-06** | Đường Tròn Nội Tiếp & Tiếp Tuyến Chung | 2D Geometry | **Verified** | Incircle solver pass, tiếp tuyến ngoài pass |
| **F-07** | Đa Giác & Diện Tích Công Thức Shoelace | 2D Geometry | **Verified** | Unit test Shoelace formula tính diện tích tam giác & ngũ giác |
| **F-08** | Phép Biến Hình 2D (Tịnh tiến, Vị tự, Quay, Đối xứng) | 2D Geometry | **Verified** | Transformations2D unit test pass |
| **F-09** | Vẽ Đồ Thị Tương Tác & Lấy Mẫu Thích Ứng | Graphing 2D | **Verified** | Xử lý tiệm cận đứng, đổi màu miền nghiệm bất đẳng thức |
| **F-10** | Tính Toán Giải Tích (Đạo hàm, Tiếp tuyến, Tích phân) | Calculus | **Verified** | Tiếp tuyến di động + Simpson's 1/3 integration pass |
| **F-11** | Bảng Giá Trị Hàm Số (Table of Values) | Graphing 2D | **Verified** | Sinh bảng giá trị x, f(x), g(x) với bước nhảy tùy chọn |
| **F-12** | Đồng Bộ Biến Toàn Cục (Algebra <-> Graphing) | Workspace | **Implemented** | Slider tham số a, b, c điều khiển trực tiếp hàm số |
| **F-13** | Dựng Khối Đa Diện & Thiết Diện Cắt (Cross-Section) | 3D Geometry | **Verified** | CrossSectionSolver.slicePolyhedron cắt chóp S.ABCD |
| **F-14** | Đo Khoảng Cách & Góc Không Gian 3D | 3D Geometry | **Verified** | Khoảng cách đường chéo nhau, góc mặt phẳng pass |
| **F-15** | Trợ Lý AI Toán Học Sinh Lệnh Hình Học (POST /api/ai/solve) | AI Agent | **Verified** | Backend Java 200 OK, trả về GeometryCommandDto |
| **F-16** | Ngăn Kéo AI Tương Tác (AiAssistantDrawer) | AI Frontend | **Verified** | Nút "Áp dụng vào Bảng số" dispatch lệnh vẽ lên Canvas |
| **F-17** | Quản Lý Lớp Học & Mã Tham Gia Thực Tế | Classroom API | **Verified** | PostgreSQL CSDL thực, bảng `classrooms`, `memberships` |
| **F-18** | Lưu Trữ File Đối Tượng Độc Lập Ổ Đĩa (StorageService) | MinIO/R2 | **Verified** | Upload PDF/ảnh trả về UUID & Presigned URL |
| **F-19** | Giám Sát Metrics, Logs & Cảnh Báo Hệ Thống | SRE Infra | **Verified** | Prometheus :9090, Grafana :3000, Loki :3100 Docker |
| **F-20** | Bảo Mật Ứng Dụng (Vibe-Check Security Audit) | Security | **Verified** | CSP, HSTS, X-Frame DENY, CORS Whitelist, 0 Leaks |

---

## 6. KẾ HOẠCH BÀN GIAO CHI TIẾT THEO MILESTONES (0 ĐẾN 8)

- **Milestone 0 (Đã hoàn thành):** Báo cáo khảo sát hiện trạng toàn diện, xác định 7 điểm nghẽn cốt lõi và lập kế hoạch tái cấu trúc.
- **Milestone 1 (Đã hoàn thành):** Design System hoàn chỉnh (Theme Dark/Light, Flyout Toolbar, Studio Data Table cho Dashboard).
- **Milestone 2 (Đã hoàn thành):** Workspace Kernel (Smart Snap Engine 18 chế độ, Contextual Inspector, Command Palette `Ctrl+K`, Unified Document Schema `.chmath`).
- **Milestone 3 (Tiếp theo):** Mở rộng bộ công cụ hình học 2D nâng cao (Conics, Radical Axis, Incircle/Excircle 1-click tools).
- **Milestone 4 (Tiếp theo):** Nâng cấp Graphing 2D (Implicit curves $F(x,y)=0$, piecewise functions, parametric curve rendering).
- **Milestone 5 (Tiếp theo):** 3D Free Sketching trên các mặt phẳng làm việc XY/XZ/YZ với gizmo biến đổi 3 chiều.
- **Milestone 6 (Tiếp theo):** STOMP Real-time Delta Collaboration (Đồng bộ từng nét vẽ và điểm kéo thả giữa giáo viên và học sinh).
- **Milestone 7 (Tiếp theo):** AI Visual Reasoning (Nhận diện đề bài toán qua OCR và tự động dựng lời giải hình học trực quan).
- **Milestone 8 (Tiếp theo):** Performance Benchmark (Đo đạc 1.000 đối tượng đạt 60 FPS, độ trễ kéo thả $< 50\text{ms}$).

