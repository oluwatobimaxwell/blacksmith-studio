import { SprintStatusEnum } from '@blacksmith/api'
import { placeLink, type Place } from '@blacksmith/common/place'
import { useSprintDrafts } from '@/api/hooks/sprint-studio'
import { useLiveSprintsList } from '@/api/ws-v2'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { draftRow, openSprintId, sprintRows, type SprintSidebarRow } from '../utils'

interface SprintSidebarSection {
  title: string
  rows: SprintSidebarRow[]
}

/** The work sidebar, wherever the work is open: the way back to every sprint and to the backlog, then the project's
 *  sprints by where they stand, each opening where the work is, the open one marked. A section with nothing in it is
 *  left out. */
export function useSprintsSidebar(place: Place) {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const drafts = useSprintDrafts(projectId)
  const active = useLiveSprintsList({ projectId, status: SprintStatusEnum.ACTIVE })
  const planned = useLiveSprintsList({ projectId, status: SprintStatusEnum.PLANNED })
  const completed = useLiveSprintsList({ projectId, status: SprintStatusEnum.COMPLETED })
  const archived = useLiveSprintsList({ projectId, status: SprintStatusEnum.ARCHIVED })

  const sprintId = openSprintId(place.pathname)
  const linkOf = (id: string) => placeLink(place, p.build(Path.SprintDetail, { sprintId: id }))

  const overview = p.build(Path.Sprints)
  const backlog = p.build(Path.Backlog)
  const sections: SprintSidebarSection[] = [
    {
      title: 'Drafts',
      rows: (drafts.data?.results ?? []).map((draft) =>
        draftRow(draft, placeLink(place, p.build(Path.SprintStudio, { sprintId: draft.id }))),
      ),
    },
    { title: 'Active', rows: sprintRows(active.data?.results, linkOf, sprintId) },
    { title: 'Upcoming', rows: sprintRows(planned.data?.results, linkOf, sprintId) },
    { title: 'Past', rows: sprintRows(completed.data?.results, linkOf, sprintId) },
    { title: 'Archived', rows: sprintRows(archived.data?.results, linkOf, sprintId) },
  ]
  return {
    overview: { to: placeLink(place, overview), isActive: place.pathname === overview },
    backlog: { to: placeLink(place, backlog), isActive: place.pathname === backlog },
    sections: sections.filter((section) => section.rows.length > 0),
  }
}

export type SprintsSidebarModel = ReturnType<typeof useSprintsSidebar>
