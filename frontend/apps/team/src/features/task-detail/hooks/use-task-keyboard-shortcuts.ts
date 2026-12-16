import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { isTypingTarget } from '@/shared/utils'
import type { TaskNavRef } from './use-task-navigation'
import type { TaskFocus } from './use-task-page-state'

interface UseTaskKeyboardShortcutsArgs {
  workspaceId: string | undefined
  projectId: string | undefined
  sprintId: string | undefined
  prev: TaskNavRef | null
  next: TaskNavRef | null
  onShowShortcuts: () => void
  onFocusComments: () => void
  onChangeFocus: (next: TaskFocus) => void
}

export function useTaskKeyboardShortcuts({
  workspaceId,
  projectId,
  sprintId,
  prev,
  next,
  onShowShortcuts,
  onFocusComments,
  onChangeFocus,
}: UseTaskKeyboardShortcutsArgs): void {
  const navigate = useNavigate()
  const p = useBuildPath()

  useEffect(() => {
    const handler = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (isTypingTarget(event.target)) return

      switch (event.key) {
        case 'j':
        case 'J':
          if (prev && projectId && workspaceId && sprintId) {
            event.preventDefault()
            navigate(p.build(Path.TaskDetail, { sprintId, taskId: prev.id }))
          }
          return
        case 'k':
        case 'K':
          if (next && projectId && workspaceId && sprintId) {
            event.preventDefault()
            navigate(p.build(Path.TaskDetail, { sprintId, taskId: next.id }))
          }
          return
        case 'c':
        case 'C':
          event.preventDefault()
          onFocusComments()
          return
        case 'a':
        case 'A':
          event.preventDefault()
          onChangeFocus('activity')
          return
        case '?':
          event.preventDefault()
          onShowShortcuts()
          return
      }
    }
    window.addEventListener('keydown', handler)
    return () => window.removeEventListener('keydown', handler)
  }, [workspaceId, projectId, sprintId, prev, next, navigate, p, onShowShortcuts, onFocusComments, onChangeFocus])
}
