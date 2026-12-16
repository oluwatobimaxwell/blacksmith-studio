import { describe, expect, it } from 'vitest'
import { AuthPath } from '../../../../paths'
import { isPublicAuthPage } from '../is-public-auth-page'

describe('isPublicAuthPage', () => {
  it('should count the sign-in pages anyone may open', () => {
    for (const path of [AuthPath.Login, AuthPath.Register, AuthPath.ForgotPassword]) {
      expect(isPublicAuthPage(path)).toBe(true)
    }
  })

  it('should not count the app behind them', () => {
    expect(isPublicAuthPage('/dashboard')).toBe(false)
    expect(isPublicAuthPage('/')).toBe(false)
  })
})
