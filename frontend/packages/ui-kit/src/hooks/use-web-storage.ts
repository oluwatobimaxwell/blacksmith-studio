import { useCallback, useEffect, useState } from 'react'

export type SetValue<T> = T | ((prev: T) => T)

/** Which of the two Web Storage areas a hook is bound to. Named
 *  rather than passed as the object itself: `window.sessionStorage`
 *  throws on access in some privacy modes, so it has to be reached
 *  for inside the try, not captured at call time. */
export type StorageArea = 'localStorage' | 'sessionStorage'

/**
 * `useState` that persists to Web Storage. The shared body behind
 * `useLocalStorage` and `useSessionStorage` — the two differ only in
 * which area they name and how long the value therefore lives.
 *
 * Mirrors the `useState` API: the setter takes a value or an updater.
 *
 * Pass `key: null` to disable persistence entirely; the hook then
 * behaves like a plain `useState`. This makes it safe to call
 * unconditionally from components that only sometimes want to persist
 * (no rule-of-hooks gymnastics).
 *
 * JSON-serialises on write. Falls back to `initialValue` whenever
 * storage is unavailable (SSR, private mode, parse errors).
 */
export function useWebStorage<T>(
  area: StorageArea,
  key: string | null,
  initialValue: T,
): [T, (value: SetValue<T>) => void] {
  const [value, setValue] = useState<T>(() => (key ? read(area, key, initialValue) : initialValue))

  // A caller whose key is derived from routing (one entry per
  // conversation, per document, …) points the hook at a different slot
  // mid-life; re-read so it doesn't keep serving the old key's value.
  const [activeKey, setActiveKey] = useState(key)
  if (activeKey !== key) {
    setActiveKey(key)
    setValue(key ? read(area, key, initialValue) : initialValue)
  }

  const persist = useCallback(
    (next: SetValue<T>) => {
      setValue((prev) => {
        const resolved = typeof next === 'function' ? (next as (p: T) => T)(prev) : next
        if (key) write(area, key, resolved)
        return resolved
      })
    },
    [area, key],
  )

  // Keeps other windows on the same storage area in step. That is
  // every tab for `localStorage`; for `sessionStorage` it is normally
  // none, since the area belongs to one tab — the listener is kept
  // rather than special-cased because a browser that does share it
  // (a duplicated tab) should stay in sync too, and one that does not
  // simply never fires.
  useEffect(() => {
    if (!key || typeof window === 'undefined') return
    const onStorage = (event: StorageEvent) => {
      if (event.key !== key) return
      if (event.storageArea && event.storageArea !== areaOf(area)) return
      setValue(read(area, key, initialValue))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [area, key, initialValue])

  return [value, persist]
}

function areaOf(area: StorageArea): Storage | null {
  if (typeof window === 'undefined') return null
  try {
    return window[area]
  } catch {
    return null
  }
}

function read<T>(area: StorageArea, key: string, fallback: T): T {
  try {
    const raw = areaOf(area)?.getItem(key)
    if (raw == null) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function write<T>(area: StorageArea, key: string, value: T): void {
  try {
    areaOf(area)?.setItem(key, JSON.stringify(value))
  } catch {
    /* swallow — quota / private mode */
  }
}
