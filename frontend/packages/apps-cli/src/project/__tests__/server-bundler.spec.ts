import { ServerBundler } from '../server-bundler.js'

describe('ServerBundler', () => {
  it('should name the JavaScript an entry is bundled into', () => {
    expect(ServerBundler.outputOf('server/index.ts')).toBe('server/index.js')
    expect(ServerBundler.outputOf('server/index.js')).toBe('server/index.js')
  })
})
