import { useEffect, useMemo, useState } from 'react'
import { parseApiError, type Project } from '@blacksmith/api'
import { useDisclosure, useToast } from '@blacksmith/ui-kit'
import { useAppWorkspaces } from '@blacksmith/common/hooks'
import { useUpdateProject } from '@/api/hooks/projects'

export interface WorkspaceOption {
  id: string
  name: string
}

export interface UseMoveProjectResult {
  options: WorkspaceOption[]
  selectedId: string
  setSelected: (id: string) => void
  currentOrg: WorkspaceOption | null
  targetOrg: WorkspaceOption | null
  isDirty: boolean
  canMove: boolean
  isMoving: boolean
  confirmIsOpen: boolean
  errorMessage: string | null
  requestMove: () => void
  cancelMove: () => void
  confirmMove: () => void
}

export function useMoveProject(project: Project): UseMoveProjectResult {
  const { workspaces } = useAppWorkspaces()
  const update = useUpdateProject()
  const toast = useToast()
  const confirm = useDisclosure()
  const initialId = String(project.organization ?? '')
  const [selectedId, setSelectedRaw] = useState(initialId)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  useEffect(() => {
    setSelectedRaw(initialId)
  }, [initialId])

  const setSelected = (id: string) => {
    setSelectedRaw(id)
    setErrorMessage(null)
  }

  // Only this app's workspaces: a project never moves to a workspace of the other app.
  const options = useMemo<WorkspaceOption[]>(() => workspaces.map(({ id, name }) => ({ id, name })), [workspaces])
  const currentOrg = options.find((o) => o.id === initialId) ?? null
  const targetOrg = options.find((o) => o.id === selectedId) ?? null
  const isDirty = selectedId !== initialId
  const canMove = isDirty && Boolean(selectedId) && !update.isPending

  const requestMove = () => {
    if (!canMove) return
    setErrorMessage(null)
    confirm.onOpen()
  }

  const cancelMove = () => {
    confirm.onClose()
    setErrorMessage(null)
  }

  const confirmMove = () => {
    if (!targetOrg) return
    setErrorMessage(null)
    update.mutate(
      {
        path: { id: project.id },
        body: { organization: selectedId } as never,
      },
      {
        onSuccess: () => {
          confirm.onClose()
          toast({
            intent: 'success',
            title: 'Project moved',
            description: `${project.name} now lives in ${targetOrg.name}.`,
          })
        },
        onError: (err) => {
          confirm.onClose()
          setErrorMessage(parseApiError(err).message)
        },
      },
    )
  }

  return {
    options,
    selectedId,
    setSelected,
    currentOrg,
    targetOrg,
    isDirty,
    canMove,
    isMoving: update.isPending,
    confirmIsOpen: confirm.isOpen,
    errorMessage,
    requestMove,
    cancelMove,
    confirmMove,
  }
}
