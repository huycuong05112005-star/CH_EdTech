# CH EDTECH – ĐÁNH GIÁ CHI TIẾT BACKEND (BACKEND AUDIT)
**Thời điểm khảo sát:** 2026-11-07  
**Công nghệ:** Java 25 LTS (Release 21 target), Spring Boot 3.3.5, Spring Security 6, Spring Data JPA / Hibernate 6.5, PostgreSQL 16 + pgvector 0.8.7, Flyway 10, MinIO S3 SDK, STOMP WebSocket

---

## 1. CẤU TRÚC KIẾN TRÚC & MODULES HIỆN TẠI

Kiến trúc backend được tổ chức theo mô hình Modular Monolith sạch trong `apps/api/src/main/java/com/chedtech/api/`:

```
com.chedtech.api
├── common
│   ├── config (StorageConfig, WebSocketConfig)
│   ├── exception (GlobalExceptionHandler)
│   ├── response (ApiResponse)
│   └── security (JwtAuthenticationFilter, JwtService, SecurityConfig)
└── modules
    ├── auth (Controller, Service, Repository, User, Role, DTOs)
    ├── classroom (Controller, Service, Repository, Classroom, ClassroomMember, DTOs, Realtime STOMP)
    ├── drawing (Controller, Service, Repository, Drawing, DTOs)
    ├── geometry (Controller, Model, Repository)
    ├── storage (Controller, Service, Repository, MinioProvider, FileMetadata)
    ├── system (HealthController)
    └── ai (Thư mục rỗng - Chưa triển khai)
```

---

## 2. BẢNG ĐÁNH GIÁ CÁC MODULE BACKEND

| Module | Chức năng chính | Trạng thái kỹ thuật | Đánh giá bảo mật & hiệu năng |
|---|---|---|---|
| **`auth`** | Đăng nhập, cấp phát JWT, xác thực mật khẩu BCrypt (factor 12) | **Hoạt động đầy đủ** | Lưu mật khẩu an toàn, sinh token 24h, bảo vệ endpoint bằng filter. |
| **`classroom`** | Tạo lớp, cấp Join Code ngẫu nhiên, ghi danh học sinh, thống kê sĩ số | **Hoạt động đầy đủ** | Mã tham gia 6 ký tự viết hoa khó đoán, chống trùng lặp, bảo vệ IDOR (chỉ giáo viên phụ trách mới sửa được lớp). |
| **`drawing`** | Lưu bản vẽ, cập nhật, lấy bản vẽ cá nhân, lấy bản vẽ công khai | **Hoạt động đầy đủ** | Sử dụng cột `jsonb` tối ưu với Hibernate 6 `@JdbcTypeCode(SqlTypes.JSON)`. Chống IDOR (người khác không thể sửa bản vẽ của bạn). |
| **`storage`** | Tải lên file, cấp link tải có thời hạn (Presigned URL) qua MinIO | **Hoạt động đầy đủ** | Độc lập hoàn toàn với ổ đĩa server. Tránh lưu trữ cục bộ rủi ro. |
| **`websocket`** | Cấu hình STOMP message broker `/ws-geometry`, gửi broadcast `/topic/classroom/{id}/board` | **Hoạt động đầy đủ** | Kết nối qua SockJS/WebSocket thuần, hỗ trợ trao đổi dữ liệu JSON thời gian thực. |
| **`system`** | Endpoint `/api/health` kiểm tra kết nối Postgres, pgvector, MinIO, JVM | **Hoạt động đầy đủ** | Báo cáo chính xác tình trạng sức khoẻ thực tế của các dịch vụ phụ thuộc. |
| **`ai`** | Trợ lý giải toán, đọc đề, trích xuất dữ liệu hình học | **Chưa triển khai** | Chưa có Controller, Service hoặc kết nối với LLM / Vector Search. |

---

## 3. CƠ SỞ DỮ LIỆU & QUẢN LÝ MIGRATION (FLYWAY)

Cơ sở dữ liệu đang chạy trên PostgreSQL 16 (`ch_edtech_postgres:5434`):
- **V1__init_schema.sql:** Bảng `users`, `audit_logs` với khóa ngoại UUID và chỉ mục trên `email`, `role`.
- **V2__init_pgvector.sql:** Kích hoạt extension `vector`, tạo bảng `knowledge_documents` với cột `embedding vector(1536)`.
- **V3__classroom_and_drawing_schema.sql:** Tạo bảng `classrooms`, `classroom_members`, và bảng `drawings` (chứa cột `data_json jsonb` có chỉ mục `GIN` tối ưu hoá truy vấn JSON).
- **Trạng thái Flyway:** 3 migration đều đã được thực thi và xác thực hợp lệ (`success: t`).

---

## 4. KẾT QUẢ KIỂM TOÁN BẢO MẬT BACKEND (VIBE-CHECK INTEGRATION)

Đã chạy công cụ kiểm định bảo mật trực tiếp `vibe-check`:
1. **Rò rỉ thông tin nhạy cảm (.env, .git, dumps, keys):** `0 rò rỉ` / 40 đường dẫn kiểm tra &mdash; **PASS**.
2. **CORS:** Chỉ chấp nhận `http://localhost:5175` nằm trong whitelist, từ chối mọi origin lạ &mdash; **PASS**.
3. **Endpoint Debug / Actuator / Swagger:** Đã khóa toàn bộ các đường dẫn `/actuator/**`, `/v3/api-docs/**`, `/swagger-ui/**`, chỉ cho phép tài khoản có quyền `ROLE_ADMIN` &mdash; **PASS**.
4. **IDOR Defense:** Các hàm cập nhật lớp học và bản vẽ đều kiểm tra chặt chẽ `currentUser.getId().equals(resource.getOwnerId())`.

