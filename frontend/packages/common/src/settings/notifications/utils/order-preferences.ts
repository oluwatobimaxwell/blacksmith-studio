import type { NotificationPreference } from '@blacksmith/api'
import type { CategoryCopy } from './category-copy'

export interface PreferenceItem {
  isOn: boolean
  copy: CategoryCopy
}

/** The server's rows in the page's order, each with its words. A
 *  category the page has no words for is left out rather than shown
 *  under its code. */
export function orderPreferences(rows: NotificationPreference[], categories: CategoryCopy[]): PreferenceItem[] {
  return categories.flatMap((copy) => {
    const row = rows.find((one) => one.category === copy.category)
    return row ? [{ isOn: row.email_enabled, copy }] : []
  })
}
