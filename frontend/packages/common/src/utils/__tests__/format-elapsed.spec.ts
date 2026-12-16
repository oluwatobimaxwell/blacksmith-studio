import { describe, expect, it } from 'vitest'
import { formatElapsed } from '../format-elapsed'

describe('formatElapsed', () => {
  it('should tick minutes and seconds under an hour', () => {
    expect([formatElapsed(0), formatElapsed(45), formatElapsed(750)]).toEqual(['00:00', '00:45', '12:30'])
  })

  it('should count hours rather than hundreds of minutes', () => {
    expect(formatElapsed(410 * 60 + 30)).toBe('6:50:30')
  })

  it('should count days past a day', () => {
    expect(formatElapsed(93784)).toBe('1d 2:03:04')
  })

  it('should not go below nothing', () => {
    expect(formatElapsed(-5)).toBe('00:00')
  })
})
