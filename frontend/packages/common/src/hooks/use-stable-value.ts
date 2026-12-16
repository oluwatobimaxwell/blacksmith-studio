import { useRef } from 'react'

/**
 * `value`, or the one from the last render when `isSame` says they match: a
 * fresh object that reads the same keeps the old identity, so memos and
 * memoised children downstream do not redo their work.
 */
export function useStableValue<T>(value: T, isSame: (a: T, b: T) => boolean): T {
  const kept = useRef(value)
  if (kept.current !== value && !isSame(kept.current, value)) kept.current = value
  return kept.current
}
