import type { AppSection } from '../../apps/types'
import { OUTSIDE_APPS_SECTION } from '../../apps/utils/outside-apps-section'

/** The launcher's items under their group, in the order the work goes, a group with nothing in it left out. */
export function launcherGroups<T extends { group: AppSection }>(
  items: readonly T[],
): { group: AppSection; items: T[] }[] {
  const order: AppSection[] = ['Work', 'Check', 'Ship']
  return order
    .map((group) => ({ group, items: items.filter((item) => item.group === group) }))
    .filter((each) => each.items.length > 0)
}

/** The items Studio comes with, apart from the outside apps' own, each in the order it is shown. */
export function splitOutsideApps<T extends { group: AppSection }>(items: readonly T[]): { studio: T[]; apps: T[] } {
  return {
    studio: items.filter((item) => item.group !== OUTSIDE_APPS_SECTION),
    apps: items.filter((item) => item.group === OUTSIDE_APPS_SECTION),
  }
}

/** Up to this many pages show as one row of tiles; more go in a column for each part of the work. */
const MOST_IN_A_ROW = 6

/** Whether the pages are few enough for one row of tiles, with no columns half empty. */
export function pagesFitOneRow(items: readonly unknown[]): boolean {
  return items.length <= MOST_IN_A_ROW
}
