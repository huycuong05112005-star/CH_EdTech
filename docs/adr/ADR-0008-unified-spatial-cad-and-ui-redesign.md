# ADR-0008: Unified Spatial Math Studio & Full UI/UX Redesign

**Status:** Accepted  
**Date:** 2026-12-02  
**Context:** Full-platform redesign to elevate CH EdTech from fragmented utility screens into a cohesive, scientific, high-speed, zero-clutter Mathematical CAD & Pedagogical Studio.

---

## 1. Visual & Architectural Diagnosis of Legacy State
1. **Top Bar & Toolbar Overflow (`AdvancedWorkspace.tsx`, `GeometryWorkspace.tsx`):**
   - Packing 15+ full-text buttons into a single header caused multi-line text wrapping at 1440px (`CH EdTech`, `Đã lưu ✓`, `AI Trợ Lý`, `Đăng nhập`, mode tabs).
   - The secondary 3D toolbar overflowed off the right viewport edge, clipping cutting/dissection controls.
   - Redundant nested status bars consumed vertical canvas height.
2. **2D-to-3D Modeling Disconnect (`VectorDrawingCanvas.tsx`, `TrueSketchTo3D.ts`):**
   - Users lacked live visual feedback between 2D sketching and 3D reconstruction.
   - Freehand strokes wobbled without optional real-time geometric snapping ("Smart Ink"), while dashed-line occlusion and 3D depth lifting needed live confirmation on-canvas rather than interruptive template modals.
3. **3D Studio Clutter:**
   - Permanent wide right inspector reduced viewport area even before any point/segment/face was selected.

---

## 2. Architectural Decisions

### Decision A: Single-Line Non-Wrapping Workspace Chrome (`h-12`)
- Enforce `whitespace-nowrap` on every header control.
- Group the top header cleanly into 3 zones:
  1. **Left**: Compact Brand + editable Document title + subtle save dot indicator.
  2. **Center**: Clean Segmented Pill Mode Switcher (`3D Không Gian`, `Vẽ & Phác Thảo`, `Hình 2D`, `Đồ Thị`, `CAS`, `Bảng Phấn`) with compact labels.
  3. **Right**: Consolidated **Studio ▾** dropdown (`Soạn Đề A4`, `Slide Bài Giảng`, `Máy Tính CAS`) + `⌘K` icon + `AI Trợ Lý` pill + compact Theme/Export/Auth controls.
- Eliminate duplicate bottom status bars; each active canvas owns at most one sleek floating bottom pill HUD.

### Decision B: Smart Ink & Live `[2D | 3D]` Split Studio in Freeform Drawing
- **Smart Ink Auto-Straighten & Vertex Welding (Toggleable, ON by default):**
  - When finishing a hand-drawn pen stroke that is a straight edge, triangle, rectangle, circle, or polygon, automatically convert/weld endpoints (`28px` snap radius) onto crisp vector geometry while preserving dashed (`D`) vs solid style.
  - Provide an instant "Giữ nét tay" undo/toggle so artistic/freehand notes stay effortless too.
- **Live Split View (`2D | 3D`):**
  - Right inside *Vẽ Tự Do*, users can toggle a split live-3D viewport (`[2D | 3D]`) powered directly by `extractSketchGeometry` + `buildCustomSolidFromVertices`, showing their drawn 2D figure morphing into 3D in real time as they draw each edge!

### Decision C: Floating Glass 3D CAD Studio (`GeometryWorkspace.tsx`)
- Replace the overflowing second row with a responsive, non-overflowing top control strip (`flex-wrap: nowrap` with grouped popovers for Slicing/SGK/Views).
- Right Inspector (`Thuộc Tính & Công Cụ`) collapses cleanly to a sleek floating pill toggle by default and opens smoothly on selection or click, displaying live geometric telemetry (vertex coords, segment lengths, surface area, volume).

### Decision D: Unified Modern Scientific Design System Across Public & Role Portals
- Upgrade `Navbar`, `LandingPage`, `LoginPage`, `StudentDashboard`, and `TeacherDashboard` to share crisp spacing, non-wrapping headers, glassmorphic dark/light adaptive surfaces, clear Bento hierarchy, and immediate 1-click access to every studio.
