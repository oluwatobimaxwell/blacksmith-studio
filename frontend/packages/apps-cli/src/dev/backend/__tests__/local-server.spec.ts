import { AppProject } from '../../../project/app-project.js'
import { Output } from '../../../core/output.js'
import { LocalServer } from '../local-server.js'
import type { TunnelRequest } from '../../tunnel/tunnel-messages.js'
import { appFolder } from '../../../__tests__/app-folder.js'

const REQUEST: TunnelRequest = {
  type: 'request',
  id: 'r',
  to: 'server',
  method: 'GET',
  path: 'hi',
  headers: {},
  body: '',
}

describe('LocalServer', () => {
  it('should say an app with no backend has none', async () => {
    const dir = await appFolder({ 'manifest.json': JSON.stringify({ id: 'acme.notes', version: '1.0.0' }) })
    const server = new LocalServer(await AppProject.open(dir), 'http://studio', new Output(() => undefined))

    const answer = await server.forward(REQUEST)

    expect(answer.status).toBe(404)
  })

  it('should say the backend is not running before it has started', async () => {
    const dir = await appFolder({
      'manifest.json': JSON.stringify({ id: 'acme.roadmap', version: '1.0.0', server: { entry: 'server/index.js' } }),
    })
    const server = new LocalServer(await AppProject.open(dir), 'http://studio', new Output(() => undefined))

    expect((await server.forward(REQUEST)).status).toBe(502)
  })
})
