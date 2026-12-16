import { describe, expect, it } from 'vitest'
import { arrowHead, growShape, isShapeWorthKeeping, noteSketch, pointOnImage, startShape } from '../utils/sketch'

describe('sketch shapes', () => {
  it('should grow a box from where it began whichever way it is dragged', () => {
    const box = startShape('box', '#f00', { x: 100, y: 100 })

    expect(growShape(box, { x: 100, y: 100 }, { x: 40, y: 160 })).toMatchObject({ x: 40, y: 100, w: 60, h: 60 })
  })

  it('should drop a click that never moved, and keep a real mark', () => {
    const at = { x: 10, y: 10 }

    expect(isShapeWorthKeeping(startShape('box', '#f00', at))).toBe(false)
    expect(isShapeWorthKeeping(growShape(startShape('arrow', '#f00', at), at, { x: 60, y: 10 }))).toBe(true)
  })

  it("should place the pointer in the screenshot's own pixels", () => {
    const point = pointOnImage(
      { clientX: 150, clientY: 75 },
      { left: 50, top: 25, width: 200, height: 100 },
      { width: 1000, height: 500 },
    )

    expect(point).toEqual({ x: 500, y: 250 })
  })

  it("should point an arrow's head back along it", () => {
    const [left, right] = arrowHead({ x: 0, y: 0 }, { x: 100, y: 0 }, 4)

    expect(left.x).toBeLessThan(100)
    expect(right.x).toBeLessThan(100)
    expect(Math.sign(left.y)).toBe(-Math.sign(right.y))
  })

  it('should read a kept drawing, and nothing from an empty one', () => {
    expect(noteSketch({ width: 10, height: 10, shapes: [] })).toEqual({ width: 10, height: 10, shapes: [] })
    expect(noteSketch({})).toBeNull()
  })
})
