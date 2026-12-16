import { describe, expect, it } from 'vitest'
import { addedLines } from '../added-lines'

describe('addedLines', () => {
  it('should give the numbers the added lines have in the file after the change', () => {
    const patch = '@@ -1,3 +1,4 @@\n keep\n-old\n+new\n+also new\n keep'

    expect([...addedLines(patch)]).toEqual([2, 3])
  })

  it('should give nothing for no patch', () => {
    expect(addedLines(null).size).toBe(0)
  })
})
