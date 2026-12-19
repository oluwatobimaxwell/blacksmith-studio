/** Something that happened in the workspace, as Studio sends it to the backend for each kind its manifest lists. */
export interface AppEvent<Data = Record<string, unknown>> {
  id: string
  type: string
  occurred_at: string
  installation_id: string
  workspace_id: string
  project_id: string | null
  data: Data
}
