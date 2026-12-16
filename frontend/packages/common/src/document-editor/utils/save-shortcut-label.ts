/** The save shortcut as this machine writes it. */
export function saveShortcutLabel(): string {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform)
  return isMac ? '⌘S' : 'Ctrl+S'
}
