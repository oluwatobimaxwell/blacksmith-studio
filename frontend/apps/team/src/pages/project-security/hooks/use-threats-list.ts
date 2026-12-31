import { useMemo } from 'react'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCurrentProject } from '@/shared/hooks'
import { useFixSelection } from './use-fix-selection'
import { useThreatParams } from './use-threat-params'
import {
  findingsAt,
  fixCounts,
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

/** The security center's threats: its tabs, To fix, Fixed, Muted and Map, then the threats of the one shown by how bad, at
 *  the place picked on the map or everywhere, each opening its fix in the page's drawer; and picking fixes to write
 *  their tickets together. None before the first scan, when the page's empty state starts one. */
export function useThreatsList() {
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
  const { tab, place, opened, isMap } = params
  const sections = useMemo(
    () => threatSections(groups, tab, opened, (group) => securityHref(base, { tab, place, threat: group.key, isMap })),
    [groups, tab, place, opened, base, isMap],
  )
  if (!data.overview?.latest_scan) return null
  const label = placeLabel(places, place)
  return {
    views: threatViews(fixCounts(data.overview.by_status, data.openFindings), isMap ? null : tab, (each) =>
      securityHref(base, { tab: each, place }),
    ),
    /** The map's own tab, and whether it is the one shown. */
    mapHref: securityHref(base, { tab, place, isMap: true }),
    isMap,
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

export type ThreatsListState = NonNullable<ReturnType<typeof useThreatsList>>
