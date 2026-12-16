import { act, render } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { RealtimeClient } from '../realtime-client'
import { FakeWebSocket, createTestClient } from './fake-web-socket'

type TokenListener = (tokens: { access: string; refresh: string } | null) => void
const tokenListeners = new Set<TokenListener>()

const signedIn = vi.hoisted(() => ({
  tokens: { access: 'jwt', refresh: 'r' } as { access: string; refresh: string } | null,
}))

vi.mock('@blacksmith/api', () => ({
  subscribeTokens: (listener: TokenListener) => {
    tokenListeners.add(listener)
    return () => tokenListeners.delete(listener)
  },
  getTokenProvider: () => () => 'jwt',
  getTokens: () => signedIn.tokens,
  buildWsUrl: (path: string) => `ws://test${path}`,
}))

const { RealtimeProvider } = await import('../realtime-provider')

function tokensChange(tokens: { access: string; refresh: string } | null) {
  act(() => tokenListeners.forEach((listener) => listener(tokens)))
}

const TOKENS = { access: 'new', refresh: 'r' }

describe('RealtimeProvider', () => {
  let client: RealtimeClient
  let view: ReturnType<typeof render>

  beforeEach(async () => {
    signedIn.tokens = TOKENS
    FakeWebSocket.instances = []
    tokenListeners.clear()
    client = createTestClient()
    view = render(<RealtimeProvider client={client} />)
    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
    act(() => FakeWebSocket.latest().accept())
  })

  afterEach(() => {
    act(() => client.close())
  })

  it('should not connect while nobody is signed in, and connect on login', async () => {
    view.unmount()
    FakeWebSocket.instances = []
    signedIn.tokens = null
    client = createTestClient()
    render(<RealtimeProvider client={client} />)
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(FakeWebSocket.instances).toHaveLength(0)

    signedIn.tokens = TOKENS
    tokensChange(TOKENS)

    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(1))
  })

  it('should close the socket on logout and not reconnect', async () => {
    tokensChange(null)
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(client.getStatus()).toBe('closed')
    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it('should reopen the socket when someone logs back in', async () => {
    tokensChange(null)
    tokensChange(TOKENS)

    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
  })

  it('should keep the open socket when the token is only refreshed', async () => {
    tokensChange(TOKENS)
    await new Promise((resolve) => setTimeout(resolve, 30))

    expect(client.getStatus()).toBe('open')
    expect(FakeWebSocket.instances).toHaveLength(1)
  })

  it('should reconnect on a fresh token after the server refused the old one', async () => {
    act(() => FakeWebSocket.latest().drop(4401))
    tokensChange(TOKENS)

    await vi.waitFor(() => expect(FakeWebSocket.instances).toHaveLength(2))
  })
})
