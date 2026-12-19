import type { TunnelAnswer } from './tunnel-messages.js'

/** Answers to Studio's requests, their bodies base64 as the tunnel carries them. */
export class TunnelAnswers {
  static bytes(status: number, contentType: string, body: Uint8Array): TunnelAnswer {
    return { status, content_type: contentType, body: Buffer.from(body).toString('base64') }
  }

  static text(status: number, text: string): TunnelAnswer {
    return TunnelAnswers.bytes(status, 'text/plain; charset=utf-8', Buffer.from(text))
  }
}
