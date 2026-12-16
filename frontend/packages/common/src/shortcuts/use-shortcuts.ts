import { useEffect, useRef } from 'react'
import { isMac } from './is-mac'
import { isTyping } from './is-typing'
import { isModified, matchesShortcut, parseShortcut } from './shortcut-keys'

export interface ShortcutBinding {
  /** As `parseShortcut` reads it: `mod+k`, `mod+p`, `/`. */
  combo: string
  onTrigger: () => void
  /** Whether it fires while the caret is in a text field. By default only a shortcut held with ⌘, Ctrl or Alt does:
   *  a bare key there is typing. */
  inFields?: boolean
}

/** Keyboard shortcuts for as long as the component is on screen, the same on a Mac, Windows and Linux. A key that
 *  answers goes no further: not to the browser (⌘P does not print) and not to the page. Off while
 *  `isEnabled` is false, so only one place answers a key at a time. The latest bindings are used without listening
 *  again on every render. */
export function useShortcuts(bindings: readonly ShortcutBinding[], isEnabled = true) {
  const latest = useRef(bindings)
  latest.current = bindings

  useEffect(() => {
    if (!isEnabled) return
    const mac = isMac()
    const onKeyDown = (event: KeyboardEvent) => {
      for (const binding of latest.current) {
        const keys = parseShortcut(binding.combo, mac)
        if (!matchesShortcut(event, keys)) continue
        if (isTyping(event.target) && !(binding.inFields ?? isModified(keys))) continue
        event.preventDefault()
        event.stopPropagation()
        binding.onTrigger()
        return
      }
    }
    // Heard first, before a field or editor on the page can keep the key to itself.
    window.addEventListener('keydown', onKeyDown, { capture: true })
    return () => window.removeEventListener('keydown', onKeyDown, { capture: true })
  }, [isEnabled])
}

/** One shortcut, as `useShortcuts`. */
export function useShortcut(combo: string, onTrigger: () => void, isEnabled = true) {
  useShortcuts([{ combo, onTrigger }], isEnabled)
}
