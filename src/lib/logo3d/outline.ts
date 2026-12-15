/**
 * Outline sampling for the 3D logo.
 *
 * `public/LogoDark.svg` is built from clean geometry (straight edges, circular
 * fillets, Bézier curves), so its outlines need no clean-up: each curve is just
 * flattened finely enough that the extruded sides come out smooth.
 */

/** Points sampled per curve segment (arcs, Béziers) when an SVG outline is flattened. */
export const CURVE_DIVISIONS = 8
