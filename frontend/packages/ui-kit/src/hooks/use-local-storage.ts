import { useWebStorage, type SetValue } from './use-web-storage'

/**
 * `useState` that persists to `localStorage` — survives a reload and
 * a closed tab, and stays in sync across tabs via the `storage`
 * event.
 *
 * For something the reader should find again tomorrow: a draft, a
 * recents list, a remembered layout. When the right lifetime is "until
 * they come back", reach for `useSessionStorage` instead.
 *
 * See `useWebStorage` for the shared behaviour, including what
 * `key: null` does.
 */
export function useLocalStorage<T>(key: string | null, initialValue: T): [T, (value: SetValue<T>) => void] {
  return useWebStorage('localStorage', key, initialValue)
}
