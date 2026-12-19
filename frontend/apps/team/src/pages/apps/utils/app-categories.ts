import type { UploadedAppRow } from './app-rows'

/** Where an app that names no category is listed, after every named one. */
const UNCATEGORISED = 'Other'

export interface AppCategory {
  title: string
  apps: readonly UploadedAppRow[]
}

/** The apps whose name, purpose or category has `query` in it, under their categories: named ones A to Z, then the
 *  rest. Each category keeps its apps in the order given. */
export function appCategories(rows: readonly UploadedAppRow[], query: string): AppCategory[] {
  const needle = query.trim().toLowerCase()
  const byTitle = new Map<string, UploadedAppRow[]>()
  for (const row of rows) {
    const title = row.category || UNCATEGORISED
    if (needle && ![row.label, row.hint, title].some((text) => text.toLowerCase().includes(needle))) continue
    byTitle.set(title, [...(byTitle.get(title) ?? []), row])
  }
  return [...byTitle]
    .map(([title, apps]) => ({ title, apps }))
    .sort(
      (a, b) => Number(a.title === UNCATEGORISED) - Number(b.title === UNCATEGORISED) || a.title.localeCompare(b.title),
    )
}
