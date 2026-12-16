import { describe, expect, it } from 'vitest'
import { recommendedLabel } from '../utils/recommended-label'

describe('recommendedLabel', () => {
  it('should take the recommendation off the name', () => {
    expect(recommendedLabel('Primitives only (Recommended)')).toEqual({ name: 'Primitives only', isRecommended: true })
    expect(recommendedLabel('A .css.ts per component')).toEqual({
      name: 'A .css.ts per component',
      isRecommended: false,
    })
  })
})
