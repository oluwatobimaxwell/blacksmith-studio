import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { AppServer } from '../app-server'
import type { AppEvent } from '../app-event'
import { StudioBackend } from '../studio-backend'
import { sendJson } from '../utils'

const STUDIO = { 'X-Studio-Token': 'person-token', 'X-Studio-Project': 'p1', 'X-Studio-Person': '7' }

describe('AppServer', () => {
  let server: Server
  let url: string
  const events: AppEvent[] = []

  beforeAll(async () => {
    const app = new AppServer({
      studioApi: '2026-12',
      backend: new StudioBackend('http://studio.test', '2026-12', 'b1-secret'),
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
    const answer = await fetch(`${url}/studio/mcp`, {
      method: 'POST',
      headers: STUDIO,
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    })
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
    const answer = await fetch(`${url}/studio/events`, {
      method: 'POST',
      body: JSON.stringify({ id: 'e1', type: 'ticket.created', data: {} }),
    })

    expect(answer.status).toBe(200)
    expect(events[0]?.type).toBe('ticket.created')
  })

  it('should pass other requests on with who asked', async () => {
    const answer = await fetch(`${url}/hello?x=1`, { headers: STUDIO })

    await expect(answer.json()).resolves.toEqual({ path: '/hello', project: 'p1', person: '7' })
  })

  it('should refuse requests that did not come through Studio', async () => {
    expect((await fetch(`${url}/hello`)).status).toBe(401)
  })
})
