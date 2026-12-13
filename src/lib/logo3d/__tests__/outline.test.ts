import { describe, expect, it } from 'vitest'
import { cleanOutline, simplifyClosed, smoothClosed, type Point } from '../outline'

/** A 200 × 40 bar whose long top edge is traced as 1-unit stair-steps with spikes. */
function steppedBar(): Point[] {
  const top: Point[] = []
  for (let x = 0; x <= 200; x += 2) {
    top.push({ x, y: 0 }, { x: x + 1, y: x % 8 === 0 ? 1 : 0 })
  }
  return [...top, { x: 200, y: 40 }, { x: 0, y: 40 }, { x: 0, y: 0 }]
}

/** Largest distance of any point from the line y = 0, over points near that edge. */
const topEdgeDeviation = (points: Point[]) =>
  Math.max(...points.filter((p) => p.y < 20 && p.x > 10 && p.x < 190).map((p) => Math.abs(p.y)))

describe('logo outline clean-up', () => {
  it('removes traced stair-steps and spikes, keeping the real corners', () => {
    const simplified = simplifyClosed(steppedBar())
    expect(simplified).toHaveLength(4)
    expect(simplified).toEqual(
      expect.arrayContaining([
        { x: 0, y: 0 },
        { x: 200, y: 40 },
        { x: 0, y: 40 },
      ])
    )
  })

  it('rounds corners without bending long straight edges', () => {
    const square: Point[] = [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 100, y: 100 },
      { x: 0, y: 100 },
    ]
    const smooth = smoothClosed(square, 3, 3.5)
    expect(smooth.length).toBe(4 * 2 ** 3)
    // Each pass cuts at most 3.5 units, so the rounding stays within ~10 units
    // of each corner: any point away from the corners lies exactly on an edge.
    smooth
      .filter((p) => p.x > 10 && p.x < 90)
      .forEach((p) => expect(Math.min(Math.abs(p.y), Math.abs(p.y - 100))).toBeCloseTo(0, 6))
    // No point leaves the original square (corner cutting only moves inward).
    smooth.forEach((p) => {
      expect(p.x).toBeGreaterThanOrEqual(0)
      expect(p.x).toBeLessThanOrEqual(100)
      expect(p.y).toBeGreaterThanOrEqual(0)
      expect(p.y).toBeLessThanOrEqual(100)
    })
  })

  it('leaves a smooth outline with no bumps along the stepped edge', () => {
    const clean = cleanOutline(steppedBar())
    expect(topEdgeDeviation(clean)).toBeLessThan(0.01)
  })

  it('drops a repeated closing point', () => {
    const ring = simplifyClosed([
      { x: 0, y: 0 },
      { x: 10, y: 0 },
      { x: 10, y: 10 },
      { x: 0, y: 10 },
      { x: 0, y: 0 },
    ])
    expect(ring).toHaveLength(4)
  })
})
