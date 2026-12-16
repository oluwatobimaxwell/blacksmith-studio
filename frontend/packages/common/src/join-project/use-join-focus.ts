import { useState } from 'react'
import type { MembershipSetupRequest, SpecializationEnum } from '@blacksmith/api'
import { useMembershipSetup } from '../queries/projects/use-membership-setup'
import type { Callbacks } from '../utils'

/** Which part of the code someone joining a project works on, starting from what is already known, and saving it on
 *  their membership with whatever else joining asks. */
export function useJoinFocus(projectId: string, known: SpecializationEnum | null | undefined) {
  const [chosen, setChosen] = useState<SpecializationEnum | null>(null)
  const focus = chosen ?? known ?? null
  const setup = useMembershipSetup(projectId)

  return {
    focus,
    setFocus: setChosen,
    isSaving: setup.isPending,
    save: (rest: Omit<MembershipSetupRequest, 'specialization'>, callbacks: Callbacks<unknown>) =>
      setup.mutate(
        { path: { id: projectId }, body: { ...rest, ...(focus ? { specialization: focus } : {}) } },
        callbacks,
      ),
  }
}
