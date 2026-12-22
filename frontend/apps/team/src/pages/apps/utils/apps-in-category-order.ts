import type { AppCategory } from './app-categories'
import type { UploadedAppRow } from './app-rows'

export interface CategorisedApp {
  app: UploadedAppRow
  /** The category it is listed under, "Other" for one that names none. */
  category: string
}

/** The apps of every category in one run, category by category, each with the category it is under. */
export function appsInCategoryOrder(categories: readonly AppCategory[]): CategorisedApp[] {
  return categories.flatMap(({ title, apps }) => apps.map((app) => ({ app, category: title })))
}
