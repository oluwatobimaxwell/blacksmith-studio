import { useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useFixSelection } from './use-fix-selection'
import { useThreatParams } from './use-threat-params'
import {
  findingsAt,
  fixGroups,
  placeLabel,
  securityHref,
  useMapPlaces,
  threatsEmpty,
  threatSections,
  threatViews,
  useFixActions,
  useSecurityData,
} from '@/features/security'

/** The security center's inner sidebar: its tabs, To fix, Fixed and Muted, then the threats of the one shown by how
 *  bad, at the place picked on the map or everywhere, each opening its fix in the page's drawer; and picking fixes to
 *  write their tickets together. None before the first scan, when the page's empty state starts one. */
export function useThreatsSidebar() {
  const { projectId = '' } = useCurrentProject()
  const p = useBuildPath()
  const params = useThreatParams()
  const data = useSecurityData(projectId, params.tab)
  const places = useMapPlaces(data.overview, data.openFindings)
  const groups = useMemo(
    () => fixGroups(findingsAt(data.tabFindings, places, params.place)),
    [data.tabFindings, places, params.place],
  )
  const actions = useFixActions(projectId)
  const selection = useFixSelection(groups, params.tab, actions)
  const base = p.build(Path.ProjectSecurity)
  const { tab, place, opened } = params
  const sections = useMemo(
    () => threatSections(groups, tab, opened, (group) => securityHref(base, { tab, place, threat: group.key })),
    [groups, tab, place, opened, base],
  )
  if (!data.overview?.latest_scan) return null
  const label = placeLabel(places, place)
  return {
    views: threatViews(data.overview.by_status, tab, (each) => securityHref(base, { tab: each, place })),
    sections,
    tab,
    isLoading: data.isListLoading,
    /** What the list says with nothing in it. */
    empty: threatsEmpty(tab, label),
    /** The place picked on the map, by name; null for the whole project. */
    placeLabel: label,
    showAll: () => params.pick(null),
    actions,
    selection,
  }
}

export type ThreatsSidebarState = NonNullable<ReturnType<typeof useThreatsSidebar>>
