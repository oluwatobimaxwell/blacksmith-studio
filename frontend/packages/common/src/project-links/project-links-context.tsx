import { createContext, useContext, type ReactNode } from 'react'

/**
 * Where the project's shared surfaces lead: the home, the sidebar's
 * tasks, the lists of tasks and conversations. The routes are the app's,
 * so the app hands them over for the project that is open.
 */
export interface ProjectLinks {
  project: string
  sprints: string
  myTasks: string
  /** Direct messages and channels together. Absent in an app without
   *  conversations, with `conversation` below. */
  conversations?: string
  teammates: string
  githubSettings: string
  sprint: (sprintId: string) => string
  task: (sprintId: string, taskId: string) => string
  /** Where a teammate's work on a ticket is watched. Absent in an app
   *  without the studio, and the way in is left out with it. */
  taskStudio?: (sprintId: string, taskId: string) => string
  /** Where an AI teammate opens, by their slug: their thread, or their
   *  profile in an app without conversations. */
  teammate: (slug: string) => string
  /** Where a person on the team opens, by their user id. */
  member: (userId: number) => string
  /** A channel or DM, by its id. */
  conversation?: (id: string) => string
  docs: string
  doc: (docId: string) => string
  /** The reader's growth on this project. Absent where the app shows
   *  growth in a panel instead of a page. */
  growth?: string
  /** The blueprint's work map, full screen. Absent in an app without one. */
  workMap?: string
  /** A meeting's page, by its call id. Absent in an app without
   *  meetings, with the one below. */
  meeting?: (callId: string) => string
  /** Into a meeting on now, by its call id. */
  meetingLive?: (callId: string) => string
}

type UseLinks = () => ProjectLinks

const ProjectLinksContext = createContext<UseLinks | null>(null)

/** `useLinks` is the app's own hook, called where the links are read so
 *  it sees the route open there. It must not change between renders. */
export function ProjectLinksProvider({ useLinks, children }: { useLinks: UseLinks; children: ReactNode }) {
  return <ProjectLinksContext.Provider value={useLinks}>{children}</ProjectLinksContext.Provider>
}

export function useProjectLinks(): ProjectLinks {
  const useLinks = useContext(ProjectLinksContext)
  if (!useLinks) throw new Error('useProjectLinks needs a ProjectLinksProvider above it')
  return useLinks()
}
