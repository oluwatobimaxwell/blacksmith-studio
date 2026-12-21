import type { IncomingMessage, ServerResponse } from 'node:http'

/** The most of a request's body read: Studio sends far less. */
const LONGEST_BODY = 5 * 1024 * 1024

/** A body past the most read. */
export class BodyTooLarge extends Error {
  constructor() {
    super('The request is too large.')
    this.name = 'BodyTooLarge'
  }
}

/** A request's whole body. */
export async function readBody(request: IncomingMessage): Promise<Buffer> {
  const chunks: Buffer[] = []
  let size = 0
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.byteLength
    if (size > LONGEST_BODY) throw new BodyTooLarge()
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

/** A body's JSON, or {} for none. */
export function jsonOf(body: Uint8Array): unknown {
  const text = Buffer.from(body).toString('utf8')
  return text ? JSON.parse(text) : {}
}

export function sendJson(response: ServerResponse, status: number, body: unknown) {
  response.writeHead(status, { 'Content-Type': 'application/json' })
  response.end(JSON.stringify(body))
}
