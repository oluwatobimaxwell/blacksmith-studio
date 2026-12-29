import { KEPT_FIELDS, type StudioView } from './studio-view'

type Views = Record<string, Partial<StudioView>>

/** How many chats' views are kept between visits: the ones changed last. */
export const KEPT_CHATS = 100

/** The views as they are kept between visits: each with only what is kept, a chat with nothing kept left out, and only
 *  the last `KEPT_CHATS` chats changed, as the views run from the one changed longest ago. */
export function keptViews(views: Views): Views {
  const kept = Object.entries(views).flatMap(([id, view]) => {
    const fields = KEPT_FIELDS.filter((field) => view[field] !== undefined)
    return fields.length ? [[id, Object.fromEntries(fields.map((field) => [field, view[field]]))] as const] : []
  })
  return Object.fromEntries(kept.slice(-KEPT_CHATS))
}
