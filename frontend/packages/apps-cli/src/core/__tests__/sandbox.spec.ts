import { describe, expect, it } from 'vitest'
import { inSandbox } from '../sandbox.js'

describe('inSandbox', () => {
  it('should be true only in a Studio sandbox', () => {
    expect(inSandbox({ SANDBOXED: '1' })).toBe(true)
    expect(inSandbox({})).toBe(false)
  })
})
