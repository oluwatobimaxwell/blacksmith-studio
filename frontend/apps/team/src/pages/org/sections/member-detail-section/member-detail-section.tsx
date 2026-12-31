import { useParams } from 'react-router-dom'
import { Flex } from '@chakra-ui/react'
import { Alert, Badge, ProfileModal, Skeleton } from '@blacksmith/ui-kit'
import { getMemberDisplayName, useOrgMemberDetail } from '@blacksmith/common'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'
import { useCloseOverlayRoute } from '@/shared/hooks'
import { useOrgContext } from '../../components/org-context'
import { MemberProjects } from './components/member-projects'
import { MemberRoleControl } from './components/member-role-control'
import { RemoveFromWorkspace } from './components/remove-from-workspace'
import { ResendInvite } from './components/resend-invite'
import { useMemberProjectAdding } from './hooks/use-member-project-adding'
import { useMemberProjectDisciplines } from './hooks/use-member-project-disciplines'
import { useMemberProjectsList } from './hooks/use-member-projects-list'
import { memberSubtitle } from './utils/member-subtitle'

/**
 * One member, opened over the Members list at `/:workspaceId/settings/members/:memberId`: who they are, their role,
 * the projects they are on with their discipline on each and a way to change it or take them off one, and taking them off the workspace. Tied to the route, so
 * a link to a member opens that member and closing lands where the reader came from.
 */
export default function MemberDetailSection() {
  const { workspaceId } = useOrgContext()
  const { memberId } = useParams<{ memberId: string }>()
  const p = useBuildPath()
  const { member, errorMessage } = useOrgMemberDetail(workspaceId, memberId)
  const projects = useMemberProjectsList(workspaceId, member)
  const projectDisciplines = useMemberProjectDisciplines(workspaceId, member)
  const adding = useMemberProjectAdding(workspaceId, member, projects.projects)
  const handleClose = useCloseOverlayRoute(p.build(Path.OrgMembers))

  if (!memberId) return null
  const isInvited = member?.status === 'invited'
  const canRemove = member?.role !== 'owner'

  return (
    <ProfileModal
      isOpen
      onClose={handleClose}
      eyebrow="Workspace member"
      person={{ name: member ? getMemberDisplayName(member) : '', avatarUrl: member?.user_avatar_url }}
      nameAside={member && <Badge intent={isInvited ? 'warning' : 'success'}>{isInvited ? 'Pending' : 'Active'}</Badge>}
      subtitle={member ? memberSubtitle(member) : <Skeleton as="span" display="inline-block" h="12px" w="180px" />}
      message={
        errorMessage ? (
          <Alert intent="danger">{errorMessage}</Alert>
        ) : (
          member && (
            <Flex direction="column" gap="lg">
              <MemberRoleControl orgId={workspaceId} member={member} />
              <MemberProjects list={projects} disciplines={projectDisciplines} adding={adding} />
            </Flex>
          )
        )
      }
      footer={
        // Nothing to do for the owner, who is never removed, so no footer at all.
        member &&
        (canRemove || isInvited) && (
          <>
            {canRemove ? <RemoveFromWorkspace orgId={workspaceId} member={member} onRemoved={handleClose} /> : <span />}
            {isInvited && <ResendInvite orgId={workspaceId} enrollmentId={member.id} />}
          </>
        )
      }
    />
  )
}
