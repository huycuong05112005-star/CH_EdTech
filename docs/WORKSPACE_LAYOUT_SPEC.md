# CH EdTech — Mathematical Workspace Layout Specification

**Document Version:** 2.0  
**Status:** Approved & Implemented  
**Target:** Unified Interactive Mathematical Computing & Learning Workspace  

---

## 1. Executive Summary & Layout Principles

The CH EdTech Mathematical Workspace is designed as a focused, desktop-grade scientific workbench rather than a generic card-based dashboard. The design prioritizes:

1. **Maximum Canvas Surface Area:** The geometric viewport and graphing coordinate plane occupy ≥ 85% of the total screen space.
2. **Single Unified Navigation Shell:** Elimination of stacked/double headers; mode switches (`geometry-2d`, `geometry-3d`, `graphing-2d`, `graphing-3d`, `algebra`, `whiteboard`) reside directly in the 52px (h-13) master bar.
3. **Ergonomic Tool Rail:** Primary creation tools are anchored along the left viewport edge with clear visual grouping (Select -> Creation -> Auxiliary -> Measurement).
4. **Context-Aware Dynamic Inspector:** Anchored on the right edge (280px-320px width), collapsible to 0px, revealing only properties relevant to the active selection.
5. **Real-time Status Bar:** Anchored at the bottom (36px, h-9), displaying live tool feedback, snapping coordinates, and gesture shortcuts.

---

## 2. Workspace Shell Grid & Dimensions

```
+---------------------------------------------------------------------------------------------------------+
| Master Workspace Header (52px / h-13)                                                                    |
| [Brand & Mode Title]        [Mode Switcher: 2D | 3D | G-2D | G-3D | Alg | Board]     [Cmd | AI | Theme | User] |
+---------------------------------------------------------------------------------------------------------+
| [40px Sub-Action Bar (Mode-Specific: 3D Presets, Deconstruct Pills, Aux Buttons, View Angles)]          |
+-------+-----------------------------------------------------------------------------------+-------------+
| Left  |                                                                                   | Right       |
| Rail  |                                                                                   | Context     |
| Tool  |                                                                                   | Inspector   |
| (48px)|                             Primary Math Canvas Viewport                          | (300px)     |
|       |                     (Three.js WebGL / SVG Vector Core / Canvas2D)                 |             |
|       |                                                                                   |             |
|       |                                                                                   |             |
+-------+-----------------------------------------------------------------------------------+-------------+
| Bottom Guide & Status Bar (36px / h-9) [Tool Status Hint, Mouse Guide, Step Navigator]                  |
+---------------------------------------------------------------------------------------------------------+
```

### 2.1 Component Sizing Specifications

| Area | Component | Height / Width | Behavior |
| :--- | :--- | :--- | :--- |
| **Top Shell** | Master Header | `52px` (`h-13`) | Fixed, `z-index: 20`, sticky, light/dark responsive |
| **Sub Header** | 3D Auxiliary Action Bar | `40px` (`h-10`) | Rendered when `geometry-3d` is active; holds presets, explode/unfold pills |
| **Left Rail** | Creation Flyout Toolbar | `48px` (`w-12`) | Absolute floating at `left: 12px, top: 12px`, backdrop blur, rounded-lg |
| **Center** | Scientific Canvas | `flex-1` (100% remaining) | Auto-resizing viewport with pan/zoom matrix transformations |
| **Right Rail** | Context Inspector | `300px` (`w-75`) | Collapsible via toggle icon; smooth transition; tabs for Elements / Props |
| **Bottom Bar** | Guided Status Bar | `36px` (`h-9`) | Fixed bottom, shows pulse indicator, instructions, step timeline |

---

## 3. Light & Dark Theme Semantic Mapping

All workspace elements use design system variables to ensure high mathematical contrast:

| Component | Light Mode Surface | Dark Mode Surface | Text / Stroke Contrast |
| :--- | :--- | :--- | :--- |
| **Master Header** | `#ffffff` (`bg-white`) | `#0f172a` (`dark:bg-slate-900`) | `text-slate-800` / `text-slate-100` |
| **Sub Header** | `#f8fafc` (`bg-slate-50`) | `#020617` (`dark:bg-slate-950`) | Border `border-slate-200` / `border-slate-800` |
| **Left Tool Rail** | `rgba(255,255,255,0.95)` | `rgba(15,23,42,0.95)` | Active icon `bg-primary-600 text-white` |
| **2D Geometry Canvas** | `#ffffff` grid `#f1f5f9` | `#020617` grid `#1e293b` | Major axes `#94a3b8` / `#475569` |
| **3D Three.js Viewport**| `#090d16` (Deep Space) | `#020617` (True Black) | Base grid `#1e293b`, hidden edges dashed `#f59e0b` |
| **Context Inspector** | `#ffffff` | `#0f172a` | Headers `#1e293b` / `#f8fafc`, chips `#e2e8f0` / `#1e293b` |

---

## 4. Mode-Specific Panel Behaviors

1. **Geometry 2D (`geometry-2d`):**
   - Left flyout toolbar contains Point, Segment, Circle, Polygon, Angle, Compass tools.
   - Right Contextual Inspector displays element coordinates with instant live-update bindings.
   - Bottom status bar instructs the user on the next required click (e.g., "Nhấp chọn điểm thứ hai...").

2. **Geometry 3D (`geometry-3d`):**
   - Secondary action bar displays 3D model presets (Pyramid, Prism, Cube, Tetrahedron, Cylinder, Cone).
   - Deconstruction pills: `Khối 3D` (Normal), `Tách Mặt` (Exploded), `Trải Hình` (2D Unfolded Net).
   - Auxiliary 1-click generators: Midpoint `M`, Diagonals `AC, BD`, Height `SO`, Hidden line toggle, Cross-section solver.
   - Bottom step navigator allows scrubbing through sequential construction steps.

3. **Graphing 2D (`graphing-2d`):**
   - Left sidebar holds algebraic function cards ($f(x)$, $g(x)$) and parameter sliders ($a, b, c$).
   - Right main area renders high-resolution 60fps function curves with automatic root/extrema snapping.

4. **Algebra Engine (`algebra`):**
   - Quick-access scientific mathematical keypad ($\pi, e, \sqrt{}, \int, \le, \ge, \ne$).
   - Reactive variable binding table dynamically linking parameters to geometry and graphing canvases.

