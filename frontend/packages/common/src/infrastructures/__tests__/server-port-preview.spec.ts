import { describe, expect, it } from 'vitest'
import { serverPortPreview } from '../utils/server-port-preview'

describe('serverPortPreview', () => {
  const file = {
    port: 5173,
    ports: [
      { published: 8000, target: 8000 },
      { published: 8443, target: 8000 },
    ],
  }

  it("should show the Compose file's ports as written", () => {
    expect(serverPortPreview('file', file)).toEqual([
      { server: '8000', container: 8000 },
      { server: '8443', container: 8000 },
    ])
  })

  it('should give each container port the file opens a server port at deploy, once', () => {
    expect(serverPortPreview('auto', file)).toEqual([{ server: 'Given at deploy', container: 8000 }])
  })

  it('should give the port it listens on when the file opens none, and nothing when it says none', () => {
    expect(serverPortPreview('auto', { port: 5173, ports: [] })).toEqual([
      { server: 'Given at deploy', container: 5173 },
    ])
    expect(serverPortPreview('auto', { port: null, ports: [] })).toEqual([])
  })
})
