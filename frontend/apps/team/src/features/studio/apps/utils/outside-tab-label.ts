import type { OutsideApp } from '@blacksmith/api'

/** What an outside app's tab is called; a dev install's says so, as it sits beside the uploaded app of its name. */
export function outsideTabLabel(outside: Pick<OutsideApp, 'group' | 'development'>): string {
  return outside.development ? `${outside.group.label} (dev)` : outside.group.label
}
