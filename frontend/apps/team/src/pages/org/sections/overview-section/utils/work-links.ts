/** Where the overview's rows and items lead, built from the app's paths. */
export interface WorkLinks {
  projects: string
  project: (projectId: string) => string
  sprint: (projectId: string, sprintId: string) => string
  infrastructures: (projectId: string) => string
}
