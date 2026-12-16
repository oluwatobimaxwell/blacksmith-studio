import { describe, expect, it } from 'vitest'
import { withoutTypedBackslash } from '../utils/typed-backslash'

describe('withoutTypedBackslash', () => {
  it('should take out a backslash typed at the start of the box or of a word, anywhere in it', () => {
    expect(withoutTypedBackslash('', '\\')).toBe('')
    expect(withoutTypedBackslash('Look at ', 'Look at \\')).toBe('Look at ')
    expect(withoutTypedBackslash('fix  here', 'fix \\ here')).toBe('fix  here')
  })

  it('should leave a backslash inside a word, and any change that is not one backslash typed', () => {
    expect(withoutTypedBackslash('C:', 'C:\\')).toBeNull()
    expect(withoutTypedBackslash('', '\\\\')).toBeNull()
    expect(withoutTypedBackslash('a', 'ab')).toBeNull()
  })
})
