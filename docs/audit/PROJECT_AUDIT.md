# CH EDTECH – TỔNG THỂ DỰ ÁN & ĐÁNH GIÁ HIỆN TRẠNG (PROJECT AUDIT)
**Thời điểm khảo sát:** 2026-11-07  
**Phiên bản hệ thống:** v0.3.0-Alpha  
**Nhóm chuyên gia thực hiện:** Principal Software Architect, Senior Full-Stack Engineer, Mathematical Software Engineer, QA Automation Engineer

---

## 1. TỔNG QUAN TÌNH TRẠNG DỰ ÁN

Dự án CH EdTech hiện đang sở hữu một nền tảng kỹ thuật cơ bản vững chắc nhưng đang đứng trước nhu cầu nâng cấp lớn về chiều sâu toán học và trải nghiệm người dùng chuyên nghiệp:
- **Hạ tầng Container (Docker Desktop):** Hoạt động ổn định với 5 container gồm PostgreSQL 16 (tích hợp `pgvector 0.8.7`), MinIO S3 Object Storage, Prometheus, Grafana và Loki.
- **Backend API (Spring Boot 3.3.5 / Java 21/25):** Vận hành ổn định trên cổng `8085`. Đã triển khai xác thực JWT, phân quyền RBAC (`ROLE_ADMIN`, `ROLE_TEACHER`, `ROLE_STUDENT`), Flyway Migration V1, V2, V3, quản lý lớp học (Classroom), lưu trữ bản vẽ dạng JSONB (Drawing), WebSocket STOMP real-time (`/ws-geometry`) và Storage Service abstraction với MinIO.
- **Frontend (React 18 + TypeScript + Vite + Tailwind CSS):** Vận hành ổn định trên cổng `5175`. Đã triển khai routing phân tách Guest vs Authenticated, Navbar, LandingPage, TeacherDashboard, StudentDashboard, AdminDashboard và bộ khung `AdvancedWorkspace`.
- **Thư viện Tính Toán Toán Học (`packages/geometry-core`):** Đã xây dựng hoàn chỉnh và vượt qua 11/11 bài test tự động bao gồm Vector 2D/3D, Mặt phẳng 3D, Đường tròn (tâm-bán kính, 3 điểm, nội tiếp), Cung tròn, Đa giác (Shoelace formula), Phép biến hình, Giải tích số (Đạo hàm, Tích phân Simpson 1/3, Nghiệm, Cực trị).

---

## 2. BẢNG PHÂN LOẠI TRẠNG THÁI TÍNH NĂNG TOÀN HỆ THỐNG

| Tính năng / Phân hệ | Hiện trạng triển khai | Phân loại đánh giá | Nhận định kỹ thuật |
|---|---|---|---|
| **Khảo sát hạ tầng & Container** | Postgres, MinIO, Prometheus, Grafana, Loki | **Hoạt động đầy đủ** | Kết nối mạng nội bộ Docker thông suốt, port mapping 5434:5432, 8085, 5175. |
| **Xác thực & Phân quyền (Auth/JWT)** | Login, BCrypt work factor 12, JwtFilter, Role Guard | **Hoạt động đầy đủ** | Phân quyền đúng vai trò, token lưu Zustand Persist, hết phiên redirect `/login`. |
| **Quản lý Lớp học (Classroom)** | Tạo lớp, cấp mã tham gia, ghi danh, danh sách lớp | **Hoạt động đầy đủ** | Lưu database PostgreSQL thực tế, không dùng mock data. |
| **Lưu trữ Bản vẽ (Drawing API)** | Lưu, cập nhật, lấy bản vẽ cá nhân, bản vẽ công khai | **Hoạt động đầy đủ** | Sử dụng cột `jsonb` Hibernate 6 `@JdbcTypeCode(SqlTypes.JSON)`. |
| **Lưu trữ Tệp tin (Object Storage)** | Upload file, presigned URL tải xuống, MinIO | **Hoạt động đầy đủ** | Độc lập với ổ cứng máy chủ, sẵn sàng tích hợp Cloudflare R2 / S3. |
| **Bảo mật & Headers (vibe-check)** | CSP, HSTS, X-Frame DENY, CORS, đóng Actuator công khai | **Hoạt động đầy đủ** | 20/22 bài kiểm thử tự động PASS, chặn hoàn toàn rò rỉ endpoint debug. |
| **Thư viện Toán học (@ch-edtech/geometry-core)** | Vector, Mặt phẳng, Khối đa diện, Đường tròn, Cung, Đạo hàm, Tích phân | **Hoạt động đầy đủ** | 11/11 tests pass, chạy độc lập không phụ thuộc UI renderer. |
| **Bảng vẽ Hình học 3D (Geometry 3D)** | OrbitControls chuột, nét đứt SGK, 4 bước dựng hình | **Hoạt động một phần** | Đã dựng hình mẫu SGK chuẩn, nhưng công cụ vẽ tự do trong 3D còn thiếu snap mặt phẳng. |
| **Bảng vẽ Hình học 2D (Geometry 2D)** | Điểm, đoạn, tia, đường tròn, cung tròn, trung điểm, kéo thả | **Hoạt động một phần** | Đã có thuật toán hình học động, nhưng chưa có Dependency Graph tổng quát (mới hỗ trợ tâm ngoại tiếp). |
| **Đồ thị Hàm số 2D (Graphing 2D)** | Vẽ y=f(x), thanh trượt tham số a,b,c, tiếp tuyến, tích phân, bảng giá trị | **Hoạt động một phần** | Hoạt động tốt với hàm đơn lẻ và sliders, chưa có parser bất phương trình tô miền nghiệm. |
| **Đồ thị Không gian 3D (Graphing 3D)** | Mặt cong z=f(x,y), color map cao độ, wireframe | **Hoạt động một phần** | Mesh parametric tốt, nhưng chưa có phương trình mặt ẩn $F(x,y,z)=0$. |
| **Khung Đại số (Algebra View)** | Bảng ký hiệu nhanh, định nghĩa biến, tính biểu thức | **Hoạt động một phần** | Đã lưu danh sách biến, nhưng chưa có liên kết 2 chiều đồng bộ với canvas hình học. |
| **Bảng vẽ tự do (Whiteboard)** | Bút phấn, dạ quang, thước hình chữ nhật, tròn, tẩy, xuất PNG | **Hoạt động đầy đủ** | Hoạt động trơn tru cho việc giảng dạy và chú thích. |
| **Lớp học thời gian thực (STOMP Live)** | Broker `/ws-geometry`, subscribe `/topic/classroom/{id}/board` | **Hoạt động một phần** | Kết nối WebSocket và nhận message tốt, chưa kích hoạt đồng bộ 2 chiều các thao tác chi tiết. |
| **Giao diện Teacher / Student Dashboard** | Xem lớp học, tạo lớp, nhập mã, danh sách bản vẽ | **Hoạt động một phần** | Đã kết nối dữ liệu thật 100%, nhưng bố cục còn card-heavy, nhiều khoảng trắng, thiếu workflow bài tập. |
| **Trợ lý AI Toán học (AI Math Agent)** | Đọc đề bài, trích xuất giả thiết, gợi ý thao tác dựng hình | **Chưa triển khai** | Thư mục backend `modules/ai` còn trống, frontend chưa có AI drawer tương tác. |

---

## 3. NGUYÊN NHÂN CỐT LÕI CỦA CÁC ĐIỂM NGHẼN KỸ THUẬT

1. **Thiếu một Mathematical Dependency Graph (Directed Acyclic Graph - DAG) tổng quát:**  
   Hiện tại ở `GeometryCanvas2D.tsx`, quan hệ phụ thuộc giữa các đối tượng (ví dụ: điểm A di chuyển $\to$ tâm ngoại tiếp O di chuyển) đang được viết thủ công trong hàm `recalculateDependencies`. Khi số lượng đối tượng tăng lên hàng chục (điểm thuộc đường tròn, tiếp tuyến, giao điểm giữa 2 đường tròn), cách làm này sẽ gây mất liên kết hoặc vòng lặp tính toán. Cần một `SceneGraph` với Topological Sorting.
2. **State phân mảnh giữa các component Canvas:**  
   Mỗi chế độ (`GeometryCanvas2D`, `GeometryWorkspace`, `GraphingCanvas2D`) đang giữ state riêng bằng `useState`. Khi chuyển đổi qua lại giữa chế độ Đại số (Algebra) và Hình học (Geometry), các đối tượng chưa chia sẻ chung một Single Source of Truth (Zustand Workspace Store).
3. **Thiếu hệ thống Tool Groups và Sub-tools theo chuẩn CAD/GeoGebra:**  
   Thanh công cụ hiện tại đang dàn trải các nút đơn lẻ. Cần gom nhóm có menu phụ (flyout dropdown): Nhóm Điểm (Điểm tự do, Trung điểm, Giao điểm), Nhóm Đường thẳng (Đoạn, Tia, Song song, Vuông góc, Trung trực), Nhóm Đường tròn (Tâm-Bán kính, Tâm-Điểm, 3 điểm, Tiếp tuyến), Nhóm Phép biến hình (Tịnh tiến, Đối xứng, Quay, Vị tự).
4. **Bố cục Dashboard của Giáo viên và Học sinh mang phong cách "Admin Card":**  
   Giao diện dashboard hiện nay chứa các khối card lớn với nhiều khoảng trắng thừa, chưa tối ưu cho không gian làm việc chuyên nghiệp (productivity software) như Linear, Notion hoặc GeoGebra Classroom.

