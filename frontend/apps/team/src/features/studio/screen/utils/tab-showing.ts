import type { StudioView } from '@/stores'
import { repeatsOf } from './studio-pages'
import { tabPageOf } from './tab-keys'

type TabFields = Pick<StudioView, 'page' | 'tabViews'> & Partial<StudioView>

/** A field of the tab `key`'s own, as text: the shown tab's from the view, another's from what it keeps; '' for none. */
export function tabField(view: TabFields, key: string, field: keyof StudioView): string {
  const value = key === view.page ? view[field] : view.tabViews[key]?.[field]
  return typeof value === 'string' ? value : ''
}

/** What the tab `key` shows, by the field its page names it by; '' for a list, or for a page open once at most. */
export function tabShowing(view: TabFields, key: string): string {
  const identity = repeatsOf(tabPageOf(key))?.identity
  return identity ? tabField(view, key, identity) : ''
}
