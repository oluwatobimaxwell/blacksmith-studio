import { useMemo, type DragEvent } from 'react'
import type { FixTicket } from '@blacksmith/api'
import { useFixActions, useSecurityData, useSecurityScanner } from '@/features/security/hooks'
import {
  findingsAt,
  fixGroups,
  openedFix,
  placeLabel,
  threatSections,
  threatsEmpty,
  threatViews,
  fixCounts,
  toThreatRef,
  type FixGroup,
  type FixTab,
  type ThreatRef,
} from '@/features/security/utils'
import { startThreatDrag } from '../../composer/utils/threat-drag'
import { subjectId, subjectTarget, type StudioSubject } from '../../screen/utils/studio-subject'
import { useOpenTicketsTab } from '../../tickets/hooks/use-open-tickets-tab'
import { handedThreats } from '../utils/handed-threats'
import { useChatThreats } from './use-chat-threats'
import { useOpenFix } from './use-open-fix'
import { useRadarPlace } from './use-radar-place'
import { useSecurityTab } from './use-security-tab'

/** A chat's Security tab: the scanner over the project, the threats to fix, fixed or muted, by how bad, at the place
 *  picked on its radar or everywhere, or the ones handed to this chat; one open whole, to mute, ticket or add to the
 *  chat; and the way to the Security page. */
export function useStudioSecurity(projectId: string, target: StudioSubject) {
  const chatId = subjectId(target)
  const { tab, setTab } = useSecurityTab(chatId)
  const fix = useOpenFix(chatId)
  const radarPlace = useRadarPlace(chatId)
  const fixTab: FixTab = tab === 'chat' ? 'open' : tab
  const data = useSecurityData(projectId, fixTab)
  const actions = useFixActions(projectId)
  const chatThreats = useChatThreats(subjectTarget(target))
  const openTicket = useOpenTicketsTab(target)
  const { place } = radarPlace
  const { openKey, open } = fix
  const scanner = useSecurityScanner(data, place)
  const { places, openGroups } = scanner
  const groups = useMemo(() => fixGroups(data.tabFindings), [data.tabFindings])
  const shown = useMemo(
    () => (place ? fixGroups(findingsAt(data.tabFindings, places, place)) : groups),
    [data.tabFindings, places, place, groups],
  )
  const label = placeLabel(places, place)
  const opened = useMemo(() => openedFix(groups, openGroups, fixTab, openKey), [groups, openGroups, fixTab, openKey])
  const byStatus = data.overview?.by_status
  const views = useMemo(
    () =>
      byStatus
        ? threatViews(fixCounts(byStatus, data.openFindings), tab === 'chat' ? null : tab, (each) => () => setTab(each))
        : [],
    [byStatus, data.openFindings, tab, setTab],
  )
  const sections = useMemo(
    () => threatSections(shown, fixTab, openKey, (group) => () => open(group.key)),
    [shown, fixTab, openKey, open],
  )
  const handed = useMemo(() => handedThreats(chatThreats, openGroups), [chatThreats, openGroups])
  return {
    overview: data.overview,
    isLoading: data.isLoading,
    isListLoading: data.isListLoading,
    isScanning: data.isScanning,
    scanNow: data.scanNow,
    grade: scanner.grade,
    radar: scanner.radar,
    ...radarPlace,
    placeLabel: label,
    /** The project's lists, To fix, Fixed and Muted, each shown in place; none is marked while this chat's is shown. */
    views,
    tab,
    setTab,
    /** The project's threats of the tab shown, at the place picked, by how bad, each opening in place. */
    sections,
    empty: threatsEmpty(fixTab, label),
    handed,
    /** The threat open whole, by key, and as read now: null once it has left the list, fixed or muted since. */
    ...fix,
    opened,
    actions,
    /** Hands threats still to fix to the chat, dropped on its composer; none for a list of fixed or muted ones. */
    dragFix:
      tab === 'open'
        ? (event: DragEvent, group: FixGroup) => startThreatDrag(event.dataTransfer, [toThreatRef(group)])
        : undefined,
    dragThreat: (event: DragEvent, threat: ThreatRef) => startThreatDrag(event.dataTransfer, [threat]),
    /** Opens a fix's ticket in this chat's Tickets tab. */
    openTicket: openTicket ? (ticket: FixTicket) => openTicket(ticket.id) : undefined,
    /** The Security page, on the threat open here. */
  }
}

export type StudioSecurity = ReturnType<typeof useStudioSecurity>
