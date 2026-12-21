import type { SocketToStudio } from '../tunnel/tunnel-messages.js'

/** The screens' websockets to the dev server, each the CLI's end of one a frame opened on Studio, by Studio's id for
 *  it. What either side sends passes along as it is; either closing closes the other. */
export class ScreenSockets {
  private readonly sockets = new Map<string, WebSocket>()

  constructor(private readonly toStudio: (message: SocketToStudio) => void) {}

  open(id: string, address: string, protocol: string): void {
    const socket = new WebSocket(address, protocol)
    this.sockets.set(id, socket)
    socket.onmessage = (event) => this.toStudio({ type: 'socket', id, data: String(event.data) })
    socket.onclose = () => {
      if (this.sockets.delete(id)) this.toStudio({ type: 'socket-close', id })
    }
  }

  send(id: string, data: string): void {
    const socket = this.sockets.get(id)
    if (socket?.readyState === WebSocket.CONNECTING)
      socket.addEventListener('open', () => socket.send(data), { once: true })
    else if (socket?.readyState === WebSocket.OPEN) socket.send(data)
  }

  /** Studio's end closed: close this one, telling Studio nothing back. */
  close(id: string): void {
    const socket = this.sockets.get(id)
    this.sockets.delete(id)
    socket?.close()
  }

  closeAll(): void {
    for (const id of [...this.sockets.keys()]) this.close(id)
  }
}
