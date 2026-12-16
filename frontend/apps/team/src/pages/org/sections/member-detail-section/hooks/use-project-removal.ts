import { useState } from 'react'
import type { Enrollment, MemberProject } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useToast } from '@blacksmith/ui-kit'
import { useRemoveInviteProject } from '@/api/hooks/organizations'
import { useRemoveMemberFromProject } from '@/api/hooks/project-members'

/** Taking them off a project once the reader confirms it: off the project itself, or off their invite's list when
 *  they have not joined yet. */
export function useProjectRemoval(orgId: string, member: Enrollment | null) {
  const toast = useToast()
  const failed = useFailureToast()
  const offProject = useRemoveMemberFromProject(orgId, member?.user)
  const offInvite = useRemoveInviteProject(orgId, member?.id ?? '')
  const [leaving, setLeaving] = useState<MemberProject | null>(null)

  const done = {
    onSuccess: () => {
      toast({ intent: 'success', title: `Removed from ${leaving?.project_name ?? 'the project'}` })
      setLeaving(null)
    },
    onError: failed("Couldn't remove them from the project"),
  }

  return {
    /** The project they are about to be taken off, waiting on the reader's confirm. */
    leaving,
    askToRemove: setLeaving,
    cancelRemove: () => setLeaving(null),
    isRemoving: offProject.isPending || offInvite.isPending,
    confirmRemove: () => {
      if (!leaving || !member) return
      if (leaving.is_invited) {
        offInvite.mutate({ path: { org_id: orgId, enrollment_id: member.id, project_id: leaving.project_id } }, done)
      } else if (leaving.membership_id) {
        offProject.mutate({ path: { id: leaving.project_id, membership_id: leaving.membership_id } }, done)
      }
    },
  }
}
