import { describe, expect, it } from 'vitest'
import { withoutTypedTrigger } from '../utils/typed-trigger'

describe('withoutTypedTrigger', () => {
  it('should take out a trigger typed at the start of the box or of a word, anywhere in it', () => {
    expect(withoutTypedTrigger('', '\\', '\\')).toBe('')
    expect(withoutTypedTrigger('Look at ', 'Look at \\', '\\')).toBe('Look at ')
    expect(withoutTypedTrigger('fix  here', 'fix \\ here', '\\')).toBe('fix  here')
    expect(withoutTypedTrigger('Ask ', 'Ask @', '@')).toBe('Ask ')
  })

  it('should leave a trigger inside a word, and any change that is not one trigger typed', () => {
    expect(withoutTypedTrigger('C:', 'C:\\', '\\')).toBeNull()
    expect(withoutTypedTrigger('me', 'me@', '@')).toBeNull()
    expect(withoutTypedTrigger('', '\\\\', '\\')).toBeNull()
    expect(withoutTypedTrigger('a', 'ab', '\\')).toBeNull()
    expect(withoutTypedTrigger('', '@', '\\')).toBeNull()
  })
})
