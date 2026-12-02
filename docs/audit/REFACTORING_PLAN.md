# CH EDTECH – REFACTORING & PRODUCTION ENGINEERING PLAN (KẾ HOẠCH HÀNH ĐỘNG TỔNG THỂ)

**Dự án:** CH EdTech  
**Tài liệu:** Kế hoạch tái cấu trúc hệ thống và lộ trình triển khai chi tiết  
**Ngày lập:** 07/11/2026  
**Trạng thái:** Sẵn sàng thực thi (Ready for Execution)  
**Tiêu chuẩn chất lượng:** GeoGebra / Desmos Precision Standard – Enterprise Architecture – Zero-Mock Principle  

---

## I. MỤC TIÊU VÀ NGUYÊN TẮC HÀNH ĐỘNG

### 1.1. Mục tiêu cốt lõi
1. **Nâng tầm Mathematical Workspace:** Chuyển đổi từ các canvas độc lập thành một Hệ sinh thái Toán học Tương tác Thống nhất (Unified Mathematical Workspace) 7 chế độ với độ chính xác cao.
2. **Cơ chế phụ thuộc hình học chuẩn (DAG):** Xây dựng Directed Acyclic Graph cho mọi đối tượng hình học và giải tích, đảm bảo tính toán phản ứng tức thời (reactive evaluation) khi kéo thả.
3. **Loại bỏ hoàn toàn giả lập (Zero-Mock):** Mọi công cụ phải có thuật toán toán học thực; mọi API kết nối cơ sở dữ liệu thực PostgreSQL 16 + pgvector và MinIO; loại bỏ các card/badge dư thừa.
4. **Studio-Grade UI/UX:** Tối ưu mật độ thông tin, loại bỏ khoảng trắng lãng phí, trang bị bảng công cụ Flyout phân nhóm khoa học, hỗ trợ chuyển đổi Dark/Light mode chuẩn giáo dục.
5. **AI Toán học có công cụ kiểm chứng:** Tích hợp AI Agent sử dụng công cụ từ `@ch-edtech/geometry-core` để chứng minh và giải bài, không bịa đặt dữ liệu (hallucination).

### 1.2. Phân loại Module Hệ thống

| Phân loại | Module / Thành phần | Quyết định kỹ thuật |
| :--- | :--- | :--- |
| **GIỮ NGUYÊN (Preserve)** | Core Infrastructure Docker (Postgres, MinIO, Prometheus, Grafana, Loki) | Giữ nguyên cấu hình, duy trì cổng ổn định (5434, 9000, 9090, 3000, 3100). |
| **GIỮ NGUYÊN (Preserve)** | Spring Boot 3.3.5 Base, Flyway V1/V2/V3 migrations | Giữ nguyên kiến trúc Modular Monolith và schema CSDL đã chạy thành công. |
| **GIỮ NGUYÊN (Preserve)** | `packages/geometry-core` 11 Unit Tests đã Pass (Vector, Point, Line, Circle, Arc, Shoelace, Calculus) | Giữ nguyên làm nền tảng toán học cơ sở. |
| **CẢI TIẾN (Refactor)** | `AdvancedWorkspace.tsx` và thanh công cụ | Tái cấu trúc thành Flyout Groups (Điểm, Đường, Tròn, Đa giác, Phép biến hình, Đo lường), thêm Dark/Light toggle. |
| **CẢI TIẾN (Refactor)** | `TeacherDashboard.tsx` & `StudentDashboard.tsx` | Xóa bỏ card rỗng vô bổ, chuyển sang dạng Studio Data Table chuyên nghiệp (quản lý lớp, học sinh, bài tập). |
| **CẢI TIẾN (Refactor)** | State Management Canvas (`GeometryCanvas2D`, `GraphingCanvas2D`, v.v.) | Xóa bỏ `useState` phân mảnh; tích hợp `workspaceStore.ts` (Zustand) và `DependencyGraph`. |
| **CẢI TIẾN (Refactor)** | `GeometryCanvas3D.tsx` / `GeometryWorkspace.tsx` | Bổ sung công cụ dựng mặt cắt thiết diện (cross-section) và đo góc không gian thực thụ. |
| **XÂY MỚI (New)** | `DependencyGraph.ts` trong `@ch-edtech/geometry-core` | DAG quản lý quan hệ cha-con, topological sorting, dirty flag propagation. |
| **XÂY MỚI (New)** | `com.chedtech.api.modules.ai` (Backend AI Agent) | Xây dựng `AiMathService`, `AiMathController` kết nối mô hình ngôn ngữ và công cụ giải toán. |
| **XÂY MỚI (New)** | Real-time WebSocket Collaboration Client-Server | Hoàn thiện luồng gửi/nhận nét vẽ và thao tác hình học thời gian thực giữa Giáo viên và Học sinh qua STOMP. |

---

## II. LỘ TRÌNH 9 GIAI ĐOẠN CHI TIẾT (PHASED ROADMAP)

### Giai đoạn 1: Chuẩn hóa Hệ thống Thiết kế và Vỏ Workspace (Design System & Workspace Shell)
- **Mục tiêu:** Nâng cấp trải nghiệm giao diện người dùng đạt tiêu chuẩn Studio công cụ cao cấp (Figma/Linear/Desmos style).
- **Hạng mục công việc:**
  1. **Theme Engine:** Bổ sung CSS variables cho Dark Mode và Light Mode hoàn chỉnh (`bg-studio-dark`, `bg-studio-paper`, `text-primary`, `border-subtle`).
  2. **Flyout Toolbar trong `AdvancedWorkspace`:**
     - Thay thế thanh 20+ nút rời rạc bằng 7 nhóm công cụ xếp dọc có menu con flyout:
       - *Nhóm 1 (Con trỏ & Thao tác):* Chọn/Kéo (Move), Xóa (Delete), Ẩn/Hiện (Inspect).
       - *Nhóm 2 (Điểm):* Điểm tự do, Trung điểm, Điểm trên đối tượng, Giao điểm tự động.
       - *Nhóm 3 (Đường thẳng):* Đoạn thẳng, Đường thẳng, Tia, Song song, Vuông góc, Phân giác, Tiếp tuyến.
       - *Nhóm 4 (Đường tròn & Conic):* Tròn qua tâm & điểm, Tròn qua 3 điểm, Cung tròn, Ellipse, Parabola, Hyperbola.
       - *Nhóm 5 (Đa giác):* Tam giác, Tứ giác, Đa giác tự do, Đa giác đều n-cạnh.
       - *Nhóm 6 (Biến hình):* Đối xứng trục, Đối xứng tâm, Tịnh tiến theo vector, Vị tự tỉ số k, Quay quanh điểm.
       - *Nhóm 7 (Đo lường & Nhãn):* Đo khoảng cách/độ dài, Đo góc, Đo diện tích, Thước đo độ, Nhãn văn bản/LaTeX.
  3. **Refactoring Dashboard (Giáo viên & Học sinh):**
     - Loại bỏ các card thống kê giả rỗng chiếm diện tích.
     - Triển khai Data Table tinh gọn hiển thị danh sách lớp, sĩ số, mã tham gia, trạng thái bài tập, nút "Mở Workspace lớp học trực tiếp".
- **Quality Gate 1:**
  - Workspace có Dark/Light mode mượt mà, không bị chói hoặc sai tương phản.
  - Flyout menu mở/đóng chính xác, hiển thị phím tắt gợi ý và tooltip rõ ràng.
  - Dashboard có bố cục Studio mật độ cao, không còn khối trống thừa.

---

### Giai đoạn 2: Hệ thống Dựng hình 2D và Mô hình Phụ thuộc (DAG Dependency Graph)
- **Mục tiêu:** Mọi thực thể hình học 2D chuyển động mượt mà và tự động cập nhật đúng chuẩn toán học khi điểm gốc thay đổi.
- **Hạng mục công việc:**
  1. **Mô-đun `DependencyGraph.ts` (`packages/geometry-core`):**
     - Định nghĩa `MathematicalNode`: `id`, `type`, `dependencies: string[]`, `dependents: string[]`, `isDirty: boolean`, `evaluate()`.
     - Thuật toán Topological Sort kiểm tra chu trình (Cycle detection) và xác định thứ tự cập nhật.
     - Cơ chế Dirty-Flag Propagation: Khi điểm cha di chuyển, chỉ đánh dấu và tính toán lại các nút phụ thuộc.
  2. **Tích hợp `workspaceStore.ts` (Zustand) tại Frontend:**
     - Lưu trữ trạng thái hình học toàn cục: `points`, `lines`, `circles`, `arcs`, `polygons`, `measurements`.
  3. **Nâng cấp `GeometryCanvas2D`:**
     - Thay thế logic `recalculateDependencies` cục bộ bằng `DependencyGraph`.
     - Hỗ trợ công cụ Giao điểm tự động (Intersection Solver: Line-Line, Line-Circle, Circle-Circle).
     - Hỗ trợ Tiếp tuyến từ 1 điểm ngoài đến đường tròn, Tiếp tuyến chung 2 đường tròn.
     - Hỗ trợ Đường phân giác trong/ngoài của góc tạo bởi 3 điểm.
- **Quality Gate 2:**
  - Tạo tam giác $ABC$, đường tròn ngoại tiếp qua 3 điểm, đường cao $AH$, trực tâm $H$. Kéo đỉnh $A$, trực tâm $H$ và tâm đường tròn ngoại tiếp tự động dịch chuyển trơn tru theo 60 FPS.
  - Kiểm thử unit test của `DependencyGraph` đạt 100% pass với cấu trúc phụ thuộc phức tạp 5 tầng.

---

### Giai đoạn 3: Hệ thống Đồ thị 2D & Tính toán Giải tích Chuyên sâu (Calculus & Graphing Engine)
- **Mục tiêu:** Khả năng vẽ đồ thị toán học tương đương Desmos với công cụ giải tích mạnh mẽ.
- **Hạng mục công việc:**
  1. **Mở rộng Đồ thị 2D:**
     - Đồ thị hàm nhiều quy tắc (Piecewise functions).
     - Đường cong tham số $x = x(t), y = y(t)$ với $t \in [t_{min}, t_{max}]$.
     - Đường cong tọa độ cực $r = f(\theta)$ với $\theta \in [0, 2\pi]$.
     - Miền nghiệm bất phương trình (Inequality shading): $y \ge f(x)$, $y < g(x)$.
  2. **Công cụ Giải tích Tương tác:**
     - Bổ sung điểm cực trị (Local Max/Min) và điểm uốn (Inflection points) hiển thị tự động trên đồ thị với nhãn tọa độ chính xác.
     - Thanh trượt tiếp tuyến động: Di chuột trên đồ thị hiển thị đường tiếp tuyến $y - y_0 = f'(x_0)(x - x_0)$ và hệ số góc $k = f'(x_0)$.
     - Tích phân xác định trực quan: Kéo chọn 2 cận $a$ và $b$, diện tích hình phẳng giới hạn bởi đồ thị và trục hoành được tô màu với giá trị tính bằng Simpson's 1/3 rule.
  3. **Bảng giá trị hàm số (Table of Values):**
     - Cho phép nhập bước nhảy $\Delta x$, sinh bảng giá trị $x$ và $f(x)$ tức thì, có thể click vào điểm trên bảng để định vị trên đồ thị.
- **Quality Gate 3:**
  - Vẽ hàm đa thức bậc 3 $f(x) = x^3 - 3x + 1$, hiển thị đúng 2 cực trị $(-1, 3)$ và $(1, -1)$, tiếp tuyến tại điểm $x=0$, tích phân từ $-1$ đến $1$ bằng $2.0000$.
  - Tốc độ render đồ thị đạt 60 FPS khi phóng to, thu nhỏ và kéo trục tọa độ.

---

### Giai đoạn 4: Hệ thống Hình học 3D & Đồ thị Không gian (3D Geometry & Spatial Analysis)
- **Mục tiêu:** Môi trường 3D phục vụ đắc lực cho hình học không gian THPT và đồ thị hàm 2 biến.
- **Hạng mục công việc:**
  1. **Công cụ Dựng Thiết diện Không gian (Cross-Section Slicing):**
     - Cho phép chọn một khối đa diện (Chóp tứ giác, Lăng trụ, Hộp chữ nhật) và chọn 3 điểm tự do trên các cạnh để xác định mặt phẳng cắt $(\alpha)$.
     - Thuật toán tìm giao tuyến giữa mặt phẳng $(\alpha)$ với các mặt của khối đa diện để tạo thành đa giác thiết diện nổi bật với màu sắc tương phản.
  2. **Đo Góc và Khoảng cách Không gian:**
     - Tính và hiển thị trực quan góc giữa 2 đường thẳng chéo nhau.
     - Tính và hiển thị trực quan góc giữa đường thẳng và mặt phẳng.
     - Tính góc phẳng nhị diện giữa hai mặt phẳng kề nhau.
     - Hiển thị đoạn vuông góc chung giữa hai đường thẳng chéo nhau.
  3. **Đồ thị Mặt cong 3D:**
     - Cho phép nhập biểu thức $z = f(x, y)$ tổng quát (ví dụ: $z = \sin(x)\cos(y)$, $z = x^2 - y^2$, $z = \frac{1}{1+x^2+y^2}$).
     - Render khung dây (wireframe) và bề mặt tô màu gradient theo cao độ $z$ mượt mà.
- **Quality Gate 4:**
  - Khối chóp $S.ABCD$, mặt phẳng qua $M, N, P$ trên 3 cạnh bên cắt chóp tạo thiết diện chuẩn xác, tô màu trong suốt nhìn thấy được các nét đứt bên trong.
  - Thao tác xoay OrbitControls mượt mà, không bị rung lắc.

---

### Giai đoạn 5: Đại số, Biến số và Đồng bộ Liên Chế độ (Cross-Mode Unified State)
- **Mục tiêu:** Mối liên kết 2 chiều giữa Đại số (Algebra) và Hình học/Đồ thị (Geometry & Graphing).
- **Hạng mục công việc:**
  1. **Biến số Toàn cục (Global Parameters):**
     - Tạo slider tham số $m, k, a, b$ trong bảng Algebra, biến này lập tức có hiệu lực trong hàm số $y = x^2 + mx + 1$ ở Graphing 2D và bán kính đường tròn ở Geometry 2D.
  2. **Chia sẻ Đối tượng:**
     - Một điểm $A(x_A, y_A)$ tạo trong Geometry 2D xuất hiện trong danh sách đối tượng của Algebra để thực hiện phép tính vector.
     - Đáy đa giác tạo trong Geometry 2D có thể chuyển giao sang Geometry 3D làm đáy khối lăng trụ.
  3. **Export / Import Đa định dạng:**
     - Lưu toàn bộ workspace thành file định dạng `.chmath` (JSON schema chuẩn).
     - Export ảnh vector SVG độ nét cao cho tài liệu in ấn và PNG nền trong suốt.
- **Quality Gate 5:**
  - Thay đổi giá trị tham số $m$ trên slider Algebra làm đồ thị hàm số và các điểm cực trị dịch chuyển tức thời theo thời gian thực.
  - Lưu file `.chmath` và mở lại trên trình duyệt khác khôi phục 100% đối tượng và cây phụ thuộc.

---

### Giai đoạn 6: Backend, API, Database & Quản lý Lớp học Thực tế
- **Mục tiêu:** Cung cấp hạ tầng backend vững chắc, loại bỏ hoàn toàn mock data cho các nghiệp vụ lớp học.
- **Hạng mục công việc:**
  1. **Nâng cấp Service & Controller:**
     - Hoàn thiện nghiệp vụ tạo bài giảng (Lesson plan) gắn kèm file cấu hình hình học `.chmath`.
     - Quản lý giao bài tập hình học và học sinh nộp bài giải với ảnh chụp hoặc dữ liệu workspace.
  2. **Bảo mật IDOR & Role-Based Access Control:**
     - Rà soát toàn bộ các endpoint `@PreAuthorize` đảm bảo học sinh không thể sửa xóa tài nguyên của giáo viên hoặc học sinh khác.
  3. **Real-time Collaboration STOMP WebSocket:**
     - Hoàn thiện kênh WebSocket `/topic/classroom/{classCode}` đồng bộ các hành động vẽ (vẽ nét, thêm điểm, di chuyển điểm) giữa giáo viên và học sinh đang online.
- **Quality Gate 6:**
  - Giáo viên tạo phòng học, học sinh nhập mã lớp tham gia, giáo viên vẽ trên canvas thì màn hình học sinh cập nhật trong vòng dưới 100ms.
  - Kiểm thử tự động API bằng `mvn test` pass 100%.

---

### Giai đoạn 7: Tích hợp AI Agent Toán học Chuyên sâu (`apps/api`)
- **Mục tiêu:** Trợ lý AI giải toán hình học có khả năng gọi công cụ và kiểm chứng toán học.
- **Hạng mục công việc:**
  1. **Xây dựng module `com.chedtech.api.modules.ai`:**
     - `AiMathService`: Phân tích đề bài toán tiếng Việt, trích xuất giả thiết (các điểm, đường thẳng, tính chất vuông góc, song song).
     - `GeometryToolExecutor`: Bộ công cụ Java ánh xạ các thao tác hình học (dựng điểm, kẻ đường trung trực, tính bán kính, tính diện tích) để kiểm tra tính đúng đắn trước khi trả lời.
  2. **Endpoint `POST /api/ai/solve` & `POST /api/ai/verify`:**
     - Nhận bài toán toán học hoặc ảnh đề bài (OCR).
     - Trả về lời giải từng bước có kèm mã cấu hình hình học JSON để người dùng bấm "Áp dụng vào bảng vẽ" (Apply to Canvas).
  3. **AI Assistant Drawer tại Frontend:**
     - Giao diện chat thông minh nằm ngay trong `AdvancedWorkspace`.
     - Cho phép học sinh hỏi: *"Hãy dựng giúp em đường tròn ngoại tiếp tam giác này"* -> AI trả về hành động và tự động vẽ lên canvas.
- **Quality Gate 7:**
  - AI giải đúng bài toán tìm góc/khoảng cách, sinh dữ liệu vẽ trực tiếp lên `GeometryCanvas2D` hoặc `GeometryCanvas3D` mà không gây lỗi tọa độ.

---

### Giai đoạn 8: Kiểm thử Toàn diện và Tối ưu Hóa Hiệu năng
- **Mục tiêu:** Đảm bảo hệ thống vận hành trơn tru trên mọi máy tính học sinh và máy chủ.
- **Hạng mục công việc:**
  1. **Canvas Performance Benchmark:**
     - Đạt 60 FPS khi render đồng thời 100 điểm, 50 đường thẳng và 20 đường cong chuyển động.
     - Áp dụng `requestAnimationFrame` và kỹ thuật Dirty Bounding Box tránh vẽ lại toàn bộ canvas khi không cần thiết.
  2. **Tối ưu Bundle Frontend:**
     - Code-splitting các thư viện 3D lớn (`three`, `@react-three/fiber`, `@react-three/drei`) bằng Dynamic Import (`React.lazy`).
     - Đảm bảo thời gian tải trang ban đầu dưới 1.5 giây.
  3. **Unit Tests & Integration Tests:**
     - Tăng độ phủ kiểm thử của `geometry-core` lên trên 25 test cases bao gồm cả conics và 3D intersection.
- **Quality Gate 8:**
  - `npm run test` và `mvn test` vượt qua 100%.
  - `npm run build` không có cảnh báo nghiêm trọng, bundle size chunk chính < 500KB gzipped.

---

### Giai đoạn 9: Triển khai, Bảo mật và Hoàn thiện Tài liệu
- **Mục tiêu:** Sẵn sàng đưa vào sử dụng thực tế với tài liệu kỹ thuật hoàn chỉnh.
- **Hạng mục công việc:**
  1. **Kiểm tra An ninh Toàn diện (Vibe-Check Security Audit):**
     - Quét bảo mật CSP headers, X-Frame-Options DENY, HttpOnly cookies, CORS whitelist.
     - Đảm bảo 0 file `.env` lộ bí mật, 0 API key hardcoded.
  2. **Cập nhật Tài liệu Kỹ thuật:**
     - Cập nhật toàn bộ `README.md`, `ARCHITECTURE.md`, `USER_GUIDE.md` và các ADR mới trong `docs/adr/`.
- **Quality Gate 9:**
  - Báo cáo Vibe-check đạt điểm A (0 Critical, 0 High vulnerability).
  - Toàn bộ container Docker khởi động `docker-compose up` sạch sẽ trong 1 lệnh.

---

## III. THỰC THI NGAY: BẮT ĐẦU VỚI GIAI ĐOẠN 1 & GIAI ĐOẠN 2

Kế hoạch bắt đầu thực thi ngay lập tức theo trình tự:
1. **Thực hiện Giai đoạn 1:** Nâng cấp Design System, thanh công cụ Flyout phân nhóm trong `AdvancedWorkspace.tsx`, bổ sung Dark/Light mode theme switcher, và refactor Dashboard giáo viên/học sinh thành dạng Studio Data Table.
2. **Thực hiện Giai đoạn 2:** Triển khai `DependencyGraph.ts` trong `packages/geometry-core`, viết test tự động và tích hợp vào `GeometryCanvas2D.tsx`.

