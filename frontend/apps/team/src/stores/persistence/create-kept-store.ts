import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { debouncedLocalStorage } from './debounced-local-storage'

interface Options<S> {
  /** The local-storage key it is kept under. */
  name: string
  /** Its state before anything is read back, with whatever was carried in from before. */
  initial: S
  /** What of it is kept, when not all of it. */
  partialize?: (state: S) => S
  /** Its shape's number: raised when the shape changes, so a copy kept in an older shape is left unread. */
  version?: number
}

/** A store made once and kept in this browser, written down once changes rest. The first time it is made, it is
 *  written down at once, so whatever was carried into `initial` is kept and is not looked for again. */
export function createKeptStore<S extends object>({ name, initial, partialize, version = 1 }: Options<S>) {
  const storage = debouncedLocalStorage<S>()
  let isNew = false
  try {
    isNew = window.localStorage.getItem(name) === null
  } catch {
    // Unreachable storage: nothing to write down either.
  }
  const useStore = create<S>()(
    persist(() => initial, { name, version, migrate: () => initial, storage, ...(partialize ? { partialize } : {}) }),
  )
  if (isNew) useStore.setState({})
  return { useStore, storage }
}
