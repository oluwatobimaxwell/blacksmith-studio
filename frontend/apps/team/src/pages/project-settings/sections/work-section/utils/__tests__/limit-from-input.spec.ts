import { describe, expect, it } from 'vitest'
import { limitFromInput, MAX_FLOW_LIMIT } from '../limit-from-input'

describe('limitFromInput', () => {
  it('should read an emptied box as no fixed limit', () => {
    expect(limitFromInput('', Number.NaN)).toBeNull()
  })

  it('should keep a limit between 1 and the most the server allows', () => {
    expect(limitFromInput('0', 0)).toBe(1)
    expect(limitFromInput('7', 7)).toBe(7)
    expect(limitFromInput('250', 250)).toBe(MAX_FLOW_LIMIT)
  })
})
