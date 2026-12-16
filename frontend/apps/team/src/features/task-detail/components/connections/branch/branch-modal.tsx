import { Button, Dialog, Flex, PillGroup, SelectField, TextField } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { BRANCH_PREFIXES, type BranchPrefix } from '../../../utils'
import { useBranchForm } from './use-branch-form'

interface BranchModalProps {
  task: Task
  projectId?: string
  isOpen: boolean
  onClose: () => void
  repoFullName?: string
  isGithubConnected: boolean
  onCreated?: (info: { wasExisting: boolean; sourceBranch: string }) => void
  onLinked?: () => void
}

const PREFIX_OPTIONS = BRANCH_PREFIXES.map((p) => ({
  value: p,
  label: p === 'none' ? 'no prefix' : p,
}))

export function BranchModal({
  task,
  projectId,
  isOpen,
  onClose,
  repoFullName,
  isGithubConnected,
  onCreated,
  onLinked,
}: BranchModalProps) {
  const form = useBranchForm({
    task,
    projectId,
    isOpen,
    isGithubConnected,
    onClose,
    onCreated,
    onLinked,
  })
  const isEditing = !!task.github_branch
  const showFromBranch = !isEditing && isGithubConnected

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={isEditing ? 'Edit branch' : 'Add branch'}
      description={renderDescription({
        isEditing,
        isGithubConnected,
        repoFullName,
      })}
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          <Button
            variant={isGithubConnected && !isEditing ? 'soft' : 'primary'}
            onClick={form.justLink}
            isLoading={form.isLinking}
            isDisabled={form.isCreating}
          >
            {isEditing ? 'Save' : 'Just link'}
          </Button>
          {!isEditing && isGithubConnected && (
            <Button
              variant="primary"
              onClick={form.createOnGithub}
              isLoading={form.isCreating}
              isDisabled={form.isLinking}
            >
              Create on GitHub
            </Button>
          )}
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        {showFromBranch && (
          <SelectField
            label="Branch from"
            value={form.fromBranch}
            onChange={(e) => form.setFromBranch(e.target.value)}
            isDisabled={form.isBranchesLoading || form.branches.length === 0}
            helper={
              form.isBranchesLoading
                ? 'Loading branches…'
                : form.branches.length === 0
                  ? 'Repo has no branches we can fork from yet.'
                  : undefined
            }
          >
            {form.branches.map((b) => (
              <option key={b.name} value={b.name}>
                {b.name}
                {b.is_default ? ' (default)' : ''}
              </option>
            ))}
          </SelectField>
        )}
        <TextField
          label="Branch name"
          value={form.value}
          onChange={(e) => form.setValue(e.target.value)}
          error={form.error ?? undefined}
          autoFocus
        />
        {!isEditing && (
          <PillGroup<BranchPrefix>
            options={PREFIX_OPTIONS}
            value={form.prefix}
            onChange={form.setPrefix}
            ariaLabel="Branch prefix"
            wrap="wrap"
          />
        )}
      </Flex>
    </Dialog>
  )
}

function renderDescription({
  isEditing,
  isGithubConnected,
  repoFullName,
}: {
  isEditing: boolean
  isGithubConnected: boolean
  repoFullName?: string
}): string {
  if (isEditing) return "Updating the branch name doesn't touch GitHub."
  if (isGithubConnected) {
    return repoFullName
      ? `We'll create this branch on ${repoFullName}.`
      : "We'll create this branch on the project's repo."
  }
  return "Project isn't connected to GitHub yet — we can still link a branch name to the task."
}
