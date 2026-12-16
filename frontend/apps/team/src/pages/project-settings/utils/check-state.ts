/** Where one of the project's checks stands. */
export type CheckState = 'ok' | 'fail' | 'pending'

/** A check as a settings list shows it. */
export interface CheckItem {
  key: string
  label: string
  description: string
  status: CheckState
}
