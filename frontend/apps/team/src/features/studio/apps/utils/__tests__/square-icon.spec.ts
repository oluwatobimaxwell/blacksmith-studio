import { describe, expect, it } from 'vitest'
import { iconBytesProblem, iconSizeProblem } from '../square-icon'

describe('iconSizeProblem', () => {
  it('should take a square picture', () => {
    expect(iconSizeProblem(256, 256)).toBe('')
  })

  it('should refuse a picture that is not square, saying its size', () => {
    expect(iconSizeProblem(640, 480)).toBe('This picture is 640 × 480: the icon must be square.')
  })

  it('should refuse a picture too small to be sharp', () => {
    expect(iconSizeProblem(32, 32)).toMatch(/at least 64 pixels/)
  })
})

describe('iconBytesProblem', () => {
  it('should take a small picture', () => {
    expect(iconBytesProblem(40 * 1024)).toBe('')
  })

  it('should refuse a big one, saying its size and the most an icon may be', () => {
    expect(iconBytesProblem(1.5 * 1024 * 1024)).toBe('This picture is 1.5 MB: an icon must be at most 256 KB.')
    expect(iconBytesProblem(300 * 1024)).toBe('This picture is 300 KB: an icon must be at most 256 KB.')
  })
})
