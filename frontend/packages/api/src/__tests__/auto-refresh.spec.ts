import { beforeAll, describe, expect, it, vi } from 'vitest'
import { client } from '../generated/client.gen'
import { setTokens } from '../token-store'

const sent: { auth: string | null; body: string }[] = []

async function server(input: RequestInfo | URL): Promise<Response> {
  const request = input as Request
  if (request.url.endsWith('/api/auth/refresh/')) {
    return Response.json({ access: 'fresh', refresh: 'next' })
  }
  const auth = request.headers.get('Authorization')
  sent.push({ auth, body: await request.text() })
  return auth === 'Bearer stale'
    ? Response.json({ detail: 'User not found' }, { status: 401 })
    : Response.json({ ok: true })
}

describe('auto-refresh', () => {
  beforeAll(async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn((input: RequestInfo | URL, init?: RequestInit) =>
        server(typeof input === 'string' ? new Request(input, init) : input),
      ),
    )
    await import('../client-setup')
    client.setConfig({ fetch: globalThis.fetch })
  })

  it('should send a request with a body again, with the fresh token, after a 401', async () => {
    setTokens({ access: 'stale', refresh: 'old' })

    const { data } = await client.post({ url: '/api/auth/firebase/', body: { id_token: 'abc' } })

    expect(data).toEqual({ ok: true })
    expect(sent).toEqual([
      { auth: 'Bearer stale', body: '{"id_token":"abc"}' },
      { auth: 'Bearer fresh', body: '{"id_token":"abc"}' },
    ])
  })
})
