import { KEPT_FIELDS, type StudioView } from './studio-view'

type Views = Record<string, Partial<StudioView>>

/** The views as they are kept between visits: each with only what is kept, and a chat with nothing kept left out. */
export function keptViews(views: Views): Views {
  const kept: Views = {}
  Object.entries(views).forEach(([id, view]) => {
    const fields = KEPT_FIELDS.filter((field) => view[field] !== undefined)
    if (fields.length) kept[id] = Object.fromEntries(fields.map((field) => [field, view[field]]))
  })
  return kept
}
