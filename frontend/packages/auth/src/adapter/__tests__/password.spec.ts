import { beforeEach, describe, expect, it, vi } from 'vitest'

const api = vi.hoisted(() => ({
  authLoginCreate: vi.fn(),
  authRegisterCreate: vi.fn(),
  authMeRetrieve: vi.fn(),
  authPasswordResetCreate: vi.fn(),
  authPasswordResetConfirmCreate: vi.fn(),
  authChangePasswordCreate: vi.fn(),
  setTokens: vi.fn(),
  clearTokens: vi.fn(),
  getAccessToken: vi.fn(),
  parseApiError: vi.fn((error: { detail?: string }) => ({ status: 400, message: error.detail ?? 'Failed.' })),
}))
vi.mock('@blacksmith/api', () => api)

import { createPasswordAuthAdapter } from '../password'

const TOKENS = { access: 'a', refresh: 'r' }
const ACCOUNT = { id: 7, email: 'ada@acme.dev', first_name: 'Ada', last_name: 'Lovelace' }

describe('createPasswordAuthAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    api.getAccessToken.mockReturnValue(null)
    api.authMeRetrieve.mockResolvedValue({ data: ACCOUNT })
  })

  it('should sign in with Studio and keep its tokens', async () => {
    api.authLoginCreate.mockResolvedValue({ data: TOKENS })
    const adapter = createPasswordAuthAdapter()

    const result = await adapter.signInWithEmail('ada@acme.dev', 'pass-phrase')

    expect(api.authLoginCreate).toHaveBeenCalledWith({ body: { email: 'ada@acme.dev', password: 'pass-phrase' } })
    expect(api.setTokens).toHaveBeenCalledWith(TOKENS)
    expect(result).toMatchObject({ success: true, user: { id: '7', displayName: 'Ada Lovelace' } })
  })

  it('should say what Studio said when it turns the sign-in down', async () => {
    api.authLoginCreate.mockResolvedValue({ error: { detail: 'Invalid email or password.' } })

    const result = await createPasswordAuthAdapter().signInWithEmail('ada@acme.dev', 'wrong')

    expect(result).toEqual({ success: false, error: { code: 'auth/400', message: 'Invalid email or password.' } })
    expect(api.setTokens).not.toHaveBeenCalled()
  })

  it('should make the account with the name split into first and last', async () => {
    api.authRegisterCreate.mockResolvedValue({ data: TOKENS })

    await createPasswordAuthAdapter().signUpWithEmail('ada@acme.dev', 'pass-phrase', 'Ada King Lovelace')

    expect(api.authRegisterCreate).toHaveBeenCalledWith({
      body: {
        email: 'ada@acme.dev',
        password: 'pass-phrase',
        password_confirm: 'pass-phrase',
        first_name: 'Ada',
        last_name: 'King Lovelace',
      },
    })
  })

  it('should send the reset link and set the new password through Studio', async () => {
    api.authPasswordResetCreate.mockResolvedValue({ data: {} })
    api.authPasswordResetConfirmCreate.mockResolvedValue({ data: {} })
    const adapter = createPasswordAuthAdapter()

    expect(await adapter.sendPasswordResetEmail('ada@acme.dev')).toEqual({ success: true })
    expect(await adapter.confirmPasswordReset('code', 'new pass-phrase')).toEqual({ success: true })
    expect(api.authPasswordResetConfirmCreate).toHaveBeenCalledWith({
      body: { code: 'code', new_password: 'new pass-phrase' },
    })
  })

  it('should offer no social sign-in', () => {
    expect(createPasswordAuthAdapter().socialProviders).toEqual([])
  })

  it('should start signed in when the page loads with tokens', async () => {
    api.getAccessToken.mockReturnValue('a')
    const seen = vi.fn()
    createPasswordAuthAdapter().onAuthStateChanged(seen)

    await vi.waitFor(() => expect(seen).toHaveBeenCalledWith(expect.objectContaining({ email: 'ada@acme.dev' })))
  })

  it('should sign the page out when Studio says its tokens are no good', async () => {
    api.getAccessToken.mockReturnValue('a')
    api.authMeRetrieve.mockResolvedValue({ data: undefined, response: { status: 401 } })
    const seen = vi.fn()
    createPasswordAuthAdapter().onAuthStateChanged(seen)

    await vi.waitFor(() => expect(seen).toHaveBeenCalledWith(null))
  })

  it('should wait for Studio while it cannot be reached, then stay signed in', async () => {
    vi.useFakeTimers()
    api.getAccessToken.mockReturnValue('a')
    api.authMeRetrieve
      .mockRejectedValueOnce(new TypeError('Failed to fetch'))
      .mockResolvedValueOnce({ data: undefined, response: { status: 502 } })
    const seen = vi.fn()
    createPasswordAuthAdapter().onAuthStateChanged(seen)

    await vi.advanceTimersByTimeAsync(4000)

    expect(seen).not.toHaveBeenCalledWith(null)
    expect(seen).toHaveBeenCalledWith(expect.objectContaining({ email: 'ada@acme.dev' }))
    vi.useRealTimers()
  })

  it('should sign out by forgetting its tokens', async () => {
    const adapter = createPasswordAuthAdapter()
    const seen = vi.fn()
    adapter.onAuthStateChanged(seen)

    await adapter.signOut()

    expect(api.clearTokens).toHaveBeenCalled()
    expect(seen).toHaveBeenLastCalledWith(null)
  })
})
