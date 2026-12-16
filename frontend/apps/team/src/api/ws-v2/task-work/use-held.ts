import { useRef } from 'react'

/**
 * `value`, or the last one seen for the same `key` once it is null again. For
 * what the channel's history held and then let go as newer messages pushed it
 * out: it was sent, so it still stands.
 */
export function useHeld<T>(value: T | null, key: string): T | null {
  const held = useRef<{ key: string; value: T } | null>(null)
  if (value !== null) held.current = { key, value }
  return held.current?.key === key ? held.current.value : null
}
