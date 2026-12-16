import type { MemberState } from '@/api/hooks/organizations'

/** What an empty list says: that nothing matches the search, or why the slice is empty. */
export function membersEmptyCopy(state: MemberState, search: string): { title: string; description: string } {
  if (search) return { title: 'Nobody matches', description: `No member's name or email holds “${search}”.` }
  if (state === 'attention')
    return {
      title: 'Everybody is working',
      description: 'No invite is waiting, nobody has stalled, and nobody has gone quiet.',
    }
  if (state === 'working')
    return {
      title: 'Nobody has worked this week',
      description: 'Nobody has moved a task, pushed or reviewed in the last seven days.',
    }
  return { title: 'Nobody here yet', description: 'Invite the developers you work with and they appear here.' }
}
