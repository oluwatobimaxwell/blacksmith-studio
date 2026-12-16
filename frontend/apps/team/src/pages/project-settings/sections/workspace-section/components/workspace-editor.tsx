import { PackageOpen } from 'lucide-react'
import { Alert, Button, Flex, SelectField, SettingsSectionPage, Text } from '@blacksmith/ui-kit'
import type { Project } from '@blacksmith/api'
import { useMoveProject } from '../use-move-project'
import { MoveConfirmModal } from './move-confirm-modal'
import { MoveSummary } from './move-summary'

interface WorkspaceEditorProps {
  project: Project
}

/** Owner-facing Workspace section — pick a destination org and move
 *  the project there. Renders a source ▸ target line-up so the move
 *  feels like an actual move, and gates the mutate behind a confirm
 *  modal that echoes the destination + the "history stays" note. */
export function WorkspaceEditor({ project }: WorkspaceEditorProps) {
  const move = useMoveProject(project)
  const onlyOneWorkspace = move.options.length <= 1

  return (
    <SettingsSectionPage
      title="Workspace"
      description="Which of your team workspaces owns this project. Its managers can see it."
    >
      <Flex direction="column" gap="lg">
        {move.errorMessage && (
          <Alert intent="danger" title="Couldn't move this project">
            {move.errorMessage}
          </Alert>
        )}

        <MoveSummary source={move.currentOrg} target={move.targetOrg} />

        <SelectField
          label="Destination workspace"
          helper="Moving doesn't touch the repo or standup history — it changes who can see the project."
          value={move.selectedId}
          onChange={(e) => move.setSelected(e.target.value)}
          isDisabled={onlyOneWorkspace || move.isMoving}
        >
          {move.options.map((opt) => (
            <option key={opt.id} value={opt.id}>
              {opt.name}
            </option>
          ))}
        </SelectField>

        {onlyOneWorkspace ? (
          <Text fontSize="13px" color="ink.muted">
            This is your only team workspace, so there is nowhere to move it.
          </Text>
        ) : (
          <Flex justify="flex-end">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PackageOpen size={13} />}
              onClick={move.requestMove}
              isDisabled={!move.canMove}
              isLoading={move.isMoving}
            >
              Move project
            </Button>
          </Flex>
        )}
      </Flex>

      <MoveConfirmModal
        isOpen={move.confirmIsOpen}
        isMoving={move.isMoving}
        project={project}
        source={move.currentOrg}
        target={move.targetOrg}
        onCancel={move.cancelMove}
        onConfirm={move.confirmMove}
      />
    </SettingsSectionPage>
  )
}
