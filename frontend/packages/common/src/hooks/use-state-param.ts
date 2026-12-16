import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

type SetValue<T> = T | ((prev: T) => T)

/**
 * `useState`-shaped hook backed by a URL search param so the value
 * survives reloads, deep-links, and back/forward. Mirrors React's
 * setter API, including the functional updater form.
 *
 *   const [tab, setTab] = useStateParam<'feed' | 'developers'>('tab', 'feed')
 *
 * Strings + `undefined` are stored raw; other types JSON-encode.
 * Passing `null` as `key` makes the hook a no-op pass-through (handy
 * for surfaces that shouldn't persist).
 */
export function useStateParam<T>(key: string | null, initialValue: T): [T, (value: SetValue<T>) => void] {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawMode = isRawMode(initialValue)

  const value = key ? read(searchParams, key, initialValue, rawMode) : initialValue

  const persist = useCallback(
    (next: SetValue<T>) => {
      if (!key) return
      setSearchParams(
        (current) => {
          const params = new URLSearchParams(current)
          const prev = read(params, key, initialValue, rawMode)
          const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
          writeInto(params, key, resolved, initialValue, rawMode)
          return params
        },
        { replace: true },
      )
    },
    [key, initialValue, rawMode, setSearchParams],
  )

  return [value, persist]
}

function isRawMode<T>(initialValue: T): boolean {
  // Strings, `undefined`, and `null` initial values opt into raw
  // mode — the stored param keeps its string form on read instead
  // of round-tripping through `JSON.parse`. Without `null` here, a
  // `useStateParam<string | null>` setter that writes "123" would
  // re-read as the *number* 123 because JSON parses it greedily.
  return typeof initialValue === 'string' || typeof initialValue === 'undefined' || initialValue === null
}

function read<T>(params: URLSearchParams, key: string, fallback: T, rawMode: boolean): T {
  const raw = params.get(key)
  if (raw == null) return fallback
  if (rawMode) return raw as unknown as T
  try {
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeInto<T>(params: URLSearchParams, key: string, value: T, initialValue: T, rawMode: boolean): void {
  if (value === undefined || value === null || Object.is(value, initialValue)) {
    params.delete(key)
    return
  }
  if (rawMode || typeof value === 'string') {
    params.set(key, String(value))
    return
  }
  try {
    params.set(key, JSON.stringify(value))
  } catch {
    // unserialisable T → leave param untouched
  }
}
