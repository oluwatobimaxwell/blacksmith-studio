import { describe, expect, it } from 'vitest'
import { stackTops } from './stack-tops'

describe('stackTops', () => {
  it('should keep each card level with what it is about when they do not meet', () => {
    const tops = stackTops(
      [
        { key: 'a', top: 0 },
        { key: 'b', top: 300 },
      ],
      new Map([['a', 100]]),
      8,
    )

    expect([tops.get('a'), tops.get('b')]).toEqual([0, 300])
  })

  it('should push a card below the one above it when they would overlap', () => {
    const tops = stackTops(
      [
        { key: 'b', top: 40 },
        { key: 'a', top: 0 },
      ],
      new Map([['a', 100]]),
      8,
    )

    expect([tops.get('a'), tops.get('b')]).toEqual([0, 108])
  })
})

describe('stackTops with an active card', () => {
  it('should keep the active card level with its text and move the card above it up', () => {
    const tops = stackTops(
      [
        { key: 'a', top: 0 },
        { key: 'b', top: 40 },
      ],
      new Map([
        ['a', 100],
        ['b', 60],
      ]),
      8,
      'b',
    )

    expect([tops.get('a'), tops.get('b')]).toEqual([-68, 40])
  })
})
