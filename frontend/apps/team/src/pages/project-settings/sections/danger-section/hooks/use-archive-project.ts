import { ProjectStatusEnum } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useUpdateProject } from '@/api/hooks/projects'

export interface UseArchiveProjectResult {
  isOpen: boolean
  isArchiving: boolean
  open: () => void
  close: () => void
  archive: () => void
}

export function useArchiveProject(projectId: string | undefined): UseArchiveProjectResult {
  const toast = useToast()
  const disclosure = useDisclosure()
  const update = useUpdateProject()

  const archive = () => {
    if (!projectId) return
    update.mutate(
      {
        path: { id: projectId },
        body: { status: ProjectStatusEnum.ARCHIVED },
      },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: 'Project archived',
            description: 'You can still read the history, but no new sprints or work will be generated.',
          })
          disclosure.onClose()
        },
        onError: (err) => {
          toast({
            intent: 'danger',
            title: 'Could not archive project',
            description: err instanceof Error ? err.message : 'Try again in a moment.',
          })
        },
      },
    )
  }

  return {
    isOpen: disclosure.isOpen,
    isArchiving: update.isPending,
    open: disclosure.onOpen,
    close: disclosure.onClose,
    archive,
  }
}
