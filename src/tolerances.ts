/** Arithmetic round-off scale; not a physical distance. */
export const FLOATING_POINT_EPSILON = Number.EPSILON;

/**
 * Maximum endpoint-to-start distance for a digitally closed contour.
 * This strict repository-fixture check is expressed in millimetres and is not
 * a cutting, sewing, snapping, or manufacturing tolerance.
 */
export const DIGITAL_CONTOUR_CLOSURE_TOLERANCE_MM = 1e-6;

/** No curve-length algorithm exists yet, so its error budget is unresolved. */
export const CURVE_LENGTH_APPROXIMATION_TOLERANCE_MM: null = null;

/** Must be replaced only with evidence recorded during Phase 0 physical tests. */
export const MANUFACTURING_TOLERANCE = "TBD_FROM_PHASE_0" as const;
