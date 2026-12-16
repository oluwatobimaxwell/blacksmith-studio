import { useMemo } from 'react'
import type { Sprint } from '@blacksmith/api'
import { useLiveSprintsList } from '@/api/ws-v2'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useSubjectGo } from '../../screen/hooks/use-subject-go'
import { subjectProjectId, type StudioSubject } from '../../screen/utils/studio-subject'
import { openTabHolding } from '../../screen/utils/tab-moves'
import { recentSprints } from '../utils/recent-sprints'
import { sprintCodeOf } from '../utils/sprint-title'

/** A sprint as a pick: its name, its code and how it stands, and opening it in a Tickets tab. */
export interface SprintPick {
  id: string
  title: string
  code: string
  status: Sprint['status']
  onOpen: () => void
}

/** The `most` sprints of a chat's project worth going back to, each opened in the Tickets tab already on it,
 *  else a new one; none for a ticket's chat. */
export function useRecentSprintPicks(subject: StudioSubject, most: number): SprintPick[] {
  const projectId = subjectProjectId(subject)
  const sprints = useLiveSprintsList({ projectId, enabled: !!projectId })
  const go = useSubjectGo()
  const p = useBuildPath()
  return useMemo(
    () =>
      recentSprints(sprints.data?.results ?? [], most).map((sprint) => {
        const work = p.build(Path.SprintDetail, { sprintId: sprint.id })
        return {
          id: sprint.id,
          title: sprint.name,
          code: sprintCodeOf(sprint),
          status: sprint.status,
          onOpen: () =>
            go(subject, (view) => openTabHolding(view, 'tickets', 'work', work, { work, ticket: '', tickets: 'open' })),
        }
      }),
    [sprints.data, most, p, go, subject],
  )
}
