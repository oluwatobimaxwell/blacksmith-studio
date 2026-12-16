import { useMemo, useState } from 'react'
import { useProjectMembers } from '@blacksmith/common/queries/project-members'
import { useDebounce, useMe } from '@blacksmith/common/hooks'
import { useLocalStorage } from '@blacksmith/ui-kit'
import { useOpenTickets } from '@/api/hooks/tasks'
import { memberLabel, memberOptionsOfRoster, memberUserId, selfMemberKey } from '@/shared/utils/member-filter'

/** A search over a project's open tickets, one person's (yours by default, the pick remembered between visits) or
 *  everyone's, narrowed by what is typed, and to one sprint's where one is given; read only while `enabled`. Shared by
 *  the composer's picker and the Tickets tab. */
export function useTicketSearch(projectId: string, enabled: boolean, sprintId?: string) {
  const { data: me } = useMe()
  const [query, setQuery] = useState('')
  const [picked, setPicked] = useLocalStorage<string | null | undefined>('studio:tickets-member', undefined)
  const search = useDebounce(query, 250)
  const selected = picked === undefined ? selfMemberKey(me?.id ?? null) : picked
  const members = useProjectMembers(enabled ? projectId : undefined).data
  const options = useMemo(() => memberOptionsOfRoster(members ?? [], me?.id ?? null), [members, me?.id])
  const assigneeUserId = memberUserId(selected)
  /** Who to list is known: picked before, or you, once you are known. */
  const isReady = picked !== undefined || !!me
  const listed = useOpenTickets({ projectId, search, assigneeUserId, sprintId, enabled: enabled && isReady })
  return {
    query,
    setQuery,
    /** Whose tickets: one person's, by the key `MemberFilter` picks by, or null for everyone's. */
    member: { options, selected, setSelected: setPicked, label: memberLabel(selected, options) },
    /** The person whose tickets are listed, or null for everyone's. */
    assigneeUserId,
    isReady,
    /** The ones listed are yours. */
    isMine: assigneeUserId !== null && assigneeUserId === me?.id,
    tickets: listed.data?.results ?? [],
    isLoading: listed.isLoading,
  }
}

export type TicketSearch = ReturnType<typeof useTicketSearch>
