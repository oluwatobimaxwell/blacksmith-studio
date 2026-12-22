import { FAMILY_LABEL, type SearchFamily } from '../../queries/search'

/** An app's own names for some groups. */
export type FamilyLabels = Partial<Record<SearchFamily, string>>

/** A group's name: the app's own when it gives one, else the shared one. */
export function familyLabel(family: SearchFamily, labels?: FamilyLabels): string {
  return labels?.[family] ?? FAMILY_LABEL[family]
}
