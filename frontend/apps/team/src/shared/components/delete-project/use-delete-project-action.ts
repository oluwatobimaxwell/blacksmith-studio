import { useNavigate } from 'react-router-dom'
import { getErrorMessage } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useDeleteProject } from '@/api/hooks/projects'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/shared/hooks/use-build-path'

export interface UseDeleteProjectActionResult {
  isOpen: boolean
  isDeleting: boolean
  open: () => void
  close: () => void
  delete: () => void
}

interface UseDeleteProjectActionArgs {
  projectId: string | undefined
  projectName: string
}

export function useDeleteProjectAction({
  projectId,
  projectName,
}: UseDeleteProjectActionArgs): UseDeleteProjectActionResult {
  const navigate = useNavigate()
  const p = useBuildPath()
  const toast = useToast()
  const disclosure = useDisclosure()
  const mutation = useDeleteProject()

  const handleDelete = () => {
    if (!projectId) return
    mutation.mutate(
      { path: { id: projectId } },
      {
        onSuccess: () => {
          toast({
            intent: 'success',
            title: `${projectName} deleted`,
            description: 'The project and its history have been removed.',
          })
          disclosure.onClose()
          navigate(p.build(Path.Projects), { replace: true })
        },
        onError: (err) => {
          // The server says why when it refuses, and the reply names
          // what is holding the project. `err.message` is the transport's own sentence
          // and throws that away.
          toast({
            intent: 'danger',
            title: 'Could not delete project',
            description: getErrorMessage(err),
          })
        },
      },
    )
  }

  return {
    isOpen: disclosure.isOpen,
    isDeleting: mutation.isPending,
    open: disclosure.onOpen,
    close: disclosure.onClose,
    delete: handleDelete,
  }
}
