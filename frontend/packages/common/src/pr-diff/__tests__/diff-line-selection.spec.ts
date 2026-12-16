import { describe, expect, it } from 'vitest'
import { diffLineSelection } from '../diff-line-selection'

const PATCH = '@@ -1,3 +1,4 @@\n keep\n-old\n+new\n+also new\n keep'

describe('diffLineSelection', () => {
  it('should read the picked lines as they are after the change', () => {
    expect(diffLineSelection('a.ts', PATCH, 'new', 2, 3)).toEqual({
      path: 'a.ts',
      side: 'new',
      start: 2,
      end: 3,
      code: 'new\nalso new',
    })
  })

  it('should read removed lines from before the change', () => {
    expect(diffLineSelection('a.ts', PATCH, 'old', 2, 2).code).toBe('old')
  })

  it('should put a run picked upwards in order', () => {
    expect(diffLineSelection('a.ts', PATCH, 'new', 4, 1)).toMatchObject({
      start: 1,
      end: 4,
      code: 'keep\nnew\nalso new\nkeep',
    })
  })
})
