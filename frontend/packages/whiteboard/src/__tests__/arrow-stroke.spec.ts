import { describe, expect, it } from 'vitest'
import type { ArrowElement } from '../elements/arrow/arrow-element'
import { arrowStroke } from '../elements/arrow/arrow-stroke'
import { curvedRoute } from '../elements/arrow/curved-route'

const arrow = (look: Partial<ArrowElement>): ArrowElement =>
  ({ id: 'r', type: 'arrow', x: 0, y: 0, end: { x: 100, y: 0 }, ...look }) as ArrowElement

describe('arrowStroke', () => {
  it('should draw a thin solid line in the page ink by default', () => {
    const stroke = arrowStroke(arrow({}))
    expect(stroke).toMatchObject({ width: 1.5, dasharray: undefined, flow: undefined })
  })

  it('should scale dashes with the weight', () => {
    expect(arrowStroke(arrow({ pattern: 'dashed', weight: 'thick' })).dasharray).toBe('16 14')
  })

  it('should flow a solid line in dashes, one dash and gap a beat', () => {
    const stroke = arrowStroke(arrow({ animated: true }))
    expect(stroke.dasharray).toBe('6 5.25')
    expect(stroke.flow).toBe(11.25)
  })
})

describe('curvedRoute', () => {
  it('should run from one end to the other, leaving a side square to it', () => {
    const route = curvedRoute({ at: { x: 0, y: 0 }, side: 'right' }, { at: { x: 200, y: 100 }, side: 'left' })
    expect(route[0]).toEqual({ x: 0, y: 0 })
    expect(route.at(-1)).toEqual({ x: 200, y: 100 })
    expect(route[1]!.x).toBeGreaterThan(route[1]!.y * 5)
  })
})
