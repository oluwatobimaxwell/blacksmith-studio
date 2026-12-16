import { useMemo } from 'react'
import { fixGroups, openedFix, useSecurityData, useSecurityScanner } from '@/features/security'
import { useThreatParams } from './use-threat-params'

/** The security center beside its sidebar: the project's standing, the scanner over it and the place picked on it,
 *  and the fix open in the drawer. */
export function useSecurityCenter(projectId: string) {
  const params = useThreatParams()
  const data = useSecurityData(projectId, params.tab)
  const scanner = useSecurityScanner(data, params.place)
  const opened = useMemo(
    () => openedFix(fixGroups(data.tabFindings), scanner.openGroups, params.tab, params.opened),
    [data.tabFindings, scanner.openGroups, params.tab, params.opened],
  )
  return {
    ...data,
    grade: scanner.grade,
    radar: scanner.radar,
    tab: params.tab,
    place: params.place,
    pick: params.pick,
    /** The fix open in the drawer, named in the address so a link, the sidebar or a threat in the chat opens it, and
     *  found among the fixes as read now, so it shows a ticket written or a mute made from it. */
    opened,
    close: params.close,
  }
}
