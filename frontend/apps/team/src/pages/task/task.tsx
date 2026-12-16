import { useRef } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { Flex } from '@chakra-ui/react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { Path } from '@/router/paths'
import { useBuildPath } from '@/router/use-build-path'
import { sprintHomePath } from '@/router/sprint-home-path'
import { useCloseOverlayRoute, useCurrentProject } from '@/shared/hooks'
import { PageModal } from '@/shared/components/page-modal'
import { ShortcutsModal } from '@/shared/components/shortcuts-modal'
import { SprintPickerModal } from '@/shared/components/sprint-picker-modal'
import { TaskDetailContent, useTaskView } from '@/features/task-detail'
import {
  HeaderActions,
  SprintPanel,
  SprintPanelHeader,
  SprintPanelToggle,
  TaskBarTrail,
  TaskStepper,
} from '@/features/task-detail/components'
import type { TaskTabsHandle } from '@/features/task-detail/components/task-tabs'
import { useTaskEdit, useTaskMove, useSprintPanel } from '@/features/task-detail/hooks'
import { useTaskKeyboardShortcuts } from '@/features/task-detail/hooks/use-task-keyboard-shortcuts'
import { useTaskNavigation } from '@/features/task-detail/hooks/use-task-navigation'
import { TASK_SHORTCUTS } from '@/features/task-detail/utils/task-shortcuts'

/**
 * The ticket, opened over the studio in two columns. The work on the left: its title, what is happening on it and what
 * to do next, the brief, then its discussion. Its facts and where its code stands in a rail on the right, each changed
 * where it is shown. The modal's bar carries the way through the sprint and the ticket's actions; beside the ticket, the
 * ticket's sprint, to step between its tickets.
 */
export default function TaskDetailPage() {
  const { workspaceId, projectId } = useCurrentProject()
  const p = useBuildPath()
  const navigate = useNavigate()
  const { sprintId, taskId } = useParams<{ sprintId: string; taskId: string }>()
  const view = useTaskView(taskId, sprintId)
  const { task, sprint } = view
  const navigation = useTaskNavigation({ sprintId, currentTaskId: taskId })
  const sprintPanel = useSprintPanel(sprintId)
  const shortcutsModal = useDisclosure()
  const sprintHref = sprint
    ? sprintHomePath(p, sprint)
    : sprintId
      ? p.build(Path.SprintDetail, { sprintId })
      : p.build(Path.Sprints)
  // Back where it was opened from, or to its sprint when it was opened from a link.
  const close = useCloseOverlayRoute(sprintHref)
  const tabsRef = useRef<TaskTabsHandle | null>(null)
  const editTask = useTaskEdit({ sprintId, taskId, isReadOnly: view.isReadOnly })
  const move = useTaskMove({ task, sprintId, isReadOnly: view.isReadOnly })

  useTaskKeyboardShortcuts({
    workspaceId,
    projectId,
    sprintId,
    prev: navigation.prev,
    next: navigation.next,
    onShowShortcuts: shortcutsModal.onOpen,
    onFocusComments: () => tabsRef.current?.focusComments(),
    onChangeFocus: view.setFocus,
  })

  if (!projectId) return <Navigate to={p.build(Path.Projects)} replace />

  return (
    <PageModal
      title={task ? `${task.code} ${task.title}` : 'Task'}
      heading={
        task && (
          <Flex align="center" gap="xs" minW={0}>
            <SprintPanelToggle isOpen={sprintPanel.isOpen} onToggle={sprintPanel.toggle} />
            <TaskBarTrail sprintName={sprint?.name} sprintHref={sprintHref} code={task.code} />
          </Flex>
        )
      }
      onClose={close}
      aside={{
        isOpen: sprintPanel.isOpen,
        rightHeader: sprint && (
          <SprintPanelHeader sprint={sprint} sprintHref={sprintHref} onClose={sprintPanel.close} />
        ),
        right: (
          <SprintPanel sprint={sprint} sprintId={sprintId ?? ''} panel={sprintPanel} currentTaskId={taskId ?? ''} />
        ),
        rightWidth: '300px',
        rightBg: 'surface.canvas',
        resizable: true,
        minRightWidth: 240,
        maxRightWidth: '40%',
        persistWidthKey: 'task:sprint-panel-width',
      }}
      actions={
        <Flex align="center" gap="sm">
          <TaskStepper sprintId={sprintId} navigation={navigation} />
          {task && (
            <HeaderActions
              task={task}
              onShowShortcuts={shortcutsModal.onOpen}
              onDeleted={() => navigate(sprintHref, { replace: true })}
              onEdit={editTask}
              onMove={move.open}
            />
          )}
        </Flex>
      }
    >
      <TaskDetailContent view={view} tabsRef={tabsRef} />
      <SprintPickerModal
        isOpen={move.isOpen}
        onClose={move.close}
        onPick={move.moveTo}
        title="Move task"
        confirmLabel="Move"
        helper="It keeps its code, status and people, and goes to the end of that sprint."
        excludeSprintId={move.excludeSprintId}
        isPicking={move.isMoving}
        error={move.error}
      />
      <ShortcutsModal isOpen={shortcutsModal.isOpen} onClose={shortcutsModal.onClose} groups={TASK_SHORTCUTS} />
    </PageModal>
  )
}
