export type CurveSegment =
  | { type: "line"; to: [number, number] }
  | { type: "quadratic"; control: [number, number]; to: [number, number] }
  | {
      type: "cubic";
      control1: [number, number];
      control2: [number, number];
      to: [number, number];
    };

export type ContourRole = "outer" | "hole";

export interface CanonicalContour {
  id: string;
  role: ContourRole;
  start: [number, number];
  segments: CurveSegment[];
  /**
   * NOTE: `closed: true` is declarative, not structurally enforced.
   * The type system cannot guarantee that the final segment's `to`
   * returns to `start`. Therefore CONTOUR_IS_CLOSED must be the first
   * invariant implemented in v0.1:
   *   distance(lastSegment.to, start) <=
   *     DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM
   * This strict fixture-integrity threshold is distinct from floating-point
   * epsilon, curve-length approximation tolerance, and evidence-based
   * manufacturing tolerance; see `src/tolerances.ts` and
   * `docs/PHASE_0_PROTOCOL.md`.
   */
  closed: true;
}

export interface CanonicalShape {
  id: string;
  units: "mm";
  contours: CanonicalContour[];
  metadata?: Record<string, unknown>;
}

export interface PatternParameters {
  finishedHeightMm: number;
  depthMm: number;
  seamAllowanceMm: number;
}

export interface InvariantFinding {
  code: string;
  severity: "error" | "warning";
  message: string;
  measured?: number;
  expected?: number;
  /** Finding-specific threshold; this is not a project-wide generic tolerance. */
  tolerance?: number;
}
