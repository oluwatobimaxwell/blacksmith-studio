import { describe, expect, it } from 'vitest'
import { designKeyAction } from '../utils/design-modes'

describe('designKeyAction', () => {
  it('should read V, P, S and N in either case, and nothing else', () => {
    expect(designKeyAction('v')).toBe('browse')
    expect(designKeyAction('P')).toBe('pick')
    expect(designKeyAction('S')).toBe('snip')
    expect(designKeyAction('n')).toBe('note')
    expect(designKeyAction('x')).toBeNull()
  })
})
