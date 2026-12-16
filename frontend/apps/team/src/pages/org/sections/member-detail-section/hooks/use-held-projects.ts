import type { Enrollment } from '@blacksmith/api'
import { useInviteProjects, useMemberProjects } from '@/api/hooks/organizations'
import { isPendingInvite } from '../utils/is-pending-invite'

/** The projects shown for the member: the ones they are on, or for someone not joined yet, the ones their invite will
 *  put them on. */
export function useHeldProjects(orgId: string, member: Enrollment | null) {
  const isInvited = isPendingInvite(member)
  const joined = useMemberProjects(orgId, isInvited ? null : member?.user)
  const invited = useInviteProjects(orgId, member?.id, isInvited)
  const query = isInvited ? invited : joined
  const isReadable = isInvited || Boolean(member?.user)
  return { projects: query.data ?? [], isLoading: isReadable && query.isPending }
}
