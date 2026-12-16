import { describe, expect, it } from 'vitest'
import { isLookingAt } from '../utils'

const CHAT = `${window.location.origin}/acme/projects/p1/studio/s1`

describe('isLookingAt', () => {
  it('should be looking when a visible tab is on the page the notice opens', () => {
    expect(isLookingAt({ isHidden: false, path: '/acme/projects/p1/studio/s1/', actionUrl: CHAT })).toBe(true)
  })

  it('should not be looking from a hidden tab', () => {
    expect(isLookingAt({ isHidden: true, path: '/acme/projects/p1/studio/s1', actionUrl: CHAT })).toBe(false)
  })

  it('should not be looking from another page', () => {
    expect(isLookingAt({ isHidden: false, path: '/acme/projects/p1/studio/s2', actionUrl: CHAT })).toBe(false)
  })

  it('should not be looking at a page of another app', () => {
    expect(
      isLookingAt({
        isHidden: false,
        path: '/acme/projects/p1/studio/s1',
        actionUrl: 'https://other.example/acme/projects/p1/studio/s1',
      }),
    ).toBe(false)
  })
})
