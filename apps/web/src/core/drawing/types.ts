// ==============================================================================
// CH EdTech — Mathematical Drawing & Precision Geometry Core Types
// ==============================================================================

export type ToolCategory =
  | 'select'
  | 'draw'
  | 'paths'
  | 'shapes'
  | 'geometry'
  | 'transform'
  | '3d'
  | 'measure'
  | 'annotation';

export type DrawingToolType =
  // Selection & Navigation
  | 'select'           // Object Selection & Transform (V)
  | 'hand'             // Hand Pan Tool (H / Space) - Di chuyển không gian vẽ
  | 'direct_select'    // Node & Path Editing (A)
  | 'lasso_select'     // Freeform Lasso Selection
  | 'box_select'       // Marquee Box Selection
  // Freehand Drawing
  | 'pen'              // Clean Vector Pen (P)
  | 'pencil'           // Textured Pencil
  | 'brush'            // Artistic Calligraphic Brush (B)
  | 'marker'           // Semi-transparent Marker
  | 'highlighter'      // Broad Highlighter
  | 'technical_pen'    // Constant-width Technical Pen
  | 'eraser'           // Object & Vector Stroke Eraser (E)
  | 'text'             // Text & Math Note Tool (T)
  // Paths & Curves
  | 'bezier_pen'       // Cubic Bézier Curve Pen with Tangents
  | 'polyline'         // Connected Straight Segments
  | 'arc_path'         // 3-Point Circular Arc
  | 'smooth_curve'     // Spline Interpolation Curve
  // Geometric Shapes
  | 'shape_rect'       // Rectangle / Square
  | 'shape_rounded_rect' // Rounded Rectangle
  | 'shape_circle'     // Circle (Center + Radius / 2-Points)
  | 'shape_triangle'   // Triangle
  | 'shape_ellipse'    // Ellipse
  | 'shape_plane'      // Mặt phẳng không gian (Hình bình hành nghiêng chuẩn 3D)
  | 'shape_polygon'    // Regular N-gon (Triangle, Pentagon, Hexagon)
  | 'shape_star'       // Star Polygon
  | 'shape_line'       // Simple Line
  // Precision Geometry
  | 'geom_point'       // Coordinate Point A(x, y)
  | 'geom_segment'     // Constrained Segment AB
  | 'geom_line'        // Infinite Line (AB)
  | 'geom_ray'         // Ray [AB)
  | 'geom_circle'      // Circle (O, R)
  | 'geom_midpoint'    // Midpoint of Segment or 2 Points
  | 'geom_perpendicular' // Perpendicular Line to Line through Point
  | 'geom_parallel'    // Parallel Line to Line through Point
  | 'geom_tangent'     // Tangent Line to Circle
  | 'geom_angle'       // Directed / Measured Angle
  // 3D Modeling from Sketch
  | 'sketch_plane'     // Select Sketch Workplane (XY, XZ, YZ)
  | 'extrude_solid'    // Extrude 2D Closed Profile to 3D Polyhedron
  | 'revolve_solid'    // Revolve 2D Profile around Axis
  // Measurement
  | 'measure_dist'     // Distance / Length
  | 'measure_angle'    // Angle in Degrees / Radians
  | 'measure_area'     // Polygon / Circle Area
  | 'measure_coords';  // Coordinate Inspector Probe

export type NodeType = 'corner' | 'smooth' | 'symmetric';

export interface Vector2D {
  x: number;
  y: number;
}

export interface PathPoint extends Vector2D {
  pressure?: number;   // Stylus / Touch pressure (0.0 - 1.0)
  time?: number;       // Milliseconds timestamp
}

export interface BezierNode extends Vector2D {
  id: string;
  handleIn: Vector2D;   // Control point relative or absolute
  handleOut: Vector2D;  // Control point relative or absolute
  type: NodeType;       // 'corner' = independent handles, 'smooth' = collinear, 'symmetric' = collinear & equal length
  isSelected?: boolean;
}

export interface StrokeStyle {
  color: string;
  width: number;
  opacity: number;
  dashArray?: number[];
  lineCap: 'round' | 'butt' | 'square';
  lineJoin: 'round' | 'bevel' | 'miter';
  penPreset?: 'ballpoint' | 'fountain' | 'chalk' | 'highlighter';
}

export interface FillStyle {
  color: string;
  opacity: number;
  enabled: boolean;
}

export interface Transform2D {
  x: number;          // Translate X
  y: number;          // Translate Y
  scaleX: number;     // Scale X
  scaleY: number;     // Scale Y
  rotation: number;   // Angle in radians
}

export interface BoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  centerX: number;
  centerY: number;
}

// -----------------------------------------------------------------------------
// Drawing Objects
// -----------------------------------------------------------------------------

export interface BaseDrawingObject {
  id: string;
  name: string;
  layerId: string;
  visible: boolean;
  locked: boolean;
  zIndex: number;
  stroke: StrokeStyle;
  strokePattern?: 'solid' | 'dashed' | 'dotted';
  fill?: FillStyle;
  transform: Transform2D;
  boundingBox?: BoundingBox;
}

export interface FreehandStrokeObject extends BaseDrawingObject {
  type: 'freehand_stroke';
  tool: 'pen' | 'pencil' | 'brush' | 'marker' | 'highlighter' | 'technical_pen';
  rawPoints: PathPoint[];
  smoothedPoints?: Vector2D[];
  isClosed?: boolean;
}

export interface BezierPathObject extends BaseDrawingObject {
  type: 'bezier_path';
  nodes: BezierNode[];
  isClosed: boolean;
}

export interface ShapeObject extends BaseDrawingObject {
  type: 'shape';
  shapeType: 'rect' | 'rounded_rect' | 'circle' | 'ellipse' | 'polygon' | 'star' | 'line';
  params: {
    width?: number;
    height?: number;
    radius?: number;
    radiusX?: number;
    radiusY?: number;
    cornerRadius?: number;
    sides?: number;       // For polygon
    vertices?: Vector2D[]; // Explicit editable vertices [A, B, C, D, E...]
    vertexLabels?: string[]; // Labels ['A', 'B', 'C', 'D', 'E'...]
    pointsCount?: number; // For star
    innerRadius?: number; // For star
    x1?: number;
    y1?: number;
    x2?: number;          // For line
    y2?: number;          // For line
    dashed?: boolean;
  };
}

export interface TextObject extends BaseDrawingObject {
  type: 'text';
  text: string;
  fontSize: number;
  fontFamily: string;
  fontWeight?: string;
  fillColor: string;
  width?: number;
  height?: number;
}

export interface ImageOverlayObject extends BaseDrawingObject {
  type: 'image_overlay';
  imageDataUrl: string;
  width: number;
  height: number;
}

export interface PrecisionGeometryObject extends BaseDrawingObject {
  type: 'precision_geometry';
  geomType:
    | 'point'
    | 'segment'
    | 'line'
    | 'circle'
    | 'midpoint'
    | 'perpendicular'
    | 'parallel'
    | 'tangent'
    | 'angle';
  parentIds: string[];
  label: string;
  mathData: {
    x?: number;
    y?: number;
    p1?: Vector2D;
    p2?: Vector2D;
    center?: Vector2D;
    radius?: number;
    angleDeg?: number;
    equation?: string;
  };
}

export type AnyDrawingObject =
  | FreehandStrokeObject
  | BezierPathObject
  | ShapeObject
  | PrecisionGeometryObject
  | TextObject
  | ImageOverlayObject;

// -----------------------------------------------------------------------------
// Layers & Document Model
// -----------------------------------------------------------------------------

export interface DrawingLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
  opacity: number;
  objectIds: string[];
}

export interface DrawingDocument {
  id: string;
  title: string;
  version: string;
  layers: DrawingLayer[];
  objects: Record<string, AnyDrawingObject>;
  activeLayerId: string;
  selectedIds: string[];
  activeNodeId?: { objectId: string; nodeId: string; handle?: 'anchor' | 'in' | 'out' } | null;
  workplane: 'XY' | 'XZ' | 'YZ';
  boardColor?: string;
}

// -----------------------------------------------------------------------------
// Sketch to Geometry Recognition Result
// -----------------------------------------------------------------------------

export interface SketchRecognitionResult {
  recognized: boolean;
  type: 'segment' | 'triangle' | 'rect' | 'circle' | 'polygon';
  confidence: number; // 0.0 to 1.0
  detectedVertices?: Vector2D[];
  convertedObject?: AnyDrawingObject;
  description: string;
}

