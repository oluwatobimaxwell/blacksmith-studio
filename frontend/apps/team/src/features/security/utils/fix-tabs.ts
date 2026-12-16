import type { ByStatus } from '@blacksmith/api'

export type FixTab = keyof ByStatus

/** The fix plan's tabs, and what each says when it is empty. */
export const FIX_TABS: readonly { value: FixTab; label: string; empty: string }[] = [
  { value: 'open', label: 'To fix', empty: 'Nothing open. The last scan came back clear.' },
  { value: 'fixed', label: 'Fixed', empty: 'Nothing fixed yet. A fix shows here once a scan no longer finds it.' },
  { value: 'muted', label: 'Muted', empty: 'Nothing muted.' },
]
