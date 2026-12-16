/**
 * A shortcut is written once, for every system: `mod+k`, `mod+shift+f`, `/`.
 *
 * - `mod` is ⌘ on a Mac and Ctrl on Windows and Linux.
 * - `ctrl`, `alt`, `shift` and `meta` mean those keys everywhere.
 *
 * Letters and digits are matched by the key's place (`event.code`), so Alt on a Mac, which types `∂` for D, and
 * keyboards that are not QWERTY still match. Other keys are matched by what they type, and Shift is not required of
 * them unless written, as `/` needs Shift on some keyboards.
 */
export interface ShortcutKeys {
  meta: boolean
  ctrl: boolean
  alt: boolean
  shift: boolean
  key: string
}

export function parseShortcut(combo: string, mac: boolean): ShortcutKeys {
  const parts = combo.toLowerCase().split('+')
  const key = parts.pop() ?? ''
  const keys: ShortcutKeys = { meta: false, ctrl: false, alt: false, shift: false, key }
  for (const part of parts) {
    if (part === 'mod') keys[mac ? 'meta' : 'ctrl'] = true
    else if (part === 'meta' || part === 'ctrl' || part === 'alt' || part === 'shift') keys[part] = true
  }
  return keys
}

const ALPHANUMERIC = /^[a-z0-9]$/

export function matchesShortcut(event: KeyboardEvent, keys: ShortcutKeys): boolean {
  if (event.metaKey !== keys.meta || event.ctrlKey !== keys.ctrl || event.altKey !== keys.alt) return false
  if (ALPHANUMERIC.test(keys.key)) {
    if (event.shiftKey !== keys.shift) return false
    const place = /\d/.test(keys.key) ? `Digit${keys.key}` : `Key${keys.key.toUpperCase()}`
    return event.code === place || event.key.toLowerCase() === keys.key
  }
  if (keys.shift && !event.shiftKey) return false
  return event.key.toLowerCase() === keys.key
}

/** Whether a shortcut has a modifier that typing never uses, so it may fire inside a text field. */
export function isModified(keys: ShortcutKeys): boolean {
  return keys.meta || keys.ctrl || keys.alt
}
