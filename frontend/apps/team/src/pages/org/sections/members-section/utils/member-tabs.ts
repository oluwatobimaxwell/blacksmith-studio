import type { MemberState } from '@/api/hooks/organizations'

/** The three slices, each with how many it holds, from the aggregate rather than whatever rows came back. */
export function memberTabs(counts: Record<MemberState, number>): { value: MemberState; label: string }[] {
  return [
    { value: 'all', label: `All · ${counts.all}` },
    { value: 'attention', label: `Needs you · ${counts.attention}` },
    { value: 'working', label: `Working · ${counts.working}` },
  ]
}
