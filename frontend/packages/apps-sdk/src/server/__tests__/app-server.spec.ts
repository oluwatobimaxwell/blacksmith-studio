import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { AppServer } from '../app-server'
import type { AppEvent } from '../app-event'
import { CallSignature } from '../call-signature'
import { StudioBackend } from '../studio-backend'
import { sendJson } from '../utils'

const STUDIO = { 'X-Studio-Token': 'person-token', 'X-Studio-Project': 'p1', 'X-Studio-Person': '7' }
const KEY = 'backend-call-key'

/** A call as Studio signs it, with the key given and at the time given. */
const signed = (
  path: string,
  {
    method = 'GET',
    body = '',
    who = STUDIO as Record<string, string>,
    key = KEY,
    time = Math.floor(Date.now() / 1000),
  } = {},
): RequestInit => {
  const at = String(time)
  const signature = CallSignature.sign(key, {
    time: at,
    method,
    path,
    body: new TextEncoder().encode(body),
    token: who['X-Studio-Token'] ?? '',
    project: who['X-Studio-Project'] ?? '',
    person: who['X-Studio-Person'] ?? '',
  })
  return { method, headers: { ...who, 'X-Studio-Time': at, 'X-Studio-Signature': signature }, body: body || undefined }
}

describe('AppServer', () => {
  let server: Server
  let url: string
  const events: AppEvent[] = []

  beforeAll(async () => {
    const app = new AppServer({
      studioApi: '2026-12',
      backend: new StudioBackend('http://studio.test', '2026-12', 'b1-secret'),
      callKey: KEY,
      tools: [
        { name: 'greet', inputSchema: { type: 'object' }, run: (args) => `Hello, ${args.name}.` },
        { name: 'count', readOnly: true, run: () => Promise.reject(new Error('No tickets today.')) },
      ],
      onEvent: (event) => void events.push(event),
      handle: (request, response) =>
        sendJson(response, 200, { path: request.path, project: request.projectId, person: request.personId }),
    })
    server = app.listen(0)
    await new Promise((done) => server.once('listening', done))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(() => new Promise((done) => server.close(done)))

  const mcp = async (method: string, params: unknown = {}) => {
    const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
    const answer = await fetch(`${url}/studio/mcp`, signed('/studio/mcp', { method: 'POST', body }))
    return (await answer.json()).result
  }

  it('should list its tools as MCP shapes them', async () => {
    const { tools } = await mcp('tools/list')

    expect(tools).toEqual([
      { name: 'greet', inputSchema: { type: 'object' } },
      { name: 'count', inputSchema: { type: 'object', properties: {} }, annotations: { readOnlyHint: true } },
    ])
  })

  it('should run a tool, and give a throw back as a failed result', async () => {
    await expect(mcp('tools/call', { name: 'greet', arguments: { name: 'Ada' } })).resolves.toEqual({
      content: [{ type: 'text', text: 'Hello, Ada.' }],
    })
    await expect(mcp('tools/call', { name: 'count' })).resolves.toEqual({
      content: [{ type: 'text', text: 'No tickets today.' }],
      isError: true,
    })
  })

  it('should take Studio’s events', async () => {
    const body = JSON.stringify({ id: 'e1', type: 'ticket.created', data: {} })
    const answer = await fetch(`${url}/studio/events`, signed('/studio/events', { method: 'POST', body, who: {} }))

    expect(answer.status).toBe(200)
    expect(events[0]?.type).toBe('ticket.created')
  })

  it('should pass other requests on with who asked', async () => {
    const answer = await fetch(`${url}/hello?x=1`, signed('/hello?x=1'))

    await expect(answer.json()).resolves.toEqual({ path: '/hello', project: 'p1', person: '7' })
  })

  it('should refuse requests that did not come through Studio', async () => {
    expect((await fetch(`${url}/hello`, { headers: STUDIO })).status).toBe(401)
  })

  it('should refuse a call signed with another key, or one changed on its way', async () => {
    expect((await fetch(`${url}/hello`, signed('/hello', { key: 'another-key' }))).status).toBe(401)
    expect((await fetch(`${url}/hello?x=2`, signed('/hello?x=1'))).status).toBe(401)
    const call = signed('/hello')
    const forged = { ...call, headers: { ...(call.headers as Record<string, string>), 'X-Studio-Person': '8' } }
    expect((await fetch(`${url}/hello`, forged)).status).toBe(401)
  })

  it('should refuse a call from more than five minutes ago', async () => {
    const time = Math.floor(Date.now() / 1000) - 6 * 60
    expect((await fetch(`${url}/hello`, signed('/hello', { time }))).status).toBe(401)
  })

  it('should refuse an event Studio did not send', async () => {
    const before = events.length
    const answer = await fetch(`${url}/studio/events`, { method: 'POST', body: JSON.stringify({ id: 'e2' }) })

    expect(answer.status).toBe(401)
    expect(events).toHaveLength(before)
  })

  it('should refuse every call when started without its key', async () => {
    const keyless = new AppServer({
      backend: new StudioBackend('http://studio.test', '2026-12', 'b1-secret'),
      callKey: '',
    })
    const bare = keyless.listen(0)
    await new Promise((done) => bare.once('listening', done))
    const at = `http://127.0.0.1:${(bare.address() as AddressInfo).port}`

    expect((await fetch(`${at}/hello`, signed('/hello'))).status).toBe(401)
    await new Promise((done) => bare.close(done))
  })

  it('should answer 413 to a body past the most it reads', async () => {
    const body = 'x'.repeat(5 * 1024 * 1024 + 1)
    expect((await fetch(`${url}/hello`, signed('/hello', { method: 'POST', body }))).status).toBe(413)
  })
})
