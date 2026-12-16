/** One shortcut: the keys pressed together, as shown on their caps, and what they do. */
export interface ShortcutRow {
  keys: string[]
  description: string
}

/** Shortcuts shown together under one heading. */
export interface ShortcutGroup {
  title: string
  rows: ShortcutRow[]
}
