import { useLastProjectsStore } from './last-projects-store'

/** The project last opened in a workspace; null before any. */
export function useLastProjectId(workspaceId: string | undefined): string | null {
  return useLastProjectsStore((state) => (workspaceId ? (state.byWorkspace[workspaceId] ?? null) : null))
}
