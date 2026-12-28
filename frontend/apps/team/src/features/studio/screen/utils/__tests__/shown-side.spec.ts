import { describe, expect, it } from 'vitest'
import { shownSide } from '../studio-side'

describe('shownSide', () => {
  it('should show nothing beside a chat nothing has been said in, whatever was left open', () => {
    expect([shownSide('full', true), shownSide('pane', true), shownSide('details', true)]).toEqual([
      'none',
      'none',
      'none',
    ])
  })

  it("should show a begun chat's own side", () => {
    expect(shownSide('pane', false)).toBe('pane')
  })
})
