const APP_REQUEST = /^In the app (.+?) \(`([^`]+)`\): /

/** The app a message asks a change of, as `appAskMessage` wrote it, and the words after it; a message about no app comes
 *  back as it was. */
export function appRequestInMessage(text: string): { app: { name: string; key: string } | null; text: string } {
  const match = APP_REQUEST.exec(text)
  if (!match) return { app: null, text }
  const [whole, name = '', key = ''] = match
  return { app: { name, key }, text: text.slice(whole.length) }
}
