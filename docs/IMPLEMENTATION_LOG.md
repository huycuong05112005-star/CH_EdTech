# Implementation Log

## Phase 0: Foundation
1. **Surveyed Environment:** Verified Node v24, Java 25, Docker v29. Identified port conflicts on 5432, 8080, 5173.
2. **Port Conflict Resolution:** Allocated ports 5434 (PostgreSQL), 8085 (API), 5175 (Vite).
3. **Security Standards:** Integrated vibe-check rules into `AGENTS.md` and created 20 specialized `.agents/skills/`.
4. **Infrastructure Setup:** Created `docker-compose.yml`, launched PostgreSQL 16 + pgvector, MinIO, Prometheus, Grafana, and Loki.
5. **Geometry Core:** Built `@ch-edtech/geometry-core` with Vector3, Point3D, Line3D, Plane3D, and RegularPyramid. Verified with Node unit tests.
6. **Backend Engineering:** Built Spring Boot modular monolith, Flyway migrations V1 (Schema) and V2 (pgvector HNSW), JWT security, S3 storage abstraction, and `/api/health`.
7. **Frontend Engineering:** Built React + TypeScript + Vite + Tailwind CSS with Three.js 3D Geometry Studio and bilingual support.

## Phase 1: 3D Deconstruction Studio & Auxiliary Tools
1. **Kinematic Unfolding Engine:** Implemented Rodrigues' rotation formula in `@ch-edtech/geometry-core` for continuous face unhinging ($\lambda \in [0, 1]$) into 2D nets.
2. **Exploded View Generator:** Added normal vector radial translation ($d \in [0, 2]$) to separate polyhedral faces in 3D space.
3. **1-Click Auxiliary Tools:** Added instant midpoint $M$ on $SA$, base diagonals $AC, BD$, altitude $SO$, dashed hidden-line rendering, and cross-section slicing.
4. **SGK Camera Presets:** Integrated quick camera angle presets (`standard`, `front`, `top`, `left`, `right`, `isometric`).
5. **Interactive Step-by-Step Scenario A:** Automated 4-step pedagogical demonstration of pyramid construction and face unhinging.

## Phase 2: Enterprise UI/UX Re-Engineering & Functional Quality Recovery
1. **Full UI/UX & Functional Audits:** Produced `docs/UI_UX_AUDIT.md` (evaluating all 11 routes) and `docs/FUNCTIONAL_AUDIT.md` (evaluating all math and platform capabilities).
2. **Global Design System & Tokens:**
   - Established unified 4px spatial grid and mathematical typography scales in `tailwind.config.js`.
   - Created reusable UI primitives in `apps/web/src/components/ui/` (`Button`, `IconButton`, `Input`, `Badge`, `Panel`).
   - Standardized semantic surfaces for both light and dark modes with WCAG AAA contrast compliance.
3. **Mathematical Workspace Unification:**
   - Eliminated redundant 56px double header bug; integrated mode switching into a 52px top bar (`AdvancedWorkspace.tsx`).
   - Refactored 3D secondary action bar into a sleek 40px sub-header with model presets, deconstruction pills, and auxiliary tools.
   - Refactored `AlgebraPanel.tsx` with mathematical virtual keypad and reactive DAG variables.
   - Refactored `GraphingCanvas2D.tsx` and `GraphingCanvas3D.tsx` to adhere to design tokens.
   - Refactored `WhiteboardCanvas.tsx` floating toolbox.
4. **Theme Synchronization & Dashboards Contrast:**
   - Removed hardcoded dark background wrapper in `App.tsx`; student, teacher, and admin dashboards are now fully readable in both light and dark themes.
   - Fixed all TypeScript interface conflicts and compilation warnings (`npm run build --prefix apps/web` passed 100%).
5. **Infinite Render Loop Elimination:**
   - Diagnosed and resolved the `Maximum update depth exceeded` loop in `GeometryCanvas2D` by stabilizing callback notifications with `useRef` and `useCallback`.
6. **Automated Verification:**
   - Created automated CDP headless Edge verification scripts capturing snapshots across all 7 workspace modes and all 11 routes.
   - Produced `docs/WORKSPACE_LAYOUT_SPEC.md`, `docs/GEOMETRY_INTERACTION_SPEC.md`, `docs/TEST_RESULTS.md`, and `docs/DESIGN_SYSTEM.md`.

## Phase 3: Professional Mathematical Design & Freeform Vector Engine (Milestone 5)
1. **Desktop-Grade Creative Software Shell:**
   - Created `DesktopMenuBar.tsx` (`Tệp`, `Chỉnh sửa`, `Hiển thị`, `Mô hình 3D`, `Lưu .chmath`, `Xuất JSON`).
   - Created `ProfessionalToolRail.tsx` with flyout categorization for 7 tool systems: Selection (`V`, `A`), Freehand (`P`, `B`, `H`, `E`), Paths & Bézier (`G`), Shapes (`R`, `C`, `L`), Geometry, 3D Modeling, and Measurement.
   - Created `DockablePropertiesInspector.tsx` with 3 segmented tabs: Properties (stroke, fill, width, Bézier node controls), Object Hierarchy (layers, lock, visibility, delete), and 3D Extrusion.
2. **Freeform Vector & Bézier Core Engine:**
   - Built `apps/web/src/core/drawing/types.ts` defining object models for `FreehandStroke`, `BezierPath`, `ShapeObject`, `PrecisionGeometryObject`, `DrawingLayer`, and `DrawingDocument`.
   - Built `apps/web/src/core/drawing/algorithms.ts` implementing Catmull-Rom spline smoothing, Douglas-Peucker point simplification, AABB calculation, and distance hit testing.
   - Built `apps/web/src/core/drawing/algorithms.ts` with **Sketch-to-Geometry Pattern Recognizer** for lines, circles, rectangles, and triangles.
3. **High-Performance Canvas (`VectorDrawingCanvas.tsx`):**
   - High-DPI support, infinite coordinate pan and cursor-centered zoom.
   - Direct Selection mode (`direct_select`): anchor and tangent handles manipulation adhering to corner, smooth, and symmetric constraints.
   - Object Selection mode (`select`): 8-point bounding box with resize and rotation handles.
   - Smart Snapping with visual indicator rings for grid and geometric vertices.
   - Interactive Sketch Recognition banner with 1-click geometric conversion.
4. **Sketch-to-3D Extrusion Engine (`SketchTo3D.ts`):**
   - Extrudes any 2D closed polygon or Bézier profile along $Z$-axis into a full topological `Polyhedron` with base, top, and quad side faces.
   - Connected directly into the 3D Deconstruction Studio for unfolding and exploded views.
5. **Verification & Quality Gate:**
   - Executed automated CDP end-to-end acceptance tests A, B, C, D, E.
   - Production build `tsc && vite build` passed 100% with 0 errors.

## Phase 4: Product UI Rebuild & Interactive Technology Landing Page (Milestone 6)
1. **Interactive Live Hero Playground (`InteractiveHeroPlayground.tsx`):**
   - High-performance live canvas embedded in the Hero Section with three interactive modes:
     - Vector Freehand Drawing with real-time Catmull-Rom spline smoothing.
     - Cubic Bézier Curve manipulation with interactive draggable tangent handles ($P_0, C_1, C_2, P_1$).
     - 3D Wireframe projection of regular pyramid $S.ABCD$ with mouse orbit and perspective scaling.
2. **Master Landing Page Re-engineering (`LandingPage.tsx`):**
   - Eliminated template card aesthetic in favor of a clean, high-tech engineering software presentation.
   - Structured 4 deep technological pillars:
     - Vector Drawing & Bézier Spline CAD.
     - 3D Deconstruction Studio & Kinematics Unfolding Engine.
     - Dynamic Geometry & Interactive Graphing.
     - AI Mathematical Assistant & Formal Geometric Verification.
   - Integrated textbook 3D Geometry Laboratory with direct 1-click workspace launches.
   - Real-time operational infrastructure telemetry via `SystemHealthWidget`.
3. **Workspace Desktop Polish & Syntax Recovery:**
   - Corrected JSX syntax in `DesktopMenuBar.tsx` and `DockablePropertiesInspector.tsx`.
   - Integrated dynamic `ContextualToolOptions` bar directly below header.
   - Upgraded bottom status bar to display world coordinates, zoom level, snap state, and tool guide shortcuts.
   - Executed multi-resolution headless Edge CDP acceptance suite (`run_acceptance_suite.js`) verifying 0 horizontal overflow across 1920x1080 and 1366x768 viewports.

## Phase 5: World-Class Mathematical Computing, 3D Slicing & Dissection Studio (Milestone 7)
1. **Mathematical Core Upgrades (`packages/geometry-core`):**
   - Added `CrossSectionSolver.calculatePolygonArea3D` using cross-product triangle fan sum for 3D planar polygons.
   - Added `CrossSectionSolver.getCrossSectionName` for polygon taxonomy.
   - Added `CrossSectionSolver.getSliceEducationalSteps` returning structured 4-step pedagogical solutions formatted in Vietnamese and LaTeX math.
2. **Auto-Shape Smart Ink & Stroke Patterns (`drawingStore.ts`, `VectorDrawingCanvas.tsx`):**
   - Enabled instant stroke normalization (`autoShape: true`) that replaces raw cursor strokes with clean geometric primitives immediately upon pointer release.
   - Added stroke patterns: Solid (`[]`), Dashed (`[8, 6]`), and Dash-dot (`[12, 4, 2, 4]`).
   - Created on-canvas quick floating toolbar with 1-click 3D Extrusion, Auto-Shape toggle, and Stroke Pattern switcher.
3. **3D Slicing & Dissection Studio (`SlicingAndDissectionPanel.tsx`, `GeometryCanvas3D.tsx`):**
   - Dual-tab control studio: `Cắt Mặt Phẳng (α)` and `Mổ Xẻ & Khai Triển`.
   - Three cutting modes: Parallel to base, 3 points on edges with interactive Simson ratios, and Tilted angle.
   - Physical Solid Separation: computes signed vertex distances to the cutting plane and translates upper vertices along normal $\vec{n} \cdot (\text{splitSeparation} \cdot 1.5)$, exposing the interior cross-section in 3D WebGL.
   - Exploded view slider ($0\% \to 100\%$), 2D Net Unfolding slider with auto-play loop, and X-Ray mode highlighting $SO \perp (ABCD)$.
4. **Step-by-Step Educational Solution (`MathCalculatorPanel.tsx`):**
   - Integrated 4th tab: `Thiết Diện & Tỉ Số`.
   - Displays rigorous 4-step proofs with formula copy and volume decomposition.
5. **Acceptance Verification via Edge CDP:**
   - Captured `wc_01_autoshape_drawing.png`, `wc_02_cutting_plane_active.png`, `wc_03_split_separated_solid.png`, `wc_04_step_by_step_solution.png`.
   - Production build `npm run build --prefix apps/web` passed 100% with 0 errors.

---

## 2026-11-08 — Milestone 8: Unified Mathematical Creation Workspace, A4 Multi-Page Studio, Natural Syntax Graphing & AI Action Preview

### Context & Goals
Addressing the user's master feedback regarding chaotic stacked headers, 3D shapes appearing inflated/curved with giant vertices, broken 2D graphing for natural syntax (`2x`, `sin(x)`), lack of face coloring, and missing unified document authoring.

### Key Technical Changes
1. **Header De-duplication:**
   - Unified the entire application under a single, razor-sharp 44px Master Navigation Bar across all 7 workspace modes.
   - Removed redundant `DesktopMenuBar` and restricted `QuickMathToolsBar` purely to 2D geometry stamps.
2. **3D Flat Architectural Shading & Vertex Normalization:**
   - Resolved the 3D optical illusion and giant spheres by capping point radius to `0.08` in `GeometryWorkspace.tsx` and `GeometryCanvas3D.tsx` (fixing legacy `size: 5`).
   - Applied matte flat architectural shading (`roughness: 0.85, metalness: 0.0, flatShading: true`) to render crisp planar faces.
   - Built interactive **Face Coloring Studio (`Tô Màu Mặt`)** with pedagogical palette and active face highlighting.
3. **Graphing Engine Syntax Overhaul:**
   - Updated `MathExpression.ts` to automatically support implicit multiplication (`2x` $\to$ `2 * x`, `3(x+1)` $\to$ `3 * (x+1)`, `(x-1)(x+2)` $\to$ `(x-1) * (x+2)`, `2sin(x)` $\to$ `2 * sin(x)`).
   - Added asymptote jump discontinuity detection (`|sy - prevSy| > height * 0.7`), SGK presets strip, and virtual math keypad.
4. **Unified Mathematical Document Model (v3.0) & A4 Page Document Editor:**
   - Implemented `UnifiedDocModel.ts` supporting both Infinite Creative Board and Page Documents ($794\text{px} \times 1123\text{px}$).
   - Created `PageDocumentEditor.tsx` with outline sidebar, question blocks, options with correct answer toggles, and step-by-step SGK solution cards.
5. **AI Transaction Preview Gate:**
   - Created `AiToolRegistry.ts` (`AiMathematicalPlanner`) and `AiActionPreviewModal.tsx`.
   - All AI-generated operations are reviewed in a confirmation modal before applying transactions.
6. **Verification & Delivery:**
   - Full Edge CDP capture: `vibe_01_3d_clean_studio.png`, `vibe_02_3d_face_coloring.png`, `vibe_03_graphing_working.png`, `vibe_04_freeform_clean.png`, `vibe_05_page_document_a4.png`, `vibe_06_ai_action_preview.png`.
   - Production build `tsc && vite build` succeeded cleanly with exit code 0.

---

## 2026-11-08 — Milestone 10: Authentic Arbitrary Polygon Reshaping, AI Drawing Assistant ('Trợ Lý Vẽ AI') & Pedagogical Mega Menu (Benchmark vs hocthatgioi.vn)

### Context & Goals
Addressing the user's explicit complaints:
1. "khi vẽ tôi muốn chỉnh các cạnh cho hình mình tùy thích chứ k phải nguyên hình chữ nhật, còn lục giác, bát giác,... thì sao": User was constrained by rigid rectangles; demanded freeform polygons (triangle, quad, pentagon, hexagon, octagon) with arbitrary vertex and edge reshaping.
2. "khi vẽ xong AI phải mô phỏng được hình vừa vẽ, chứ k lấy mẫu full như vậy": 3D solid was previously defaulting to preset templates instead of reflecting user's exact drawn vertices.
3. Left rail UI overlap bug: bottom buttons were partially cut off / collided.
4. "Nhìn bên hocthatgioi.vn người ta làm rất chuyên nghiệp... Trợ lý vẽ AI, Tạo đề, Dạy học, Chấm & Ôn tập, Vào học (học sinh) không cần tài khoản".

### Key Technical Changes
1. **Arbitrary Polygon Reshaping & Draggable Vertex Rings:**
   - Updated `ShapeObject` in `apps/web/src/core/drawing/types.ts` to include `vertices: Vector2D[]` and `vertexLabels: string[]`.
   - Updated `apps/web/src/core/drawing/algorithms.ts` to calculate bounding boxes and hit test arbitrary polygons via ray-casting and edge distance.
   - Enhanced `VectorDrawingCanvas.tsx` to render polygon vertices ($A, B, C, D, E \dots$) with prominent circular handles and outward labels.
   - Added `move_polygon_vertex` drag mode: dragging any vertex handle updates that specific point's coordinates in real time.
2. **True Sketch-to-3D Reconstruction (`TrueSketchTo3D.ts`):**
   - Directly maps user's exact 2D base vertices $(X_i, Z_i)$ into 3D polyhedrons without template substitution.
   - Generates authentic pyramids ($S.A...$) and prisms ($A...A'...$) retaining exact base topology and vertex labels.
3. **AI Drawing Assistant Sidebar (`AiDrawingAssistantSidebar.tsx`):**
   - Right-hand CAD sidebar modeled after Hocthatgioi allowing teachers to describe geometry in natural Vietnamese.
   - Produces real editable vector objects with labels, not static raster images.
4. **Pedagogical Mega Menu & Student Fast-Join (`Navbar.tsx` & `JoinClassModal.tsx`):**
   - 3-column top mega dropdown: `TẠO ĐỀ`, `DẠY HỌC`, `CHẤM & ÔN TẬP`.
   - Frictionless "Vào học (học sinh) - Nhập mã thầy cô gửi, không cần tài khoản" modal.
5. **Quality Verification:**
   - Edge CDP artifacts: `htg_09_polygon_selected_handles.png`, `htg_10_ai_drawing_sidebar.png`, `htg_11_smart_3d_modal_exact_verts.png`, `htg_12_exact_3d_reconstruction.png`, `htg_13_mega_menu_pedagogy.png`, `htg_14_join_class_modal.png`.
   - 24/24 unit tests pass in `@ch-edtech/geometry-core`.
   - Production build `npm run build --prefix apps/web` passed with 0 errors in 11.08s.


### Context & Goals
Addressing the user's strategic feedback analyzing `https://hocthatgioi.vn/`:
- Restructure product architecture into dedicated independent studios: Dedicated A4 Exam Studio (`/soan-de`) and Slide Presentation Studio (`/slides`) linked from the Homepage, freeing the Drawing Workspace (`/workspace`) to focus 100% on high-performance mathematical drawing and 3D modeling.
- Deliver an instant Sketch-to-3D transformation workflow where hand-drawn shapes can be rotated 360° in WebGL 3D, colored freely on any face, and sliced with planes.

### Key Technical Changes
1. **Product Hub & Dedicated Studios:**
   - Created `apps/web/src/pages/exam/ExamStudioPage.tsx` at route `/soan-de` with Word (.doc) and PDF export.
   - Created `apps/web/src/pages/slides/SlideStudioPage.tsx` at route `/slides` with 16:9 slides, KaTeX formulas, and 3D model launch.
   - Updated `LandingPage.tsx` and `Navbar.tsx` with clear cards and navigation links.
2. **Instant Sketch-to-3D Extrusion & Orbit:**
   - Added `🎲 Xoay 3D Khối Vừa Vẽ (Mổ Xẻ & Tô Màu Mặt)` button in `VectorDrawingCanvas.tsx` to automatically extrude and launch into 3D.
   - Enhanced `GeometryWorkspace.tsx` so clicking any face in 3D automatically opens the Face Coloring Ribbon.
3. **Verification:**
   - Headless Edge CDP: `htg_01_homepage_ecosystem.png`, `htg_02_exam_studio_page.png`, `htg_03_slide_studio_page.png`, `htg_04_sketch_to_3d_extruded.png`.
   - Production build `npm run build --prefix apps/web` passed 100% with 0 errors.



## [2026-11-09] Multi-Board Persistence, Fast Geometry Construction Ribbon, 3D Line Drawing & Intelligent AI Math Solver

### 1. Multi-Board Workspace & Permanent Persistence
- Implemented multi-board tabs at bottom-left matching user specifications: `Bảng 1`, `Bảng 2`, `Bảng 3` with `+` button.
- Integrated `localStorage` debounced auto-save (`ch_edtech_drawing_boards_v2`), eliminating any risk of drawing loss on refresh or navigation.
- Independent vector documents per board tab with seamless switching, adding, deleting, and renaming.

### 2. Fast Geometric Construction Ribbon
- Created `apps/web/src/core/drawing/geometricHelpers.ts` for instant 1-click textbook geometric constructions:
  - ⟂ Đường cao ($AH \perp BC$) with orthogonal projection and right-angle marker `∟`.
  - ⊾ Trung tuyến ($AM$) with midpoint marker $M$.
  - ∡ Phân giác ($AD$) based on angle bisector theorem.
  - ◯ Đường tròn ngoại tiếp (Circumcircle) with 3-point solver $(O, R)$.
  - ◎ Đường tròn nội tiếp (Incircle) with incenter solver $(I, r)$.

### 3. 3D Line Drawing Attached Directly to Polyhedron Solid
- Created `Connect3DSegmentModal.tsx` allowing arbitrary connections between any two vertices in 3D space ($S, A, B, C, D, M, O...$).
- Added choice of line style (Solid `—` or Dashed `- -` for hidden edges) and 6-color palette.
- Created `AddAuxPoint3DModal.tsx` for adding midpoints, ratio points, and centroids on any 3D edge.
- Connected segments directly to Three.js `segmentsGroupRef` and topological polyhedron model, ensuring $360^\circ$ synchronized orbit rotation without drift.

### 4. Intelligent Mathematical AI Assistant & Solver
- Enhanced `AiMathematicalPlanner` with offline-capable, rigorous textbook-grade solver:
  - 3D Geometry: Pyramid volume $V = \frac{1}{3} B h$, line-plane angle $\angle(SC, ABCD)$, and distances.
  - 2D Geometry: Complete coordinate derivations, area, and circumradius.
  - Calculus: Monotonicity intervals, critical points, and function plotting.
- "Chấp nhận & Dựng hình (Apply)" translates AI suggestions into transactional geometric commands directly onto the board or 3D scene.

---

## 2026-11-09: Milestone 11 — 3D Label Rigid Locking, Coordinate Alignment & Interactive CAD Snapping

### 1. Root Causes & Engineering Solutions
- **Issue 1 (Labels Jumping & Drifting "hình nhảy loạn xạ"):**
  - Root cause: Tailwind `transition-all` on projected label container caused 150ms CSS transition interpolation delays during OrbitControls camera movement, making labels float away from vertices like drifting balloons. Furthermore, `setState` was invoked at 60 FPS in `requestAnimationFrame`.
  - Fix: Eliminated `transition-all` completely. Implemented direct GPU-accelerated subpixel transforms (`translate3d`) directly inside the render loop with zero React re-render overhead. Container dimensions are dynamically re-calculated each frame, locking labels 1:1 to 3D vertices at all speeds.
- **Issue 2 (Two Conflicting Models Overlapping in 3D):**
  - Root cause: `PYRAMID_ABCD_PRESET` contained legacy skewed 2D projection numbers ($S$ at $[0.4, 4, -0.25]$, $C$ at $[2.8, 0, 1.5]$) while `Polyhedron.createRegularSquarePyramid` had true symmetrical coordinates ($S$ at $[0, 4.5, 0]$), creating two misaligned wireframes and a detached altitude line.
  - Fix: Standardized single source of truth for all 4 presets (`pyramid`, `tetrahedron`, `cuboid`, `prism`). Symmetrical base is centered at $(0, 0, 0)$, apex $S$ is at $(0, 4.5, 0)$, and altitude $SO$ is perfectly coincident with the vertical Y-axis.
- **Issue 3 (Direct 3D CAD Drawing Friction "chưa vẽ trực tiếp được"):**
  - Root cause: Default tool was locked to `orbit`, which prevented click handling. Selecting tiny 0.08 sphere meshes required pixel-perfect accuracy, and missing by 2px immediately canceled selection.
  - Fix: Implemented 24px screen-space magnetic point snapping with a glowing golden halo. Added magnetic edge raycasting to automatically place auxiliary point $M$ on edges. Added live 3D dashed rubberband preview line connecting start point to mouse cursor. Added clean click vs orbit drag detection (< 6px movement) and Escape key cancellation.

### 2. Verification
- `npm run build --prefix apps/web` passed with 0 errors.
- Automated Edge CDP test suite captured:
  - `verify_3d_realtime.png`: Symmetrical, perfectly centered pyramid with rigidly locked badges ($S, A, B, C, D$).
  - `verify_3d_with_aux_and_diagonals.png`: Orbiting camera with auxiliary midpoint $M$, altitude $SO$, and base diagonals $AC, BD$ staying 100% attached to geometry.
  - `verify_3d_segment_tool_active.png`: Interactive 3D CAD segment connection modal and live viewport drawing.

### 1. Root Cause Identification & Mathematical Solutions
- **Issue 1:** When converting 2D drawings to 3D, auxiliary lines ($AC, BD, SO, MC, MO$) were dropped because `extractSketchGeometry` sorted all non-apex vertices purely by distance from base centroid, incorrectly classifying edge points (like $M$ on $SB$) as base polygon vertices.
  - **Fix:** Enhanced vertex topological classification. First checks for explicit base polygon; if absent, separates lateral edge-interpolated points ($0.15 < t < 0.85$ to line $S-V$) before computing base convex hull.
  - Interpolates 3D coordinates of edge point $M$ as $M = (1-t)S + tB$, and preserves 100% of auxiliary segments in `poly.edges` and `doc.segments`.
- **Issue 2:** Drawing in 3D produced a flat red screen scribble because `GeometryCanvas3D.tsx` contained a 2D HTML5 canvas overlay.
  - **Fix:** Removed 2D HTML5 canvas overlay entirely. Implemented true 3D CAD drawing with Three.js Raycaster Line threshold snapping. Clicking on an edge creates a 3D vertex $M$ directly on the mesh, and connecting to any vertex creates a true 3D cylinder/line segment rotating $360^\circ$ synchronously.
- **Issue 3:** Drawing from scratch on 2D board took too much time for teachers.
  - **Fix:** Added 1-Click SGK Wireframe Stamps Bar (`📐 Chóp S.ABCD (SO, AC, BD)`, `📐 Chóp SA ⊥ đáy`, `📐 Tứ diện S.ABC`) to drop complete textbook figures in 0.1s.
- **Issue 4:** Landing page feature section looked like an imitation of competitor sites.
  - **Fix:** Redesigned `LandingPage.tsx` with CH EdTech Matrix: 4 Deep Scientific Engineering Pillars (Analytical 3D Engine, Topology CAD, AI CAS Engine, Academic Studio).

### 2. Verification
- `npm run build --prefix apps/web` passed in 14.12s (0 errors).
- Automated Edge CDP script captured:
  - `verify_2d_sgk_stamp.png`: 2D instant SGK stamp with crisp labels and dashed lines.
  - `verify_3d_reconstructed_scene.png`: 3D solid retaining all 6 vertices ($S, A, B, C, D, O$) and 11 segments ($AC, BD, SO$ altitude).
  - `verify_3d_with_aux_M.png`: Point $M$ on edge $SA$ in 3D.
  - `verify_landing_scientific_matrix.png`: Revamped master landing page.

---

## 2026-11-09: Milestone 12 — Dynamic 3D Cutting Plane, Real-Time Dissection & Split Solids, and Textbook Slicing Problems Library

### 1. Requirements & Core Features Implemented
- **Dynamic 3D Cutting Plane & Real-Time Sweep ("Mặt phẳng chạy qua rồi cắt hình"):**
  - Integrated interactive semi-transparent Cyan plane $(\alpha)$ with glowing boundary line in Three.js WebGL.
  - Added continuous *Auto-Sweep Animation*: plane $(\alpha)$ smoothly oscillates up and down between $15\% \leftrightarrow 85\%$ height, dynamically morphing the amber cross-section polygon cap at 60 FPS in real-time.
  - Live Mathematical HUD displays polygon shape, vertex count, 3D surface area ($S_{\text{thiết diện}}$), and volume ratios ($\frac{V_1}{V_2}$).
- **Physical Solid Dissection & Separation ("Chia cắt xẻ hình được"):**
  - Implemented dynamic 3D physical split offset along the plane normal vector: $\Delta \vec{v} = \vec{n} \cdot \text{splitSeparation} \cdot 1.5$.
  - Upper half of the polyhedron is lifted into the air, revealing internal solid amber cross-section caps on both the lower truncated base and upper lifted pyramid.
  - Added *Auto Split Animation* for pedagogical demonstrations.
- **Classic Textbook Slicing Problems Library (`ClassicSlicingProblemsModal.tsx`):**
  - Built 1-click library containing 6 iconic Vietnamese High School curriculum problems (Hình học 11 - 12 CT Mới: KNTT, Cánh Diều, CTST):
    1. Thiết diện song song với mặt đáy qua trung điểm chiều cao ($h = 0.5$, $V_1/V = 1/8$).
    2. Định lý tỉ số thể tích Simson cho tứ diện: $\frac{V_{S.MNP}}{V_{S.ABC}} = \frac{SM}{SA} \cdot \frac{SN}{SB} \cdot \frac{SP}{SC} = 0.25$.
    3. Thiết diện mặt phẳng xiên góc $\theta = 30^\circ$ qua tâm khối.
    4. Mổ xẻ và tách rời hai nửa khối đa diện trong không gian 3D.
    5. Thiết diện qua lăng trụ đứng tam giác $ABC.A'B'C'$.
    6. Thiết diện lục giác đều khi cắt khối lập phương.
  - 1-Click Apply: automatically configures solid, camera angle, cutting plane, and split separation.

### 2. Verification
- Production build: `npm run build --prefix apps/web` passed in 3.75s (0 errors).
- Automated Edge CDP visual tests captured:
  - `verify_3d_slicing_plane_active.png`: Cyan glowing cutting plane $(\alpha)$ and amber cross-section at $y = 50\% H$.
  - `verify_3d_dissected_split.png`: Upper and lower halves physically separated in 3D space with dual internal caps.
  - `verify_3d_textbook_modal.png`: Slicing problems library with mathematical derivations.
  - `verify_3d_simson_volume_ratio.png`: Simson theorem applied to tetrahedron $S.ABC$ with verified $\frac{V_1}{V} = 0.25$.

