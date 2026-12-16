/** The list with `item` in the place of the one of the same id; null when the list does not hold it. */
export function replaceById<T extends { id: string }>(list: readonly T[] | undefined, item: T): T[] | null {
  if (!list?.some((each) => each.id === item.id)) return null
  return list.map((each) => (each.id === item.id ? item : each))
}
