# CH EdTech — Geometry Interaction Specification

**Document Version:** 2.0  
**Status:** Approved & Implemented  
**Core Engine:** `@ch-edtech/geometry-core` & WebGL / Canvas2D Render Pipelines  

---

## 1. Interaction Paradigm & Philosophy

Interactive dynamic geometry in CH EdTech follows three non-negotiable mathematical principles:

1. **Computational Decoupling:** Geometric objects are defined mathematically in coordinate space ($\mathbb{R}^2$ or $\mathbb{R}^3$) before being projected onto the screen. Rendering never invents or guesses geometric truths.
2. **Deterministic Constraint Graph (DAG):** Dependent geometric objects (e.g., circumcenter $O$, perpendicular bisectors, midpoints, unfolded faces) are recalculated topologically whenever their parent root points move.
3. **Smart Snapping & Tactile Feedback:** When the cursor approaches an existing point, segment, or intersection, the coordinate snaps within a calibrated physical radius with immediate visual confirmation.

---

## 2. Pointer & Mouse Interaction Standards

### 2.1 Viewport Navigation (Pan & Zoom)

| Action | 2D Geometry / Graphing | 3D Geometry (Three.js) | Whiteboard |
| :--- | :--- | :--- | :--- |
| **Left Click + Drag (Empty Space)** | Box selection marquee | Orbit camera rotation around scene target | Freehand pen drawing |
| **Right Click + Drag** | Canvas pan (translation) | Camera pan along viewport plane | Pan viewport |
| **Middle Click + Drag** | Canvas pan | Camera pan | Pan viewport |
| **Mouse Wheel Scroll** | Zoom in/out centered on cursor | Zoom in/out centered on focal point | Zoom canvas |
| **Touch Pinch-to-Zoom** | Native touch zoom | Native touch zoom | Native touch zoom |

### 2.2 Snapping Tolerance & Thresholds

- **Point Snapping Radius:** 14 physical pixels (`~0.3` math units at default scale).
- **Segment Snapping Radius:** 10 physical pixels.
- **Visual Cue on Snap:** Point expands from radius $5px \to 8px$ with a glowing halo ring (`#38bdf8` in 2D, `#60a5fa` in 3D).
- **Cursor State:** Transitions from `default` $\to$ `crosshair` (tool active) $\to$ `pointer` (hovering draggable point) $\to$ `grabbing` (dragging point).

---

## 3. Tool Workflow State Machines

### 3.1 Point Creation (`point`)
1. User clicks the Point icon on the tool rail or presses `P`.
2. Cursor turns into `crosshair`. Status bar displays: *"Nhấp vào bảng để đặt Điểm mới"*.
3. User moves cursor: if near an intersection, cursor snaps with a snap indicator.
4. On `pointerdown`:
   - Unique ID generated: `p_${Date.now()}`.
   - Next alphabetical label auto-assigned: `A`, `B`, `C`...
   - Node added to DAG.
   - Audio/haptic feedback triggered (if enabled).

### 3.2 Segment Creation (`segment`)
1. User clicks Segment icon or presses `S`.
2. Status bar: *"Nhấp vào điểm đầu tiên của đoạn thẳng"*.
3. User clicks Point $P_1$:
   - $P_1$ enters selected state (accent ring).
   - Rubber-band preview line follows pointer from $P_1$ to $(x_{cursor}, y_{cursor})$.
   - Status bar updates: *"Nhấp vào điểm thứ hai để hoàn thành đoạn thẳng"*.
4. User clicks Point $P_2$:
   - If user clicks empty space, a new point $P_2$ is created simultaneously.
   - Segment $(P_1, P_2)$ committed to DAG.
   - Rubber-band clears.

### 3.3 Circle from Center and Point (`circle`)
1. User clicks Circle icon or presses `C`.
2. User clicks Point $C$ (Center).
3. Live rubber-band circle expands with radius $r = \|C - (x_{cursor}, y_{cursor})\|$.
4. User clicks Point $P$ on perimeter:
   - Circle $(C, \|P - C\|)$ committed to DAG.

---

## 4. 3D Deconstruction & Unfolding (Rodrigues Rotation)

The 3D Deconstruction Studio supports continuous topological unfolding of 3D polyhedra into 2D nets:

$$\vec{v}_{rot} = \vec{v}\cos\theta + (\vec{k} \times \vec{v})\sin\theta + \vec{k}(\vec{k}\cdot\vec{v})(1 - \cos\theta)$$

- **Slider $\lambda \in [0, 1]$:**
  - $\lambda = 0$: Original closed 3D solid (S.ABCD pyramid, prism, etc.).
  - $\lambda \in (0, 1)$: Faces hinge continuously outward along their base boundary edges using the Rodrigues rotation formula.
  - $\lambda = 1.0$: Fully planar 2D net lying on the $Oxy$ plane ($z = 0$).
- **Exploded View ($d \in [0, 2]$):**
  - Faces displace radially along their face normal vectors: $\vec{x}_{face} = \vec{x}_0 + d \cdot \hat{n}_{face}$.

---

## 5. Keyboard Shortcut Standard

| Key Combo | Action | Mode |
| :--- | :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Open Quick Command Palette | All |
| `Ctrl + Z` / `Cmd + Z` | Undo last geometry action | 2D, 3D, Whiteboard |
| `Ctrl + Y` / `Cmd + Shift + Z` | Redo last undone action | 2D, 3D, Whiteboard |
| `Escape` | Cancel active creation tool, switch to `Select` | 2D, 3D |
| `Delete` / `Backspace` | Delete selected geometric entity | 2D, 3D |
| `V` | Switch to Select tool | 2D, 3D |
| `P` | Switch to Point tool | 2D, 3D |
| `S` | Switch to Segment tool | 2D, 3D |
| `C` | Switch to Circle tool | 2D |
| `O` | Reset Camera to SGK standard angle | 3D |

