import { useShortcuts } from '../../shortcuts'

/**
 * ⌘K (Ctrl+K on Windows and Linux) anywhere, plus `/` when the caret is not in a field.
 *
 * `/` is the cheapest possible reach for search and costs nothing —
 * but only outside a text field, or it eats a slash mid-sentence in
 * the message composer. `⌘K` always works, including from inside a
 * field, because that is the contract everyone already knows.
 */
export function useSearchHotkey(onTrigger: () => void) {
  useShortcuts([
    { combo: 'mod+k', onTrigger },
    { combo: '/', onTrigger },
  ])
}
