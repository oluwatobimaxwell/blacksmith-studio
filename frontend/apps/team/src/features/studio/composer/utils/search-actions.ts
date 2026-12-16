import type { QuickAction } from './quick-action'

/** The actions whose title, hint or command holds every word searched for; all of them for no search. */
export function searchActions(actions: readonly QuickAction[], query: string): QuickAction[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  return actions.filter((action) => {
    const text = `${action.title} ${action.hint} ${action.command ?? ''}`.toLowerCase()
    return words.every((word) => text.includes(word.replace(/^\//, '')))
  })
}
