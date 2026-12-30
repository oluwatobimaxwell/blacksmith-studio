import type { EmailSend, EmailSent } from './email-types.js'
import { StudioClient } from './studio-client.js'

/** Email to any address, sent with Studio's mail as the app's workspace. A workspace's apps may send 200 a day, and
 *  10 a day to one address: past either, `send` throws a `StudioError` of 429, saying when it may send again. */
export class AppEmail {
  constructor(private readonly client: StudioClient) {}

  send(email: EmailSend) {
    return this.client.call<EmailSent>('POST', 'email/send/', email)
  }
}
