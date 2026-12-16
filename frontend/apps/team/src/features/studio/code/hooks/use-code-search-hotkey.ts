import { useShortcut } from '@blacksmith/common/shortcuts'

/** ⌘⇧F (Ctrl+Shift+F on Windows and Linux) goes to the code search, as it does in an editor. Not ⌘K, which is the
 *  app's own search. Off while `isEnabled` is false, so only one place answers it at a time. */
export function useCodeSearchHotkey(onTrigger: () => void, isEnabled = true) {
  useShortcut('mod+shift+f', onTrigger, isEnabled)
}
