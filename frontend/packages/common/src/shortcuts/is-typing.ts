const EDITABLE = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** Whether a key press lands in a text field, where a bare key is typing rather than a shortcut. */
export function isTyping(target: EventTarget | null): boolean {
  const element = target as HTMLElement | null
  return !!element && (EDITABLE.has(element.tagName) || element.isContentEditable)
}
