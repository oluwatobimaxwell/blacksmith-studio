import { describe, expect, it } from 'vitest'
import { colourOf } from '../elements/shared/board-colours'

describe('colourOf with a tint', () => {
  it('should keep the soft fill when no tint is given', () => {
    expect(colourOf('blue').fill).toBe('var(--wb-blue-fill)')
  })

  it('should mix the whole colour into the page by the tint', () => {
    expect(colourOf('blue', 80).fill).toContain('var(--chakra-colors-blue-500) 80%')
    expect(colourOf('#e11d48', 100).fill).toContain('#e11d48 100%')
  })

  it('should keep a tint within 0 and 100', () => {
    expect(colourOf('blue', 140).fill).toContain(' 100%')
  })
})
