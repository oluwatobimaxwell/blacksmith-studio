import { describe, expect, it } from 'vitest'
import { designReviewChoiceOf, designReviewNeededOf } from '../design-review-choice'

describe('design review choice', () => {
  it('should read null as following the kind of work, and round-trip each choice', () => {
    expect([designReviewChoiceOf(null), designReviewChoiceOf(true), designReviewChoiceOf(false)]).toEqual([
      'auto',
      'yes',
      'no',
    ])
    expect([designReviewNeededOf('auto'), designReviewNeededOf('yes'), designReviewNeededOf('no')]).toEqual([
      null,
      true,
      false,
    ])
  })
})
