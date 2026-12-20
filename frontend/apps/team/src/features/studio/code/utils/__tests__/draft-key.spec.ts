import { describe, expect, it } from 'vitest'
import { draftKey } from '../draft-key'

describe('draftKey', () => {
  it("should keep an app's file apart from the repository's at the same path", () => {
    expect(draftKey('README.md', '')).toBe('README.md')
    expect(draftKey('README.md', 'app-1')).not.toBe(draftKey('README.md', ''))
  })
})
