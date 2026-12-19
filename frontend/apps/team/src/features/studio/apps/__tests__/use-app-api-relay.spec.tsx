import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { renderHook } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import type { ReactNode } from 'react'
import { useAppApiRelay } from '../hooks/use-app-api-relay'

const issueAppToken = vi.fn()
vi.mock('@/api/hooks/apps/issue-app-token', () => ({ issueAppToken: (...args: unknown[]) => issueAppToken(...args) }))

const relayFor = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useAppApiRelay(target, 'p1'), { wrapper }).result.current.request
}

const toolsFor = () => {
  const client = new QueryClient()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return renderHook(() => useAppApiRelay(target, 'p1'), { wrapper }).result.current.callTool
}

const target = { installationId: 'i1', studioApi: '2026-12' }
const answered = (status: number, body: unknown) => Promise.resolve(new Response(JSON.stringify(body), { status }))

describe('useAppApiRelay', () => {
  const fetch = vi.fn()
  beforeEach(() => {
    vi.stubGlobal('fetch', fetch)
    issueAppToken.mockResolvedValue({ token: 'tok', expires_at: new Date(Date.now() + 3_600_000).toISOString() })
  })
  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it('should call the app’s dated API with the person’s token, and answer with its status and body', async () => {
    fetch.mockReturnValue(answered(200, { results: [] }))
    const relay = relayFor()

    const reply = await relay(1, { method: 'GET', path: 'tickets/' })

    expect(issueAppToken).toHaveBeenCalledWith('p1', 'i1')
    const [url, init] = fetch.mock.calls[0] ?? []
    expect(url).toMatch(/\/api\/apps\/2026-12\/tickets\/$/)
    expect(init.headers).toMatchObject({ Authorization: 'AppToken tok' })
    expect(reply).toEqual({ jsonrpc: '2.0', id: 1, result: { status: 200, body: { results: [] } } })
  })

  it('should keep its token between calls, and ask again once one is refused', async () => {
    fetch
      .mockReturnValueOnce(answered(200, {}))
      .mockReturnValueOnce(answered(401, {}))
      .mockReturnValue(answered(200, {}))
    const relay = relayFor()

    await relay(1, { method: 'GET', path: 'tickets/' })
    await relay(1, { method: 'GET', path: 'tickets/' })
    expect(issueAppToken).toHaveBeenCalledTimes(1)

    await relay(1, { method: 'GET', path: 'tickets/' })
    expect(issueAppToken).toHaveBeenCalledTimes(2)
  })

  it('should ask for one token when calls start together', async () => {
    fetch.mockImplementation(() => answered(200, {}))
    const relay = relayFor()

    await Promise.all([relay(1, { method: 'GET', path: 'tickets/' }), relay(2, { method: 'GET', path: 'sprints/' })])

    expect(issueAppToken).toHaveBeenCalledTimes(1)
  })

  it('should refuse a request outside the API without calling it', async () => {
    const relay = relayFor()

    const reply = await relay(1, { method: 'GET', path: '%2e%2e/users/' })

    expect(reply).toMatchObject({ error: { code: -32602 } })
    expect(fetch).not.toHaveBeenCalled()
    expect(issueAppToken).not.toHaveBeenCalled()
  })

  it("should call the app's own tool through Studio and answer with the tool's result", async () => {
    const result = { content: [{ type: 'text', text: 'moved' }], isError: false }
    fetch.mockReturnValue(answered(200, result))

    const reply = await toolsFor()(3, { name: 'move_plan', arguments: { to: 'Q2' } })

    const [url, init] = fetch.mock.calls[0] ?? []
    expect(String(url)).toMatch(/\/api\/apps\/2026-12\/tools\/call\/$/)
    expect(JSON.parse(init.body)).toEqual({ name: 'move_plan', arguments: { to: 'Q2' } })
    expect(reply).toEqual({ jsonrpc: '2.0', id: 3, result })
  })

  it('should refuse a tool call that names no tool without calling it', async () => {
    expect(await toolsFor()(4, { arguments: {} })).toMatchObject({ error: { code: -32602 } })
    expect(fetch).not.toHaveBeenCalled()
  })
})
