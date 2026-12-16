import { FIX_TABS, type FixTab } from './fix-tabs'

/** The tab an address names, or To fix when it names none it knows. */
export function fixTabOf(raw: string): FixTab {
  return FIX_TABS.find((tab) => tab.value === raw)?.value ?? 'open'
}
