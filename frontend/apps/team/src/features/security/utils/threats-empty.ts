import { FIX_TABS, type FixTab } from './fix-tabs'

/** What a tab of threats says with nothing in it: across the project, or at the place picked on the map. */
export function threatsEmpty(tab: FixTab, place: string | null): string {
  if (place) return `Nothing ${tab === 'open' ? 'to fix' : tab} in ${place}.`
  return FIX_TABS.find((each) => each.value === tab)?.empty ?? ''
}
