import { describe, expect, it } from 'vitest'
import { LatestReviewResultEnum } from '@blacksmith/api'
import { reviewRequestWords } from '../review-request-words'

describe('reviewRequestWords', () => {
  it('should ask for a first review of the pull request', () => {
    const words = reviewRequestWords({ github_pr_number: 11, latest_review_result: null }, 'Lars')

    expect(words.title).toBe('Request a review?')
    expect(words.description).toBe('Lars will review PR #11. A ticket not yet in review is moved there first.')
  })

  it('should ask for another once a review has posted', () => {
    const words = reviewRequestWords(
      { github_pr_number: 11, latest_review_result: LatestReviewResultEnum.CHANGES_REQUESTED },
      'Lars',
    )

    expect(words.title).toBe('Request a new review?')
    expect(words.description).toMatch(/^Lars will review PR #11 again\./)
  })
})
