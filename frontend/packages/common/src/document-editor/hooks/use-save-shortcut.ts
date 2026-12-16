import { useShortcut } from '../../shortcuts'

/** ⌘S (Ctrl+S on Windows and Linux) calls `onSave` instead of the browser saving the page. Nothing is bound without
 *  `onSave`. */
export function useSaveShortcut(onSave: (() => void) | undefined) {
  useShortcut('mod+s', () => onSave?.(), !!onSave)
}
