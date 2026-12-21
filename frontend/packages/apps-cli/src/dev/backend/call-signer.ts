import { createHash, createHmac, randomBytes } from 'node:crypto'
import { headerOf } from './header-of.js'

/** A call as its signature covers it. */
export interface SignedCall {
  time: string
  method: string
  /** As sent: the path and its query, "/notes?x=1". */
  path: string
  body: Uint8Array
  token: string
  project: string
  person: string
}

/** Signs the calls `dev` passes on to the app's backend as Studio signs a hosted one's, with a key made for this run,
 *  which the backend is started with. The SDK's `CallSignature` checks them: the two must sign alike, and their tests
 *  share a call and its signature with Studio's own. */
export class CallSigner {
  readonly key = randomBytes(32).toString('hex')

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

  /** The call's headers with its time and signature added. */
  headers(
    method: string,
    path: string,
    headers: Record<string, string>,
    body: Uint8Array = new Uint8Array(),
  ): Record<string, string> {
    const time = String(Math.floor(Date.now() / 1000))
    const signature = CallSigner.sign(this.key, {
      time,
      method,
      path,
      body,
      token: headerOf(headers, 'x-studio-token'),
      project: headerOf(headers, 'x-studio-project'),
      person: headerOf(headers, 'x-studio-person'),
    })
    return { ...headers, 'X-Studio-Time': time, 'X-Studio-Signature': signature }
  }
}
