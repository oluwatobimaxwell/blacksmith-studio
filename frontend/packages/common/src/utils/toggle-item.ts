/** `list` with `item` taken off when it is in it, or added at its end when it is not. */
export function toggleItem<T>(list: readonly T[], item: T): T[] {
  return list.includes(item) ? list.filter((each) => each !== item) : [...list, item]
}
