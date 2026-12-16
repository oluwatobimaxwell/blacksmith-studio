const TYPING_TAGS = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

/** A key pressed here is being typed, not a shortcut: a field, a list to pick from, or editable text. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  return target.isContentEditable || TYPING_TAGS.has(target.tagName)
}
