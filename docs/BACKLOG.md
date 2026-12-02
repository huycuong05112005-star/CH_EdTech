# Project Backlog – Milestone 3 (3D Geometry Deconstruction Studio)

## Epic: 3D Geometry Deconstruction Studio

- **Feature F‑M3‑01 – Exploded View Engine**
  - Description: Implement algorithm to compute exploded view vectors for faces, edges, and solid components based on topology.
  - Acceptance Criteria:
    - User can toggle "Exploded View" and adjust global distance slider.
    - Individual faces can be exploded via UI handle.
    - State persists in `.chmath` document.
    - Unit tests for face adjacency extraction and vector calculation.

- **Feature F‑M3‑02 – Face Selection & Disassembly UI**
  - Description: UI panel to select one or multiple faces, enable drag‑along normal direction, display original color/label.
  - Acceptance Criteria:
    - Click on a face highlights it and shows controls.
    - Multiple selection via Shift‑click.
    - Reset button restores original geometry.
    - Integration with Geometry Core's `SolidGeometry` solver.

- **Feature F‑M3‑03 – Unfolding (Net) Engine**
  - Description: Compute hinge rotations for a spanning‑tree of faces, generate 2‑D layout, animate via slider.
  - Acceptance Criteria:
    - Automatic generation of a valid unfolding tree.
    - Slider controls unfold percentage from 0 % (3‑D) to 100 % (flat net).
    - Detect and report overlapping faces.
    - Provide alternative unfold trees when multiple exist.
    - Unit tests for hinge rotation math and overlap detection.

- **Feature F‑M3‑04 – Cross‑Section Plane Tool**
  - Description: Interactive plane widget to cut solids, display intersection polygon, compute area.
  - Acceptance Criteria:
    - Plane can be translated/rotated via gizmo.
    - Real‑time update of intersection geometry.
    - Area displayed in inspector.
    - Works for convex and concave solids.
    - Tests for intersection algorithm correctness.

- **Feature F‑M3‑05 – Measurement Suite**
  - Description: Length, angle, area, volume measurement tools tied to selected entities.
  - Acceptance Criteria:
    - Measurements update dynamically as objects move.
    - Display results with configurable precision.
    - Exportable as part of notebook.

- **Feature F‑M3‑06 – Construction Animation Recorder**
  - Description: Record user actions (tool usage, transformations) into a timeline, playback controls.
  - Acceptance Criteria:
    - Record, pause, rewind, speed control.
    - Export animation as JSON steps.
    - Integration with notebook for embedding.

---

## Tasks (Example)
- `Task‑M3‑001`: Design data structures for face adjacency (extend `SolidGeometry.ts`).
- `Task‑M3‑002`: Implement exploded view vector calculation.
- `Task‑M3‑003`: UI component `ExplodedViewControls.tsx`.
- `Task‑M3‑004`: Unit test `explodedView.test.ts`.
- `Task‑M3‑005`: Integrate unfolding engine with `WorkspaceDocument`.
- `Task‑M3‑006`: Add API endpoints for saving/deleting exploded view presets.

---

## Milestones
- **M3‑Alpha (2 weeks)**: Core topology extraction, exploded view calculation, basic UI.
- **M3‑Beta (4 weeks)**: Unfolding engine, cross‑section tool, measurement suite.
- **M3‑Release (6 weeks)**: Full animation recorder, performance optimization, documentation.

---

*All tickets will be tracked in the internal issue tracker; this file serves as a high‑level overview.*
