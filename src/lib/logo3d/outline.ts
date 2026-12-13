/**
 * Outline clean-up for the 3D logo.
 *
 * `public/LogoDark.svg` was traced from a PNG, so every outline is a chain of
 * 1–2 unit pixel stair-steps with tiny spikes. Extruded and bevelled, those
 * steps turn into visible bumps along the sides. Each closed outline is first
 * simplified (Ramer–Douglas–Peucker) to drop the steps, then its corners are
 * rounded with a bounded Chaikin pass, so straight edges stay straight and
 * the rounded bar ends come out smooth.
 */

export type Point = { x: number; y: number }

/** Max deviation (SVG units) a removed point may have from the simplified edge. */
export const SIMPLIFY_TOLERANCE = 1.6
/** Corner-cutting passes and the longest cut per pass (SVG units). */
export const SMOOTH_ITERATIONS = 3
export const SMOOTH_MAX_CUT = 3.5

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x
  const dy = b.y - a.y
  const lengthSq = dx * dx + dy * dy
  if (lengthSq === 0) return Math.hypot(p.x - a.x, p.y - a.y)
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.y - a.y) * dy) / lengthSq))
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy))
}

/** Ramer–Douglas–Peucker on an open polyline (keeps both ends). */
function simplifyOpen(points: Point[], tolerance: number): Point[] {
  if (points.length < 3) return points.slice()
  const keep = new Uint8Array(points.length)
  keep[0] = 1
  keep[points.length - 1] = 1
  const stack: [number, number][] = [[0, points.length - 1]]
  while (stack.length) {
    const [start, end] = stack.pop()!
    let farthest = -1
    let farthestDistance = tolerance
    for (let i = start + 1; i < end; i++) {
      const d = distanceToSegment(points[i], points[start], points[end])
      if (d > farthestDistance) {
        farthestDistance = d
        farthest = i
      }
    }
    if (farthest >= 0) {
      keep[farthest] = 1
      stack.push([start, farthest], [farthest, end])
    }
  }
  return points.filter((_, i) => keep[i])
}

/** Drop a repeated closing point and consecutive duplicates. */
function dedupe(points: Point[]): Point[] {
  const out: Point[] = []
  for (const p of points) {
    const last = out[out.length - 1]
    if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 1e-6) out.push(p)
  }
  if (out.length > 1 && Math.hypot(out[0].x - out[out.length - 1].x, out[0].y - out[out.length - 1].y) <= 1e-6) {
    out.pop()
  }
  return out
}

/**
 * Simplify a closed outline. It is split at the point farthest from the
 * first one, so each half is simplified as an open polyline.
 */
export function simplifyClosed(points: Point[], tolerance = SIMPLIFY_TOLERANCE): Point[] {
  const ring = dedupe(points)
  if (ring.length < 4) return ring
  let split = 0
  let best = -1
  for (let i = 1; i < ring.length; i++) {
    const d = Math.hypot(ring[i].x - ring[0].x, ring[i].y - ring[0].y)
    if (d > best) {
      best = d
      split = i
    }
  }
  const first = simplifyOpen(ring.slice(0, split + 1), tolerance)
  const second = simplifyOpen([...ring.slice(split), ring[0]], tolerance)
  return [...first.slice(0, -1), ...second.slice(0, -1)]
}

/**
 * Chaikin corner cutting on a closed outline, with each cut capped at
 * `maxCut`. The cap keeps long straight edges straight: only their last few
 * units bend into the corner, instead of a quarter of their length.
 */
export function smoothClosed(points: Point[], iterations = SMOOTH_ITERATIONS, maxCut = SMOOTH_MAX_CUT): Point[] {
  let ring = points
  for (let pass = 0; pass < iterations; pass++) {
    const next: Point[] = []
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i]
      const b = ring[(i + 1) % ring.length]
      const length = Math.hypot(b.x - a.x, b.y - a.y)
      if (length === 0) continue
      const cut = Math.min(0.25, maxCut / length)
      next.push(
        { x: a.x + (b.x - a.x) * cut, y: a.y + (b.y - a.y) * cut },
        { x: b.x - (b.x - a.x) * cut, y: b.y - (b.y - a.y) * cut }
      )
    }
    ring = next
  }
  return ring
}

/** Full clean-up: drop the traced stair-steps, then round the corners. */
export function cleanOutline(points: Point[]): Point[] {
  const simplified = simplifyClosed(points)
  return simplified.length < 3 ? simplified : smoothClosed(simplified)
}
