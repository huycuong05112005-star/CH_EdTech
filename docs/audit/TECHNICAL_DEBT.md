# CH EDTECH – DANH MỤC NỢ KỸ THUẬT (TECHNICAL DEBT)
**Thời điểm lập:** 2026-11-07  
**Phạm vi:** Toàn bộ hệ thống Frontend, Backend, Mathematical Engine, Database và DevOps

---

## 1. NỢ KIẾN TRÚC TOÁN HỌC & WORKSPACE (ƯU TIÊN CAO NHẤT)

| Mã nợ | Vấn đề kỹ thuật | Tác động tiêu cực | Giải pháp khắc phục mục tiêu |
|---|---|---|---|
| **TD-GEO-01** | Chưa có cấu trúc đồ thị phụ thuộc tổng quát (Directed Acyclic Graph - DAG) với thuật toán Topological Sort cho hình học 2D/3D. | Khi người dùng dựng các chuỗi phụ thuộc phức tạp (A, B $\to$ đoạn AB $\to$ trung điểm M $\to$ đường vuông góc $\to$ giao điểm với đường tròn), các điểm con có thể bị tính toán sai thứ tự hoặc mất liên kết. | Xây dựng class `DependencyGraph` trong `@ch-edtech/geometry-core` quản lý các quan hệ cha-con và cập nhật tuần tự theo thứ tự topo. |
| **TD-GEO-02** | State của các phân hệ Workspace đang bị phân mảnh trong `useState` của từng file Canvas. | Dữ liệu không được chia sẻ liền mạch giữa các chế độ (ví dụ: hàm số trong Đại số không hiển thị trong Đồ thị; điểm 2D không tái sử dụng được ở 3D). | Hợp nhất dữ liệu Workspace vào một Zustand Store duy nhất (`workspaceStore.ts`) với cấu trúc tài liệu toán học chuẩn (`MathematicalScene`). |
| **TD-GEO-03** | Thanh công cụ hình học 2D đang ở dạng danh sách nút phẳng (Flat Button List). | Khi mở rộng sang đầy đủ 30+ công cụ hình học (đường conic, phép biến hình, đo đạc, tiếp tuyến), thanh công cụ sẽ bị tràn và khó tìm kiếm. | Tái cấu trúc thành **Flyout Tool Groups** (Nhóm Điểm, Nhóm Đường, Nhóm Đường tròn, Nhóm Đa giác, Nhóm Phép biến hình, Nhóm Đo đạc) giống GeoGebra/Figma/CAD. |
| **TD-GEO-04** | Chưa có bộ giải giao điểm tự động (Auto-Intersection Solver) khi người dùng nhấp chuột vào giao điểm giữa 2 đối tượng trên màn hình. | Học sinh không thể nhấp vào giao điểm giữa 2 đường thẳng hoặc giữa đường thẳng và đường tròn để sinh ra một điểm phụ thuộc. | Tích hợp thuật toán dò tìm đối tượng gần nhất (Snapping & Raycasting) kết hợp hàm `intersectWithLine` / `intersectWithCircle` đã có trong Core. |

---

## 2. NỢ THIẾT KẾ GIAO DIỆN & TRẢI NGHIỆM NGƯỜI DÙNG (UI/UX)

| Mã nợ | Vấn đề kỹ thuật | Tác động tiêu cực | Giải pháp khắc phục mục tiêu |
|---|---|---|---|
| **TD-UI-01** | Bố cục trang `TeacherDashboard` và `StudentDashboard` lạm dụng Card nổi với nhiều khoảng trắng thừa. | Trông giống bảng quản trị thông thường thay vì một phần mềm năng suất giáo dục chuyên nghiệp (như Linear, Notion, Classroom). | Tái thiết kế bố cục theo phong cách Studio: chia khu vực quản lý lớp, bài giảng, bài tập rõ ràng với giao diện Data Table tinh gọn. |
| **TD-UI-02** | Chưa hỗ trợ giao diện sáng (Light Mode). | Giáo viên gặp khó khăn khi kết nối máy chiếu tại các phòng học có ánh sáng mạnh; học sinh không thể xuất tài liệu nền trắng để in ấn. | Bổ sung Theme Switcher (Dark/Light Mode) với các biến màu CSS semantic của Tailwind. |
| **TD-UI-03** | Menu điều hướng trên Navbar chưa phân định ngữ cảnh làm việc. | Khi ở trong Workspace, thanh menu phía trên chiếm diện tích không gian thao tác vẽ. | Tách rõ Workspace Shell toàn màn hình với App Header tinh gọn, cho phép ẩn/hiện các thanh công cụ khi cần không gian vẽ tối đa. |

---

## 3. NỢ BACKEND & HỆ THỐNG DỮ LIỆU

| Mã nợ | Vấn đề kỹ thuật | Tác động tiêu cực | Giải pháp khắc phục mục tiêu |
|---|---|---|---|
| **TD-BE-01** | Module `com.chedtech.api.modules.ai` hiện tại là các thư mục rỗng. | Chưa có API tiếp nhận đề bài toán, phân tích giả thiết và sinh cấu trúc hình học tự động. | Xây dựng `AiMathService` và `AiMathController` (`/api/ai/assist`) với cơ chế kiểm chứng toán học bằng Geometry Engine. |
| **TD-BE-02** | Chưa có bảng cơ sở dữ liệu cho Bài giảng (Lessons), Bài tập (Assignments) và Bài nộp (Submissions). | Giáo viên và học sinh mới chỉ tạo được lớp và lưu bản vẽ, chưa giao được bài tập hình học trực tiếp trên hệ thống. | Tạo Flyway migration V4 bổ sung các bảng `courses`, `lessons`, `assignments`, `assignment_submissions`. |
| **TD-BE-03** | Cơ chế đồng bộ STOMP trên Frontend chưa nối bộ dispatch/reducer. | Giáo viên thao tác trên bảng nhưng bảng của học sinh trong lớp chưa tự động vẽ theo theo thời gian thực. | Xây dựng `BoardActionDispatcher` trên Frontend gửi các message `ADD_OBJECT`, `MOVE_OBJECT`, `CHANGE_STEP` qua STOMP. |

---

## 4. NỢ KIỂM THỬ TỰ ĐỘNG (QA & TEST AUTOMATION)

| Mã nợ | Vấn đề kỹ thuật | Tác động tiêu cực | Giải pháp khắc phục mục tiêu |
|---|---|---|---|
| **TD-TEST-01** | Thư mục `tests/` ở root dự án hiện đang rỗng. | Chưa có các bộ kiểm thử tự động End-to-End (E2E) và Integration Tests kiểm tra luồng từ Frontend qua WebSocket tới Backend. | Viết test kịch bản tự động kiểm tra luồng đăng nhập, tạo lớp, vẽ hình, lưu bản vẽ và tải lại bản vẽ. |

