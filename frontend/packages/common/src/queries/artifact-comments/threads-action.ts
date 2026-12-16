/** The action a document event carries when only its comment threads changed. */
export const THREADS_ACTION = 'threads'

/** Whether a document event is about the document itself, not only its comment threads. */
export function isDocumentChange(message: { action?: string }) {
  return message.action !== THREADS_ACTION
}
