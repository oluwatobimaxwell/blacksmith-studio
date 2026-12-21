import { StudioTunnel, type TunnelHandlers, type TunnelSocket } from '../studio-tunnel.js'

class FakeSocket implements TunnelSocket {
  readonly sent: unknown[] = []
  onopen: (() => void) | null = null
  onmessage: ((event: { data: unknown }) => void) | null = null
  onclose: ((event: { code: number }) => void) | null = null

  send(data: string): void {
    this.sent.push(JSON.parse(data))
  }

  close(code = 1000): void {
    this.onclose?.({ code })
  }

  hear(message: object): void {
    this.onmessage?.({ data: JSON.stringify(message) })
  }
}

const READY = {
  type: 'ready',
  installation: 'i1',
  app: 'acme.roadmap.dev-1',
  workspace: 'Acme',
  token: 't',
  page: 'p',
  screens: 's',
}

describe('StudioTunnel', () => {
  let sockets: FakeSocket[]
  let handlers: TunnelHandlers & Record<string, ReturnType<typeof vi.fn>>
  let tunnel: StudioTunnel

  beforeEach(() => {
    vi.useFakeTimers()
    sockets = []
    handlers = {
      hello: vi.fn(async () => ({
        type: 'hello',
        key: 'k',
        manifest: { id: 'a', version: '1' },
        files: [],
        skills: {},
      })),
      ready: vi.fn(),
      request: vi.fn(async () => ({ status: 200, content_type: 'text/plain', body: 'aGk=' })),
      socket: vi.fn(),
      ended: vi.fn(),
      dropped: vi.fn(),
    } as never
    tunnel = new StudioTunnel('ws://studio/ws/apps/dev/', handlers, () => {
      const socket = new FakeSocket()
      sockets.push(socket)
      return socket
    })
    tunnel.connect()
  })

  afterEach(() => vi.useRealTimers())

  it("should say hello on connecting and answer each of Studio's requests by its id", async () => {
    sockets[0]!.onopen!()
    await vi.waitFor(() => expect(sockets[0]!.sent).toHaveLength(1))
    sockets[0]!.hear(READY)
    sockets[0]!.hear({ type: 'request', id: 'r1', to: 'server', method: 'GET', path: 'hi', headers: {}, body: '' })

    expect(handlers.ready).toHaveBeenCalledWith(expect.objectContaining({ token: 't' }), true)
    await vi.waitFor(() =>
      expect(sockets[0]!.sent[1]).toEqual({
        type: 'answer',
        id: 'r1',
        status: 200,
        content_type: 'text/plain',
        body: 'aGk=',
      }),
    )
  })

  it("should pass a frame's relayed socket on, opened, spoken on and closed", () => {
    const opened = { type: 'socket-open', id: 's1', path: 'ui/__vite_hmr?token=x', protocol: 'vite-hmr' }
    sockets[0]!.hear(opened)
    sockets[0]!.hear({ type: 'socket', id: 's1', data: 'ping' })
    sockets[0]!.hear({ type: 'socket-close', id: 's1' })

    expect(vi.mocked(handlers.socket).mock.calls.map(([message]) => message)).toEqual([
      opened,
      { type: 'socket', id: 's1', data: 'ping' },
      { type: 'socket-close', id: 's1' },
    ])
  })

  it('should connect again, waiting longer each time, when Studio goes away', () => {
    sockets[0]!.close(1006)
    expect(handlers.dropped).toHaveBeenCalledOnce()
    vi.advanceTimersByTime(1000)
    expect(sockets).toHaveLength(2)
    sockets[1]!.close(1006)
    vi.advanceTimersByTime(1000)
    expect(sockets).toHaveLength(2)
    vi.advanceTimersByTime(1000)
    expect(sockets).toHaveLength(3)
  })

  it('should end and not come back when Studio refuses it', () => {
    sockets[0]!.hear({ type: 'refused', detail: 'This CLI is signed out.' })
    sockets[0]!.close(4400)
    vi.advanceTimersByTime(20_000)

    expect(handlers.ended).toHaveBeenCalledWith('This CLI is signed out.')
    expect(sockets).toHaveLength(1)
  })

  it('should not end when its own older connection hears it was replaced', () => {
    const old = sockets[0]!
    tunnel.reconnect()
    old.hear({ type: 'replaced' })

    expect(handlers.ended).not.toHaveBeenCalled()
    expect(sockets).toHaveLength(2)
  })
})
