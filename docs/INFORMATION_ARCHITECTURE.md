# CH EDTECH — INFORMATION ARCHITECTURE SPECIFICATION

**Project:** CH EdTech  
**Scope:** Complete Information Architecture, Route Hierarchy, Navigation Rules & Role Access Control.

---

## 1. ROUTE TAXONOMY & HIERARCHY

Hệ thống điều hướng CH EdTech được phân định thành 4 phân hệ rõ ràng:

```mermaid
graph TD
  Root["CH EdTech Architecture"]
  
  subgraph Public["1. Public Experience"]
    Home["/ (Trang chủ)"]
    Login["/login (Đăng nhập)"]
  end
  
  subgraph Workspace["2. Mathematical Workspace (Core Engine)"]
    WS["/workspace (Toán Học Động)"]
    WS2D["/workspace?mode=geometry-2d (Hình Học 2D)"]
    WS3D["/workspace?mode=geometry-3d (Studio Hình Học 3D)"]
    WSGraph2D["/workspace?mode=graphing-2d (Khảo Sát Đồ Thị 2D)"]
    WSGraph3D["/workspace?mode=graphing-3d (Mặt Cong Không Gian 3D)"]
    WSAlgebra["/workspace?mode=algebra (Bảng Đại Số & Quản Lý Biến)"]
    WSWhiteboard["/workspace?mode=whiteboard (Bảng Vẽ Sư Phạm)"]
  end

  subgraph Learning["3. Learning & Classroom Platform"]
    StudentDash["/student (Bàn Làm Việc Học Sinh)"]
    TeacherDash["/teacher (Studio Giảng Dạy Giáo Viên)"]
    LiveBoard["/classroom/:id/board (Bảng Lớp Học Trực Tuyến)"]
  end

  subgraph Admin["4. Governance & Administration"]
    AdminDash["/admin (Admin Portal)"]
  end

  Root --> Public
  Root --> Workspace
  Root --> Learning
  Root --> Admin
```

---

## 2. NAVIGATION RULES & DESIGN STANDARDS

1. **Không trùng lặp khái niệm**:
   - Trước đây navbar có cả "Phòng Dựng Hình 3D" và nút ở dưới "Mở Bảng Vẽ Hình Học". Nay chuẩn hóa thành:
     - **Không Gian Toán Học (Workspace)**: Truy cập trực tiếp vào trung tâm dựng hình và tính toán.
     - **Bàn Làm Việc (Dashboard)**: Theo vai trò người dùng (Giáo viên / Học sinh / Quản trị viên).
2. **Loại bỏ Double Header**:
   - Khắc phục triệt để hiện tượng 2 thanh header xếp chồng ở chế độ 3D.
   - Ứng dụng duy trì **duy nhất 1 Application Header** (cao 52px).
3. **Phân quyền Server-enforced (RBAC)**:
   - `ROLE_STUDENT`: Truy cập `/student`, tham gia lớp học qua mã lớp, tương tác bảng vẽ.
   - `ROLE_TEACHER`: Truy cập `/teacher`, tạo lớp học, chủ trì phòng học thời gian thực `/classroom/:id/board`.
   - `ROLE_ADMIN`: Truy cập `/admin`, quản trị người dùng, giám sát bảo mật WAF và cơ sở dữ liệu vector.
   - Khách (Guest / Chưa đăng nhập): Có toàn quyền sử dụng Mathematical Workspace (`/workspace`) miễn phí, không bị rào cản tài khoản.

