# CH EDTECH — GLOBAL DESIGN SYSTEM & TOKENS SPECIFICATION

**Version:** 2.0 (Scientific Workspace Standard)  
**Target Category:** Professional Scientific Computing × Interactive Mathematical Intelligence  
**Grid Base:** 4px Baseline Grid

---

## 1. TYPOGRAPHY SYSTEM

Sử dụng 2 font families chính:
- **Interface Font:** `Plus Jakarta Sans`, system-ui, -apple-system, sans-serif
- **Mathematical / Code / Coordinates:** `JetBrains Mono`, KaTeX Math Fonts

| Token | CSS Class | Size (px / rem) | Line Height | Weight | Usage |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **Display** | `text-display` | 36px / 2.25rem | 44px (1.2) | 700 Bold | Hero banner tiêu đề lớn |
| **H1** | `text-h1` | 30px / 1.875rem | 36px (1.2) | 700 Bold | Tiêu đề trang chính (Dashboard, Portal) |
| **H2** | `text-h2` | 22px / 1.375rem | 28px (1.27) | 600 SemiBold | Tiêu đề nhóm chức năng lớn |
| **H3** | `text-h3` | 18px / 1.125rem | 24px (1.33) | 600 SemiBold | Tiêu đề Panel, Header thẻ |
| **Body Large** | `text-body-lg` | 16px / 1.0rem | 24px (1.5) | 400 Regular | Mô tả quan trọng, bài toán |
| **Body** | `text-body` | 14px / 0.875rem | 20px (1.43) | 400 Regular | Nội dung chuẩn toàn ứng dụng |
| **Label** | `text-label` | 13px / 0.8125rem | 18px (1.38) | 500 Medium | Nhãn điều khiển, nút bấm, tab |
| **Caption** | `text-caption` | 12px / 0.75rem | 16px (1.33) | 400 Regular | Tọa độ, metadata, trợ giúp phím tắt |

*Quy tắc*: Tuyệt đối không dùng font-size nhỏ hơn 11px cho nội dung thông thường. Không sử dụng quá nhiều trọng số đậm nhạt xen kẽ.

---

## 2. SPACING & SIZING (4PX SYSTEM)

Mọi khoảng cách (margin, padding, gap) và kích thước (height, width) đều tuân theo đơn vị 4px:
- `4px` (`gap-1`, `p-1`): Khoảng cách tối thiểu giữa biểu tượng và nhãn ngắn.
- `8px` (`gap-2`, `p-2`): Khoảng cách giữa các nút trong nhóm công cụ.
- `12px` (`gap-3`, `p-3`): Padding cho thẻ nhỏ, dropdown item.
- `16px` (`gap-4`, `p-4`): Padding chuẩn cho Panel, Inspector, Card nội dung.
- `20px` (`gap-5`, `p-5`): Phân tách các nhóm chức năng lớn.
- `24px` (`gap-6`, `p-6`): Khoảng cách giữa các cột hoặc các block bố cục.
- `32px` (`p-8`): Khoảng cách phân cách vùng làm việc chính.

### Chuẩn hóa kích thước điều khiển (Control Sizing):
- **Button / Input `sm`**: Chiều cao `32px` (`h-8`), padding ngang `10px`, cỡ chữ `12px` (`caption`).
- **Button / Input `md`**: Chiều cao `36px` (`h-9`), padding ngang `14px`, cỡ chữ `13px` (`label`).
- **Button / Input `lg`**: Chiều cao `40px` (`h-10`), padding ngang `16px`, cỡ chữ `14px` (`body`).
- **Application Header**: Chiều cao cố định `52px` (`h-13`).
- **Primary Tool Rail (Bên trái)**: Chiều rộng `48px` (`w-12`), các nút công cụ `36x36px`.
- **Context Inspector (Bên phải)**: Chiều rộng chuẩn `320px` (`w-80`), có thể thu gọn mượt mà.

---

## 3. COLOR SYSTEM (LIGHT & DARK THEMES)

### Nền và Bề mặt (Surfaces):
- **Canvas Nền vẽ**:
  - Light: `#ffffff`
  - Dark: `#090d16`
- **Subtle Surface (Nền ứng dụng)**:
  - Light: `#f8fafc` (Slate 50)
  - Dark: `#0b0f19` (Slate 950)
- **Card / Panel Surface**:
  - Light: `#ffffff`
  - Dark: `#141d2f`
- **Border**:
  - Light: `#e2e8f0` (Slate 200)
  - Dark: `#1e293b` (Slate 800)

### Văn bản (Text Hierarchy):
- **Primary Text**: Light `#0f172a` (Slate 900) | Dark `#f8fafc` (Slate 50)
- **Secondary Text**: Light `#475569` (Slate 600) | Dark `#cbd5e1` (Slate 300)
- **Muted Text**: Light `#94a3b8` (Slate 400) | Dark `#64748b` (Slate 500)

### Màu Đối Tượng Toán Học (Mathematical Objects):
- **Điểm (Point)**: `#0284c7` (Sky 600)
- **Đoạn thẳng / Cạnh (Segment / Edge)**: `#2563eb` (Blue 600)
- **Đường tròn (Circle)**: `#d97706` (Amber 600)
- **Đa giác / Mặt (Polygon / Face)**: `#059669` (Emerald 600)
- **Nét khuất / Đường phụ trợ (Auxiliary / Hidden)**: `#64748b` (Slate 500 - Dashed)
- **Đối tượng được chọn (Selection Highlight)**: `#3b82f6` (Primary 500) với viền phát sáng nhẹ.

---

## 4. UI PRIMITIVES LIBRARY

Các thành phần giao diện chuẩn được tập trung tại `apps/web/src/components/ui/`:
1. `Button`: Hỗ trợ 5 biến thể (`primary`, `secondary`, `outline`, `ghost`, `danger`) và 3 kích thước chuẩn (`sm`, `md`, `lg`).
2. `IconButton`: Tối ưu cho Tool Rail, hỗ trợ Tooltip và trạng thái `active` trực quan.
3. `Input`: Tích hợp Icon trái/phải, thông báo lỗi chuẩn xác.
4. `Badge`: Hiển thị trạng thái toán học, vai trò người dùng (`neutral`, `primary`, `success`, `warning`, `danger`).
5. `Panel`: Khung chứa chuẩn mực với tiêu đề và action bar.

