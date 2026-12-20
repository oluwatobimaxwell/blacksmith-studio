import type { Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { AppServer } from '../app-server'
import { RouteRefusal } from '../route-refusal'
import { StudioBackend } from '../studio-backend'
import { sendJson } from '../utils'

const STUDIO = { 'X-Studio-Token': 'person-token', 'X-Studio-Project': 'p1', 'X-Studio-Person': '7' }

describe('AppServer routes', () => {
  let server: Server
  let url: string

  beforeAll(async () => {
    const app = new AppServer({
      backend: new StudioBackend('http://studio.test', '2026-12', 'b1-secret'),
      routes: [
        { method: 'GET', path: '/notes', run: ({ request }) => ({ project: request.projectId }) },
        { method: 'GET', path: '/notes/:id', run: ({ params }) => ({ id: params.id }) },
        {
          method: 'POST',
          path: '/notes',
          run: ({ body }) => {
            const { text } = body as { text?: string }
            if (!text) throw new RouteRefusal(400, 'Write a note first.')
            return { text }
          },
        },
        { method: 'DELETE', path: '/notes/:id', run: () => undefined },
      ],
      handle: (request, response) => sendJson(response, 200, { handled: request.path }),
    })
    server = app.listen(0)
    await new Promise((done) => server.once('listening', done))
    url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterAll(() => new Promise((done) => server.close(done)))

  const ask = (path: string, init: RequestInit = {}) => fetch(`${url}${path}`, { ...init, headers: STUDIO })

  it('should answer a route with what it returns, as JSON', async () => {
    const answer = await ask('/notes')

    expect(answer.status).toBe(200)
    expect(await answer.json()).toEqual({ project: 'p1' })
  })

  it("should give a route the path's named parts", async () => {
    expect(await (await ask('/notes/a%20b')).json()).toEqual({ id: 'a b' })
  })

  it('should give a route the JSON body, and answer a refusal with its status and reason', async () => {
    const made = await ask('/notes', { method: 'POST', body: JSON.stringify({ text: 'Shipped it' }) })
    const refused = await ask('/notes', { method: 'POST', body: JSON.stringify({}) })

    expect(await made.json()).toEqual({ text: 'Shipped it' })
    expect(refused.status).toBe(400)
    expect(await refused.json()).toEqual({ detail: 'Write a note first.' })
  })

  it('should answer 204 for a route that returns nothing', async () => {
    expect((await ask('/notes/n1', { method: 'DELETE' })).status).toBe(204)
  })

  it('should pass a request no route matches on to handle', async () => {
    expect(await (await ask('/other')).json()).toEqual({ handled: '/other' })
    expect(await (await ask('/notes', { method: 'PUT' })).json()).toEqual({ handled: '/notes' })
  })
})
