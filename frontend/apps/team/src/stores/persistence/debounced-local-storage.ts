import { debounce } from 'lodash-es'
import type { PersistStorage, StorageValue } from 'zustand/middleware'

/** How long changes rest before they are written down, and the longest typing can hold a write off. */
const WRITE_AFTER_MS = 400
const WRITE_AT_LEAST_EVERY_MS = 2000

/** Local storage for a Zustand `persist` store that changes with every key, as drafts do. A change is only held, by
 *  reference: it is turned into text and written once changes rest (or every two seconds of steady typing), and
 *  whatever waits is written as the page is left. Reads see a change before it is written. Storage that is full or
 *  private keeps the state in memory only. */
export function debouncedLocalStorage<S>(): PersistStorage<S> & { flush: () => void } {
  const waiting = new Map<string, StorageValue<S>>()
  const write = debounce(
    () => {
      waiting.forEach((value, name) => {
        try {
          window.localStorage.setItem(name, JSON.stringify(value))
        } catch {
          // Full or private storage: the state lives on in memory.
        }
      })
      waiting.clear()
    },
    WRITE_AFTER_MS,
    { maxWait: WRITE_AT_LEAST_EVERY_MS },
  )
  if (typeof window !== 'undefined') window.addEventListener('pagehide', write.flush)
  return {
    getItem: (name) => {
      const held = waiting.get(name)
      if (held) return held
      try {
        const raw = window.localStorage.getItem(name)
        return raw === null ? null : (JSON.parse(raw) as StorageValue<S>)
      } catch {
        return null
      }
    },
    setItem: (name, value) => {
      waiting.set(name, value)
      write()
    },
    removeItem: (name) => {
      waiting.delete(name)
      try {
        window.localStorage.removeItem(name)
      } catch {
        // Nothing to take out where storage cannot be reached.
      }
    },
    flush: write.flush,
  }
}
