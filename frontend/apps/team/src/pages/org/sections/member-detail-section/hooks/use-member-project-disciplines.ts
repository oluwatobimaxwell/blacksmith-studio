import { useMemo } from 'react'
import type { Enrollment, MemberProject } from '@blacksmith/api'
import { useFailureToast } from '@blacksmith/common/hooks'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeMemberProjectDiscipline } from '@/api/hooks/project-members'
import { useDisciplines } from '@/api/hooks/disciplines'
import { disciplineLabels } from '../../../utils/discipline-labels'

/** What the member does on each of their projects, the disciplines the workspace offers to give them instead, and giving one. */
export function useMemberProjectDisciplines(orgId: string, member: Enrollment | null) {
  const toast = useToast()
  const failed = useFailureToast()
  const { data } = useDisciplines(orgId)
  const change = useChangeMemberProjectDiscipline(orgId, member?.user)
  const labels = useMemo(() => disciplineLabels(data), [data])

  return {
    /** Only disciplines the workspace still offers can be given. */
    offered: useMemo(() => (data ?? []).filter((discipline) => !discipline.is_hidden), [data]),
    labelOf: (project: MemberProject) => labels[project.discipline] || 'No discipline yet',
    isChanging: change.isPending,
    pick: (project: MemberProject, discipline: string) => {
      if (!project.membership_id) return
      change.mutate(
        { path: { id: project.project_id, membership_id: project.membership_id }, body: { discipline } },
        {
          onSuccess: () =>
            toast({ intent: 'success', title: `Now ${labels[discipline] ?? discipline} on ${project.project_name}` }),
          onError: failed("Couldn't change their discipline"),
        },
      )
    },
  }
}

export type MemberProjectDisciplines = ReturnType<typeof useMemberProjectDisciplines>
