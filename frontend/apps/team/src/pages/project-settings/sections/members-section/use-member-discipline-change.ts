import { parseApiError } from '@blacksmith/api'
import { useToast } from '@blacksmith/ui-kit'
import { useChangeMemberDiscipline, useProjectDisciplines } from '@/api/hooks/project-members'

/** The disciplines a member may hold, and giving one of them to somebody on the project. */
export function useMemberDisciplineChange(projectId: string) {
  const toast = useToast()
  const { data: disciplines } = useProjectDisciplines(projectId)
  const change = useChangeMemberDiscipline(projectId)

  return {
    disciplines: disciplines ?? [],
    isChanging: change.isPending,
    onChange: (membershipId: string, discipline: string) =>
      change.mutate(
        { path: { id: projectId, membership_id: membershipId }, body: { discipline } },
        {
          onError: (err) =>
            toast({
              intent: 'danger',
              title: "Couldn't change the discipline",
              description: parseApiError(err).message,
            }),
        },
      ),
  }
}
