import '@testing-library/jest-dom/vitest'
import { configure } from '@testing-library/react'
import { vi } from 'vitest'
import { holdFlowPresses } from './hold-flow-presses'

/**
 * `matchMedia`, with an opt-in viewport.
 *
 * By default every query reports `matches: false`, which is what this
 * mock has always done and what the suite is written against — Chakra
 * resolves a responsive value by asking which breakpoints match, so
 * "none of them" collapses every `{ base, md, lg }` to its `base` arm.
 * That default is left alone deliberately: changing it silently
 * re-points a few hundred existing assertions at the other arm.
 *
 * A test that cares about the viewport calls `setViewportWidth`, and
 * from then until the next `afterEach` the queries are answered from
 * that width. That is what makes a responsive default assertable in
 * *both* directions rather than only the narrow one.
 */
const EM = 16

/** `null` reproduces the historical mock: nothing matches. */
let viewportWidth: number | null = null

function parseLength(raw: string): number | null {
  const match = /^([\d.]+)(px|r?em)$/.exec(raw.trim())
  if (!match?.[1] || !match[2]) return null
  const value = Number(match[1])
  return match[2] === 'px' ? value : value * EM
}

function queryMatches(query: string): boolean {
  if (viewportWidth === null) return false
  // Chakra emits `(min-width: 48em)`, sometimes as a bracketed pair.
  // Anything unparseable stays false, as before.
  const features = [...query.matchAll(/\((min|max)-width:\s*([^)]+)\)/g)]
  if (features.length === 0) return false
  return features.every((feature) => {
    const px = parseLength(feature[2] ?? '')
    if (px === null) return false
    return feature[1] === 'min' ? viewportWidth! >= px : viewportWidth! <= px
  })
}

Object.defineProperty(window, 'matchMedia', {
  writable: true,
  // Passed to `vi.fn` so a spec that restores all mocks gets it back.
  value: vi.fn((query: string) => ({
    get matches() {
      return queryMatches(query)
    },
    media: query,
    onchange: null,
    addListener: vi.fn(),
    removeListener: vi.fn(),
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
})

/** Wide enough for every breakpoint the app declares. */
export const DESKTOP_WIDTH = 1280
/** Narrower than `sm` (30em), so every arm falls back to `base`. */
export const MOBILE_WIDTH = 390

/**
 * Declare the viewport for the current test. Chakra reads width through
 * `matchMedia` above, so this is what decides which arm of a
 * `{ base, md, lg }` value renders. Reset to "nothing matches" after
 * each test by the hook below.
 */
export function setViewportWidth(width: number): void {
  viewportWidth = width
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  })
  window.dispatchEvent(new Event('resize'))
}

if (!Element.prototype.scrollTo) {
  Element.prototype.scrollTo = () => {}
}
if (!Element.prototype.scrollIntoView) {
  Element.prototype.scrollIntoView = () => {}
}

// jsdom lays nothing out, and its `Range` cannot be measured at all: the rich text editor throws scrolling to its caret.
if (!Range.prototype.getClientRects) {
  Range.prototype.getClientRects = () => document.createElement('div').getClientRects()
}
if (!Range.prototype.getBoundingClientRect) {
  Range.prototype.getBoundingClientRect = () => new DOMRect()
}

vi.mock('@blacksmith/auth', () => {
  const testUser = {
    id: '1',
    email: 'test@example.com',
    displayName: 'Test User',
    photoURL: null,
    emailVerified: true,
    providerId: 'password',
  }
  const noopMutation = {
    mutate: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
    data: undefined,
    reset: vi.fn(),
  }
  return {
    useAuth: () => ({
      user: testUser,
      loading: false,
      login: noopMutation,
      logout: noopMutation,
      signup: noopMutation,
      forgotPassword: noopMutation,
      resetPassword: noopMutation,
      changePassword: noopMutation,
    }),
    useAuthUser: () => ({
      user: testUser,
      isLoading: false,
      isError: false,
      error: null,
    }),
    useAuthContext: () => ({
      user: testUser,
      loading: false,
      adapter: null,
    }),
    AuthProvider: ({ children }: { children: React.ReactNode }) => children,
    Auth: ({ children }: { children: React.ReactNode }) => children,
    AuthGuard: ({ children }: { children: React.ReactNode }) => children,
    createAuthRoutes: () => [],
    createFirebaseAuthAdapter: () => ({}),
    createPasswordAuthAdapter: () => ({}),
    AuthPath: {
      Login: '/login',
      Register: '/register',
      ForgotPassword: '/forgot-password',
      ResetPassword: '/reset-password',
    },
    buildAuthPath: (path: string) => path,
    REDIRECT_PARAM: 'redirectTo',
    sanitizeRedirectPath: (path: string | null) => path ?? '/',
    useRedirectAfterAuth: () => ({
      returnPath: undefined,
      postAuthRedirect: undefined,
      buildAuthTo: (pathname: string) => ({ pathname }),
    }),
  }
})

afterEach(() => {
  document.body.innerHTML = ''
  // Back to "nothing matches" so a test that declared a viewport does
  // not leave the next one on it.
  viewportWidth = null
})

// jsdom has no `ResizeObserver`, which the kit's scroll affordance and
// React Flow both build. Without it a page fails with a bare
// `ReferenceError` swallowed by a router error boundary, which reads as
// "the page did not render" rather than as a missing global.
//
// A stub, not a fake: no test asserts on resize behaviour, and one
// that did would want to drive the callback itself.
class ResizeObserverStub {
  observe() {}
  unobserve() {}
  disconnect() {}
}
vi.stubGlobal('ResizeObserver', ResizeObserverStub)

holdFlowPresses()

// `findBy` and `waitFor` wait up to three seconds rather than one: under a full parallel run a drawer or menu can take
// longer than a second to settle, and a passing wait returns as soon as it holds.
configure({ asyncUtilTimeout: 3000 })
