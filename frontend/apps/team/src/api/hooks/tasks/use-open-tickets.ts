import { tasksListOptions, useApiQuery } from '@blacksmith/api'
import { MAX_PAGE_SIZE } from '@blacksmith/common/queries'

interface Args {
  projectId: string
  /** Narrows to tickets whose code or title holds it. */
  search?: string
  /** Only this person's tickets; everyone's without one. */
  assigneeUserId?: number | null
  /** Only this sprint's tickets; every sprint's without one. */
  sprintId?: string
  enabled?: boolean
}

/** A project's tickets still to be worked, as many as one request holds, with how many there are. */
export function useOpenTickets({ projectId, search = '', assigneeUserId = null, sprintId, enabled = true }: Args) {
  return useApiQuery({
    ...tasksListOptions({
      query: {
        project: projectId,
        is_open: true,
        search: search.trim() || undefined,
        assignee_user_id: assigneeUserId === null ? undefined : String(assigneeUserId),
        sprint_id: sprintId,
        page_size: MAX_PAGE_SIZE,
      },
    }),
    enabled: enabled && Boolean(projectId),
  })
}
