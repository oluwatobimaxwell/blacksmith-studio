/**
 * What a visitor has agreed to.
 *
 * Strictly necessary cookies are deliberately not a category. They
 * carry the session, the colour mode and this choice itself, so there
 * is nothing to consent to and a toggle for them would be a control
 * that lies about what it does. The preferences dialog shows the row
 * so people can see what is always on; it is never stored.
 */

export interface ConsentChoice {
  /** Product measurement: which pages get used, and how far people get. */
  analytics: boolean
  /** Advertising pixels, which report back to the ad platform. */
  marketing: boolean
}

export const ACCEPT_ALL: ConsentChoice = { analytics: true, marketing: true }

export const REJECT_NON_ESSENTIAL: ConsentChoice = {
  analytics: false,
  marketing: false,
}

export interface ConsentSnapshot {
  /**
   * False until the cookie has been read. Server renders and the
   * hydration pass both see `false`, which is what keeps the notice
   * out of prerendered HTML: a statically exported page cannot know
   * what this visitor already chose, and shipping the bar to everyone
   * and hiding it on hydration is a flash for every returning reader.
   */
  ready: boolean
  /** Null when nobody has answered yet. */
  choice: ConsentChoice | null
  /** Closed without answering. This tab only, and consents to nothing. */
  deferred: boolean
}
