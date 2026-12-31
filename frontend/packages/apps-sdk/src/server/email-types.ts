/** An email for Studio to send with its own mail, to any address. Studio lays it out in its template, from its own
 *  address under the app's name ("Agreement Desk via Blacksmith Studio"), with an Unsubscribe link: text, not HTML.
 *  Needs the `email:send` permission. */
export interface EmailSend {
  /** 1 to 10 addresses; each gets an email of its own, none seeing the others. */
  to: string[]
  /** One line, at most 150 characters. */
  subject: string
  /** At most 10,000 characters; its line breaks are kept. */
  text: string
  /** One button: its label (at most 40 characters) and the web address it opens. */
  action?: { label: string; url: string }
  /** The app's own name for this send. Sent again with the same key, an address already sent it gets nothing
   *  more, so a retry never emails anyone twice. */
  key?: string
}

/** What became of each address, in the order given. */
export interface EmailSent {
  emails: SentEmail[]
}

export interface SentEmail {
  id: string
  /** The address, lower-cased. */
  to: string
  /** `queued` for Studio's mail, `sent` or `failed` once it went (for a key sent before), or `suppressed`: the address
   *  unsubscribed from this workspace's apps, and is not sent to. */
  state: 'queued' | 'sent' | 'failed' | 'suppressed'
}
