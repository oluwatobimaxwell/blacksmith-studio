/** A page as the "+" menu opens it: a new tab of one that opens in more than one, else the tab it has. */
export function addMenuEntry<T extends { value: V; repeats?: unknown; onOpen: () => void }, V>(
  entry: T,
  openNew: (value: V) => void,
): T {
  return { ...entry, onOpen: entry.repeats ? () => openNew(entry.value) : entry.onOpen }
}
