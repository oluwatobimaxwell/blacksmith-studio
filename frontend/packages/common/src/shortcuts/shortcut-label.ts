import { parseShortcut } from './shortcut-keys'

const MAC_GLYPHS = { ctrl: '⌃', alt: '⌥', shift: '⇧', meta: '⌘' } as const
const OTHER_NAMES = { ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift', meta: 'Win' } as const
// Each system's own order: ⌃⌥⇧⌘ on a Mac, Ctrl+Alt+Shift elsewhere.
const ORDER = ['ctrl', 'alt', 'shift', 'meta'] as const

/** A shortcut's keys as this system names them, in its order: `⌘P` on a Mac, `Ctrl+P` on Windows and Linux. */
export function shortcutLabel(combo: string, mac: boolean): string[] {
  const keys = parseShortcut(combo, mac)
  const names = mac ? MAC_GLYPHS : OTHER_NAMES
  return [...ORDER.filter((modifier) => keys[modifier]).map((modifier) => names[modifier]), keys.key.toUpperCase()]
}

/** A shortcut written out as text, as its hint shows it: `⌘ P` on a Mac, `Ctrl+P` on Windows and Linux. */
export function shortcutText(combo: string, mac: boolean): string {
  return shortcutLabel(combo, mac).join(mac ? ' ' : '+')
}
