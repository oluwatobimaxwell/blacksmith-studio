import { placeLink, type Place } from '@blacksmith/common/place'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { draftRow, openSprintId, sprintRows, type SprintSidebarRow } from '../utils'
import { useSprintsByStage } from './use-sprints-by-stage'

interface SprintSidebarSection {
  title: string
  rows: SprintSidebarRow[]
}

/** The work sidebar, wherever the work is open: the way back to every sprint and to the backlog, then the project's
 *  sprints by where they stand, the running one first as the sprints page has it, each opening where the work is, the
 *  open one marked. A section with nothing in it is left out. */
export function useSprintsSidebar(place: Place) {
  const { projectId } = useCurrentProject()
  const p = useBuildPath()
  const { drafts, active, planned, completed, archived } = useSprintsByStage(projectId)

  const sprintId = openSprintId(place.pathname)
  const linkOf = (id: string) => placeLink(place, p.build(Path.SprintDetail, { sprintId: id }))

  const overview = p.build(Path.Sprints)
  const backlog = p.build(Path.Backlog)
  const sections: SprintSidebarSection[] = [
    { title: 'Active', rows: sprintRows(active, linkOf, sprintId) },
    { title: 'Upcoming', rows: sprintRows(planned, linkOf, sprintId) },
    {
      title: 'Drafts',
      rows: drafts.map((draft) =>
        draftRow(draft, placeLink(place, p.build(Path.SprintStudio, { sprintId: draft.id }))),
      ),
    },
    { title: 'Past', rows: sprintRows(completed, linkOf, sprintId) },
    { title: 'Archived', rows: sprintRows(archived, linkOf, sprintId) },
  ]
  return {
    overview: { to: placeLink(place, overview), isActive: place.pathname === overview },
    backlog: { to: placeLink(place, backlog), isActive: place.pathname === backlog },
    sections: sections.filter((section) => section.rows.length > 0),
  }
}

export type SprintsSidebarModel = ReturnType<typeof useSprintsSidebar>
