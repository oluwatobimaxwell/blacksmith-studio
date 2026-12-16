import { ConfirmModal, Flex, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import type { WorkspaceOption } from '../use-move-project'
import { MoveSummary } from './move-summary'

interface MoveConfirmModalProps {
  isOpen: boolean
  isMoving: boolean
  project: Project
  source: WorkspaceOption | null
  target: WorkspaceOption | null
  onCancel: () => void
  onConfirm: () => void
}

export function MoveConfirmModal({
  isOpen,
  isMoving,
  project,
  source,
  target,
  onCancel,
  onConfirm,
}: MoveConfirmModalProps) {
  const targetName = target?.name ?? 'a new workspace'
  return (
    <ConfirmModal
      isOpen={isOpen}
      onClose={onCancel}
      onConfirm={onConfirm}
      isLoading={isMoving}
      title={`Move ${project.name} to ${targetName}?`}
      confirmLabel="Move project"
      cancelLabel="Not now"
      description={
        <Flex direction="column" gap="md">
          <MoveSummary source={source} target={target} />
          <Text fontSize="13px" color="ink.muted">
            This changes who can see the project — the repo, sprints, and standup history stay put. Teammates who aren't
            in {targetName} yet will block the move; add or remove them first.
          </Text>
        </Flex>
      }
    />
  )
}
