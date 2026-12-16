import { useLocalStorage } from '@blacksmith/ui-kit'

/** One empty list for every key, so an empty one keeps its identity between renders. */
const NONE: never[] = []

/** A list kept in the browser under `storageKey`, so a reload keeps it; one added twice, by its key, is kept once. */
export function useKeptList<T extends { key: string }>(storageKey: string) {
  const [items, setItems] = useLocalStorage<T[]>(storageKey, NONE)
  return {
    items,
    add: (added: readonly T[]) =>
      setItems((was) => [...was, ...added.filter((item) => !was.some((each) => each.key === item.key))]),
    remove: (key: string) => setItems((was) => was.filter((item) => item.key !== key)),
    clear: () => setItems(NONE),
  }
}
