import type { ReactNode } from 'react'
import { ProjectLinksProvider, type ProjectLinks } from './project-links-context'

const BASE = '/w-1/projects/p-1'

/** Links shaped like the apps' own, for specs that render a shared surface. */
export const TEST_PROJECT_LINKS: ProjectLinks = {
  project: BASE,
  sprints: `${BASE}/sprints`,
  myTasks: `${BASE}/my-tasks`,
  conversations: `${BASE}/conversations`,
  teammates: `${BASE}/team`,
  githubSettings: `${BASE}/settings/github`,
  sprint: (sprintId) => `${BASE}/sprints/${sprintId}`,
  task: (sprintId, taskId) => `${BASE}/sprints/${sprintId}/tasks/${taskId}`,
  taskStudio: (sprintId, taskId) => `${BASE}/sprints/${sprintId}/tasks/${taskId}/studio`,
  teammate: (slug) => `${BASE}/team/${slug}`,
  member: (userId) => `${BASE}/team/member/${userId}`,
  conversation: (id) => `${BASE}/conversations/${id}`,
  docs: `${BASE}/docs`,
  doc: (docId) => `${BASE}/docs/${docId}`,
  growth: `${BASE}/growth`,
}

const useTestLinks = () => TEST_PROJECT_LINKS

export function TestProjectLinks({ children }: { children: ReactNode }) {
  return <ProjectLinksProvider useLinks={useTestLinks}>{children}</ProjectLinksProvider>
}
