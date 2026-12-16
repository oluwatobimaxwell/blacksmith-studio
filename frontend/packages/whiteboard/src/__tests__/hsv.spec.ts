import { describe, expect, it } from 'vitest'
import { hexToHsv, hsvToHex } from '../chrome/utils/hsv'

describe('hsv', () => {
  it.each(['#3b82f6', '#e11d48', '#000000', '#ffffff', '#22c55e'])('should turn %s there and back', (hex) => {
    expect(hsvToHex(hexToHsv(hex))).toBe(hex)
  })

  it('should read pure red at hue 0, full', () => {
    expect(hexToHsv('#ff0000')).toEqual({ h: 0, s: 1, v: 1 })
  })
})
