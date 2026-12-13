import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { ShapeUtils, type Vector2 } from 'three'
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js'
import { cleanOutline, type Point } from '../outline'

const svg = readFileSync(resolve(__dirname, '../../../../public/LogoDark.svg'), 'utf8')
const outlines = new SVGLoader()
  .parse(svg)
  .paths.flatMap((path) => path.toShapes().map((shape) => shape.extractPoints(1).shape as Vector2[]))

/** Count direction reversals (zig-zags) along a closed outline: stair-steps and spikes show up as many. */
function zigZags(points: Point[]): number {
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
  it('parses every filled shape of the logo', () => {
    expect(outlines.length).toBeGreaterThanOrEqual(18)
  })

  it('keeps each shape’s size while removing the traced stair-steps', () => {
    for (const raw of outlines) {
      const clean = cleanOutline(raw)
      const before = Math.abs(ShapeUtils.area(raw))
      const after = Math.abs(ShapeUtils.area(clean.map((p) => ({ x: p.x, y: p.y }) as Vector2)))
      // Same footprint within 3%: the clean-up smooths edges, it does not reshape.
      expect(Math.abs(after - before) / before).toBeLessThan(0.03)
      // The traced outlines zig-zag dozens of times (stair-steps, spikes). Clean
      // ones only change curvature where the artwork really does: the brackets'
      // inner corner and the wing's S-curve (up to 4 inflections).
      expect(zigZags(clean)).toBeLessThanOrEqual(Math.min(4, zigZags(raw)))
    }
  })
})
