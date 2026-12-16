import { parseApiError, type Enrollment, type RoleF07Enum } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeMemberRole } from '@/api/hooks/organizations'
import { useCurrentWorkspace } from '@/shared/hooks'
import { roleChoices, TEAM_ROLE_INTENT, TEAM_ROLE_LABEL } from '../../../utils/team-roles'

/** A member's role, and the roles the person looking may give them instead; none when it is not theirs to change. */
export function useMemberRole(orgId: string, member: Enrollment) {
  const { workspace } = useCurrentWorkspace()
  const toast = useToast()
  const change = useChangeMemberRole(orgId)

  return {
    role: member.role,
    label: TEAM_ROLE_LABEL[member.role],
    intent: TEAM_ROLE_INTENT[member.role],
    choices: roleChoices(workspace?.role, member.role),
    isChanging: change.isPending,
    pick: (role: RoleF07Enum) =>
      change.mutate(
        { path: { org_id: orgId, member_id: member.id }, body: { role } },
        {
          onSuccess: () => toast({ intent: 'success', title: `Now ${TEAM_ROLE_LABEL[role]}` }),
          onError: (err) =>
            toast({ intent: 'danger', title: "Couldn't change the role", description: parseApiError(err).message }),
        },
      ),
  }
}
