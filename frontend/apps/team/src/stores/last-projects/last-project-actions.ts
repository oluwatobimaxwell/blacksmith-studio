import { useLastProjectsStore } from './last-projects-store'

/** Keeps the project last opened in a workspace. */
export const lastProjectActions = {
  keep: (workspaceId: string, projectId: string) =>
    useLastProjectsStore.setState(({ byWorkspace }) =>
      byWorkspace[workspaceId] === projectId ? {} : { byWorkspace: { ...byWorkspace, [workspaceId]: projectId } },
    ),
}
