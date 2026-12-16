import { describe, expect, it } from 'vitest'
import { getArchetypeLabel, identitySummary } from '../archetype'

describe('identitySummary', () => {
  it('should say both halves of the answer', () => {
    // The panels showed the focus alone, so a settled identity read as
    // half-filled — "Frontend", with no sign of which senior you are
    // training to become.
    expect(identitySummary('craft-senior', 'Frontend')).toBe('Craft Senior · Frontend')
  })

  it('should not leave a dangling separator when one half is missing', () => {
    expect(identitySummary(null, 'Frontend')).toBe('Frontend')
    expect(identitySummary(undefined, 'Backend')).toBe('Backend')
  })

  it('should fall back to the raw value for an unknown archetype', () => {
    // An archetype added on the backend before the frontend catches up
    // should read as itself rather than vanish.
    expect(getArchetypeLabel('field-senior')).toBe('field-senior')
  })
})
