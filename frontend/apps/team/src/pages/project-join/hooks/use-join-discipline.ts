import { useState } from 'react'
import type { Callbacks } from '@blacksmith/common/utils/callbacks'
import { useMembershipSetup } from '@/api/hooks/projects'

/** The discipline somebody joins a project with: the one picked, else the one they hold already; saving it joins them. */
export function useJoinDiscipline(projectId: string, known: string | undefined) {
  const [chosen, setChosen] = useState<string | null>(null)
  const discipline = chosen ?? (known || null)
  const setup = useMembershipSetup(projectId)
  return {
    discipline,
    setDiscipline: setChosen,
    isSaving: setup.isPending,
    save: (callbacks: Callbacks<unknown>) =>
      setup.mutate({ path: { id: projectId }, body: discipline ? { discipline } : {} }, callbacks),
  }
}
