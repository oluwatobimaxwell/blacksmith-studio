import { useWebStorage, type SetValue } from './use-web-storage'

/**
 * `useState` that persists to `sessionStorage` — survives a reload and
 * a navigation, and is gone when the tab closes.
 *
 * For something whose right lifetime is "not right now" rather than
 * "never again": a dismissed prompt, a collapsed panel, a step
 * somebody skipped. Putting one of those in `localStorage` turns a
 * single click into a permanent decision, which is rarely what the
 * click meant.
 *
 * See `useWebStorage` for the shared behaviour, including what
 * `key: null` does.
 */
export function useSessionStorage<T>(key: string | null, initialValue: T): [T, (value: SetValue<T>) => void] {
  return useWebStorage('sessionStorage', key, initialValue)
}
