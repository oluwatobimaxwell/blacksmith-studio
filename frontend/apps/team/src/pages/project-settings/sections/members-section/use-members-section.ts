import { useMemo, useState } from 'react'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { parseApiError, type Project } from '@blacksmith/api'
import type { AssignCandidate } from '@blacksmith/common'
import {
  useAssignProjectMember,
  useInviteProjectMember,
  useProjectMemberCandidates,
  useProjectMembers,
  useRemoveProjectMember,
} from '@/api/hooks/project-members'

/**
 * Roster + assignment state for the Members settings section. Whoever
 * manages the project — its owner, or an org owner/admin — gets the
 * add controls and mutations; plain members only get the roster.
 */
export function useMembersSection(project: Project, workspaceId: string) {
  const toast = useToast()
  const canManage = project.can_manage_members
  const [selectedUserId, setSelectedUserId] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [pendingRemoveId, setPendingRemoveId] = useState<string | null>(null)
  const confirmRemove = useDisclosure()

  const roster = useProjectMembers(project.id)
  const candidatesQuery = useProjectMemberCandidates(project.id, canManage)
  const assign = useAssignProjectMember(project.id)
  const invite = useInviteProjectMember(workspaceId, project.id)
  const remove = useRemoveProjectMember(project.id)

  const candidates: AssignCandidate[] = useMemo(
    () =>
      (candidatesQuery.data ?? []).map((c) => ({
        value: String(c.user_id),
        label: `${c.name} — ${c.email}`,
      })),
    [candidatesQuery.data],
  )

  const onAssign = () => {
    if (!selectedUserId) return
    assign.mutate(
      {
        path: { id: project.id },
        body: { user_id: Number(selectedUserId) },
      },
      {
        onSuccess: () => {
          setSelectedUserId('')
          toast({ intent: 'success', title: 'Member assigned' })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't assign member",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  const onInvite = () => {
    const email = inviteEmail.trim()
    if (!email) return
    invite.mutate(
      {
        path: { org_id: workspaceId },
        body: { email, project_id: project.id },
      },
      {
        onSuccess: (created) => {
          setInviteEmail('')
          const seatedNow = created?.status === 'active'
          toast({
            intent: 'success',
            title: seatedNow ? 'Member added' : 'Invite sent',
            description: seatedNow
              ? `They were already on your workspace, so they're on ${project.name} now.`
              : `They'll join ${project.name} when they accept.`,
          })
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't send the invite",
            description: parseApiError(err).message,
          })
        },
      },
    )
  }

  const requestRemove = (membershipId: string) => {
    setPendingRemoveId(membershipId)
    confirmRemove.onOpen()
  }

  const onConfirmRemove = () => {
    if (!pendingRemoveId) return
    remove.mutate(
      {
        path: { id: project.id, membership_id: pendingRemoveId },
      },
      {
        onSuccess: () => {
          toast({ intent: 'success', title: 'Member removed' })
          confirmRemove.onClose()
          setPendingRemoveId(null)
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: "Couldn't remove member",
            description: parseApiError(err).message,
          })
          confirmRemove.onClose()
        },
      },
    )
  }

  return {
    canManage,
    members: roster.data ?? [],
    isLoading: roster.isLoading,
    errorMessage: roster.errorMessage,
    candidates,
    selectedUserId,
    setSelectedUserId,
    onAssign,
    isAssigning: assign.isPending,
    inviteEmail,
    setInviteEmail,
    onInvite,
    isInviting: invite.isPending,
    confirmRemove,
    requestRemove,
    onConfirmRemove,
    isRemoving: remove.isPending,
  }
}
