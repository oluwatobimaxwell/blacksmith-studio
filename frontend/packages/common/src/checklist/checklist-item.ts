/** One thing a checklist asks for. */
export interface ChecklistItem {
  label: string
  isMet: boolean
  /** What to do while it is not. */
  fix: string
}
