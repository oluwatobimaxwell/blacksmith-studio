import { useEffect, useRef, useState } from 'react'

interface Args {
  count: number
  /** Resets the highlight to the first item when it changes, as the list is narrowed. */
  resetOn: unknown
  onPick: (index: number) => void
  onDismiss: () => void
  /** What Tab does in place of picking, where the picker has more to it: going into a folder. */
  onComplete?: (index: number) => void
}

/**
 * The keys a picker over a text field answers while it is open: arrows move
 * the highlight, Enter or Tab picks it (Tab completes it instead where the picker
 * says how), Escape closes. Caught before the field sees them, so Enter picks
 * instead of sending. One listener for as long as the picker is open: what it
 * calls is read fresh on each key, so a caller's handlers drawn anew each render
 * cost nothing. Its list, given `listRef`, keeps the one marked (`data-active`)
 * in view.
 */
export function usePickerKeys({ count, resetOn, onPick, onDismiss, onComplete }: Args) {
  const [active, setActive] = useState(0)
  useEffect(() => setActive(0), [resetOn, count])

  const listRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    listRef.current?.querySelector('[data-active]')?.scrollIntoView({ block: 'nearest' })
  }, [active])

  const latest = useRef({ active, count, onPick, onDismiss, onComplete })
  latest.current = { active, count, onPick, onDismiss, onComplete }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const now = latest.current
      if (now.count === 0) return
      if (e.key === 'ArrowDown') {
        e.preventDefault()
        setActive((i) => (i + 1) % now.count)
      } else if (e.key === 'ArrowUp') {
        e.preventDefault()
        setActive((i) => (i - 1 + now.count) % now.count)
      } else if (e.key === 'Tab' && now.onComplete) {
        e.preventDefault()
        e.stopPropagation()
        now.onComplete(now.active)
      } else if (e.key === 'Enter' || e.key === 'Tab') {
        e.preventDefault()
        e.stopPropagation()
        now.onPick(now.active)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        now.onDismiss()
      }
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [])

  return { active, setActive, listRef }
}
