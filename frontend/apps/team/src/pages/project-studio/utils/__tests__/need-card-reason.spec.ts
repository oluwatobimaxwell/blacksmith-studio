import { describe, expect, it } from 'vitest'
import { needCardReason } from '../need-card-reason'

describe('needCardReason', () => {
  it('should say a passed review in a few words', () => {
    expect(needCardReason({ kind: 'review', why: 'The review passed. Merge it when you are happy with it.' })).toBe(
      'Ready to merge',
    )
  })

  it('should keep a reason that is already short', () => {
    expect(needCardReason({ kind: 'attention', why: 'Changes requested' })).toBe('Changes requested')
  })
})
