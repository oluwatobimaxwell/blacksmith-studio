/** A workspace someone has just created, as far as where to send them. */
export interface CreatedWorkspace {
  id: string
  kind: string
  /** It starts with no plan, so it opens on its plans. */
  needsPlan: boolean
}
