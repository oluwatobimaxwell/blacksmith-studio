import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'

export interface Seen {
  method: string
  path: string
  authorization: string
  body: unknown
}

type Answer = { status: number; body?: unknown }

/** Studio's API, for tests: answers each "METHOD /path" it is given, 404 for others, and keeps what it was asked. */
export class FakeStudio {
  readonly seen: Seen[] = []
  private server?: Server
  private readonly answers: Map<string, Answer | ((url: string) => Answer)>

  constructor(answers: Record<string, Answer | ((url: string) => Answer)>) {
    this.answers = new Map(Object.entries(answers))
  }

  async start(): Promise<string> {
    this.server = createServer(async (request, response) => {
      let text = ''
      for await (const chunk of request) text += chunk
      const key = `${request.method} ${request.url}`
      this.seen.push({
        method: request.method!,
        path: request.url!,
        authorization: request.headers.authorization ?? '',
        body: request.headers['content-type'] === 'application/json' && text ? JSON.parse(text) : text || undefined,
      })
      const found = this.answers.get(key) ?? { status: 404, body: { detail: 'Not found.' } }
      const { status, body } = typeof found === 'function' ? found(this.url) : found
      response.writeHead(status, { 'Content-Type': 'application/json' })
      response.end(body === undefined ? '' : JSON.stringify(body))
    })
    await new Promise<void>((done) => this.server!.listen(0, '127.0.0.1', done))
    return this.url
  }

  get url() {
    return `http://127.0.0.1:${(this.server!.address() as AddressInfo).port}`
  }

  stop() {
    return new Promise((done) => this.server?.close(done))
  }
}
