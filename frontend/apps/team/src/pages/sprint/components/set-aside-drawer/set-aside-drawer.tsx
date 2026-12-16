import { useState } from 'react'
import { Box } from '@chakra-ui/react'
import { ConfirmModal, DrawerPanel, EmptyState, Skeleton, useDisclosure, useToast } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useRestoreTask } from '@/api/hooks/tasks'
import { useTaskDeletePrompt } from '@/shared/hooks'
import { useSetAsideTasks } from '../../hooks'
import { SetAsideRow } from './set-aside-row'

interface SetAsideDrawerProps {
  isOpen: boolean
  onClose: () => void
  sprintId: string | undefined
}

/**
 * Everything the board doesn't show — its exact complement. Cancelled
 * work, and drafts that haven't been accepted into the sprint yet. The
 * board is for work in flight; this is where you check what was put
 * down, pull any of it back, or clear one out for good.
 */
export function SetAsideDrawer({ isOpen, onClose, sprintId }: SetAsideDrawerProps) {
  const toast = useToast()
  const { data, isLoading } = useSetAsideTasks({ sprintId, enabled: isOpen })
  const restore = useRestoreTask()
  const deletePrompt = useTaskDeletePrompt()

  const restoreConfirm = useDisclosure()
  const [pendingRestore, setPendingRestore] = useState<Task | null>(null)

  const tasks = data?.results ?? []
  const count = tasks.length

  const askRestore = (task: Task) => {
    setPendingRestore(task)
    restoreConfirm.onOpen()
  }

  const confirmRestore = () => {
    if (!pendingRestore) return
    const task = pendingRestore
    restore.mutate(task.id, {
      onSuccess: () => {
        toast({
          intent: 'success',
          title: `${task.title} is back on the board`,
        })
        restoreConfirm.onClose()
        setPendingRestore(null)
      },
      onError: (error) =>
        toast({
          intent: 'danger',
          title: 'Could not restore',
          description: error.message,
        }),
    })
  }

  return (
    <>
      <DrawerPanel
        isOpen={isOpen}
        onClose={onClose}
        title="Set aside"
        subtitle={
          count === 0
            ? 'Work you cancel, and drafts you turn down at kickoff, collect here.'
            : `${count} ${count === 1 ? 'item' : 'items'} off the board. Cancelled work can go back.`
        }
      >
        {isLoading ? (
          <Box>
            <Skeleton h="56px" mb="md" />
            <Skeleton h="56px" mb="md" />
            <Skeleton h="56px" />
          </Box>
        ) : count === 0 ? (
          <EmptyState
            title="Nothing set aside"
            description="Cancel a task or turn down a draft and it'll show up here."
          />
        ) : (
          <Box>
            {tasks.map((task) => (
              <SetAsideRow
                key={task.id}
                task={task}
                onRestore={askRestore}
                onDelete={deletePrompt.open}
                canDelete={deletePrompt.canDelete(task)}
                isBusy={restore.isPending || deletePrompt.isDeleting}
              />
            ))}
          </Box>
        )}
      </DrawerPanel>

      <ConfirmModal
        isOpen={restoreConfirm.isOpen}
        onClose={restoreConfirm.onClose}
        onConfirm={confirmRestore}
        title={pendingRestore ? `Restore ${pendingRestore.code || pendingRestore.title}?` : 'Restore task?'}
        description={
          `"${pendingRestore?.title ?? 'This task'}" goes back on the board ` +
          `as To do. It won't return to whatever column it was in when ` +
          `it was cancelled — pick that up from the board.`
        }
        confirmLabel="Restore task"
        intent="primary"
        isLoading={restore.isPending}
      />

      {deletePrompt.dialog}
    </>
  )
}
