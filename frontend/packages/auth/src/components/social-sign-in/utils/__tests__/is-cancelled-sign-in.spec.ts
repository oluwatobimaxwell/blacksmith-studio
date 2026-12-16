import { describe, expect, it } from 'vitest'
import { isCancelledSignIn } from '../is-cancelled-sign-in'

describe('isCancelledSignIn', () => {
  it('should treat closing the popup as a choice', () => {
    expect(isCancelledSignIn('auth/popup-closed-by-user')).toBe(true)
    expect(isCancelledSignIn('auth/cancelled-popup-request')).toBe(true)
  })

  it('should still report a real failure', () => {
    expect(isCancelledSignIn('auth/popup-blocked')).toBe(false)
    expect(isCancelledSignIn(undefined)).toBe(false)
  })
})
