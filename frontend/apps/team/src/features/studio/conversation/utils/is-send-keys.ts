/** ⌘↵ on a Mac, Ctrl+Enter elsewhere: what sends an answer from a question card. */
export function isSendKeys(event: { key: string; metaKey: boolean; ctrlKey: boolean }): boolean {
  return event.key === 'Enter' && (event.metaKey || event.ctrlKey)
}
