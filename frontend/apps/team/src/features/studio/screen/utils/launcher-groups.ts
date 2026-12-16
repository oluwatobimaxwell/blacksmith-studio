import type { StudioPageGroup } from './studio-pages'

/** The launcher's items under their group, in the order the work goes, a group with nothing in it left out. */
export function launcherGroups<T extends { group: StudioPageGroup }>(
  items: readonly T[],
): { group: StudioPageGroup; items: T[] }[] {
  const order: StudioPageGroup[] = ['Work', 'Check', 'Ship']
  return order
    .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
    .filter((each) => each.items.length > 0)
}

/** Up to this many pages show as one row of tiles; more go in a column for each part of the work. */
const MOST_IN_A_ROW = 6

/** Whether the pages are few enough for one row of tiles, with no columns half empty. */
export function pagesFitOneRow(items: readonly unknown[]): boolean {
  return items.length <= MOST_IN_A_ROW
}
