import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { Vector2 } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { CURVE_DIVISIONS } from '../outline'

const svg = readFileSync(resolve(__dirname, '../../../../public/LogoDark.svg'), 'utf8')
const paths = new SVGLoader().parse(svg).paths
const fillOf = (path: (typeof paths)[number]) =>
  (path.userData as { style?: { fill?: string } } | undefined)?.style?.fill
const outlines = paths.flatMap((path) =>
  path.toShapes().map((shape) => shape.extractPoints(CURVE_DIVISIONS).shape as Vector2[])
)

/** Count direction reversals (zig-zags) along a closed outline: stair-steps and spikes show up as many. */
function zigZags(points: Vector2[]): number {
  let count = 0
  for (let i = 0; i < points.length; i++) {
    const a = points[(i - 1 + points.length) % points.length]
    const b = points[i]
    const c = points[(i + 1) % points.length]
    const cross = (b.x - a.x) * (c.y - b.y) - (b.y - a.y) * (c.x - b.x)
    const d = points[(i + 2) % points.length]
    const nextCross = (c.x - b.x) * (d.y - c.y) - (c.y - b.y) * (d.x - c.x)
    if (Math.abs(cross) > 1e-6 && Math.abs(nextCross) > 1e-6 && Math.sign(cross) !== Math.sign(nextCross)) count++
  }
  return count
}

describe('3D logo outlines (public/LogoDark.svg)', () => {
  it('draws every shape as a fill, so the extrusion keeps all of them', () => {
    // The scene skips unfilled paths: a stroke-only shape would vanish in 3D.
    expect(paths.every((path) => !!fillOf(path) && fillOf(path) !== 'none')).toBe(true)
    expect(outlines.length).toBeGreaterThanOrEqual(18)
  })

  it('has smooth outlines with no traced stair-steps', () => {
    // A traced outline zig-zags dozens of times. Clean ones only change
    // curvature where the artwork does: the wing's S-curve, the brackets' corner.
    for (const outline of outlines) expect(zigZags(outline)).toBeLessThanOrEqual(4)
  })
})
