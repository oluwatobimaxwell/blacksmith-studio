import { createKeptStore } from '../persistence'

export interface LastProjectsState {
  /** The project last opened in each workspace, by the workspace's id. */
  byWorkspace: Record<string, string>
}

/** The project last opened in each workspace, kept between visits, for the workspace's own pages to show its sidebar.
 *  Read through `useLastProjectId`, changed through `lastProjectActions`; not exported past the folder. */
export const { useStore: useLastProjectsStore } = createKeptStore<LastProjectsState>({
  name: 'studio:last-projects',
  initial: { byWorkspace: {} },
})
