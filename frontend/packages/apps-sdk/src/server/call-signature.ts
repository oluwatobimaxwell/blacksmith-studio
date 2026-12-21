import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { IncomingMessage } from 'node:http'
import { STUDIO_HEADERS } from './studio-headers.js'
import { headerOf } from './utils/index.js'

/** How far a call's time may be from this backend's, in seconds. */
const LEEWAY_SECONDS = 5 * 60

/** What a call's signature covers. */
export interface SignedCall {
  /** Seconds since 1970, as Studio sent it. */
  time: string
  method: string
  /** As sent: the path and its query, "/notes?x=1". */
  path: string
  body: Uint8Array
  /** The person's token, the project and the person, as headers carry them; '' where a call has none, as an event. */
  token: string
  project: string
  person: string
}

/** A call from Studio to an app's backend, signed with the backend's own key: HMAC-SHA256 over its time, method,
 *  path, body's hash and who it is for, one per line. Studio signs it, and the backend checks it before anything else. */
export class CallSignature {
  /** A request as its signature covers it, and the signature it came with. */
  static of(incoming: IncomingMessage, body: Uint8Array): { call: SignedCall; signature: string } {
    return {
      call: {
        time: headerOf(incoming, STUDIO_HEADERS.time),
        method: incoming.method ?? 'GET',
        path: incoming.url ?? '/',
        body,
        token: headerOf(incoming, STUDIO_HEADERS.token),
        project: headerOf(incoming, STUDIO_HEADERS.project),
        person: headerOf(incoming, STUDIO_HEADERS.person),
      },
      signature: headerOf(incoming, STUDIO_HEADERS.signature),
    }
  }

  static sign(key: string, call: SignedCall): string {
    const lines = [
      call.time,
      call.method.toUpperCase(),
      call.path,
      createHash('sha256').update(call.body).digest('hex'),
      call.token,
      call.project,
      call.person,
    ]
    return createHmac('sha256', key).update(lines.join('\n')).digest('hex')
  }

  /** Whether `signature` is the call's, and its time near enough to now. */
  static passes(key: string, call: SignedCall, signature: string, now = Date.now()): boolean {
    const time = Number(call.time)
    if (!Number.isInteger(time) || Math.abs(now / 1000 - time) > LEEWAY_SECONDS) return false
    const wanted = Buffer.from(CallSignature.sign(key, call), 'hex')
    const given = Buffer.from(signature, 'hex')
    return given.length === wanted.length && timingSafeEqual(given, wanted)
  }
}
