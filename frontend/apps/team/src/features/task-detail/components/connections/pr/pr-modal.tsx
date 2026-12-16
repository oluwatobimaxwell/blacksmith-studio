import { GitPullRequest, Link2 } from 'lucide-react'
import { Button, Dialog, Flex, SegmentedControl, SelectField, Text, TextField, TextareaField } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { usePrForm, type PrFormMode } from './use-pr-form'

const MODE_OPTIONS = [
  {
    value: 'create' as const,
    label: 'Open new',
    icon: <GitPullRequest size={13} aria-hidden />,
  },
  {
    value: 'link' as const,
    label: 'Link existing',
    icon: <Link2 size={13} aria-hidden />,
  },
]

interface PrModalProps {
  task: Task
  projectId?: string
  isOpen: boolean
  onClose: () => void
  repoFullName?: string
  isGithubConnected: boolean
  onCreated?: (info: { url: string; number: number; state: string }) => void
  onLinked?: () => void
}

export function PrModal({
  task,
  projectId,
  isOpen,
  onClose,
  repoFullName,
  isGithubConnected,
  onCreated,
  onLinked,
}: PrModalProps) {
  const form = usePrForm({
    task,
    projectId,
    isOpen,
    isGithubConnected,
    onClose,
    onCreated,
    onLinked,
  })
  const isEditing = !!task.github_pr_url
  const isCreateMode = form.mode === 'create'
  const noBranchHint = !isEditing && isGithubConnected && !task.github_branch

  return (
    <Dialog
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={dialogTitle(isEditing, form.mode)}
      description={renderDescription({
        isEditing,
        mode: form.mode,
        isGithubConnected,
        hasBranch: !!task.github_branch,
        repoFullName,
      })}
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          <Button
            variant="primary"
            onClick={isCreateMode ? form.createOnGithub : form.justLink}
            isLoading={isCreateMode ? form.isCreating : form.isLinking}
            isDisabled={isCreateMode ? form.isLinking : form.isCreating}
          >
            {primaryLabel(isEditing, form.mode)}
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        {form.canCreate && (
          <Flex justify="center">
            <SegmentedControl<PrFormMode>
              options={MODE_OPTIONS}
              value={form.mode}
              onChange={form.setMode}
              ariaLabel="Pull request mode"
              size="sm"
            />
          </Flex>
        )}
        {isCreateMode ? (
          <>
            <TextField label="PR title" value={form.title} onChange={(e) => form.setTitle(e.target.value)} autoFocus />
            <TextareaField
              label="Description"
              value={form.body}
              onChange={(e) => form.setBody(e.target.value)}
              helper="Optional. Markdown supported."
              rows={4}
            />
            <SelectField
              label="Merge into"
              value={form.base}
              onChange={(e) => form.setBase(e.target.value)}
              isDisabled={form.isBranchesLoading || form.branches.length === 0}
              helper={
                form.isBranchesLoading
                  ? 'Loading branches…'
                  : form.branches.length === 0
                    ? 'Repo has no branches we can merge into yet.'
                    : undefined
              }
            >
              {form.branches
                .filter((b) => b.name !== task.github_branch)
                .map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                    {b.is_default ? ' (default)' : ''}
                  </option>
                ))}
            </SelectField>
            {form.error && (
              <Text variant="muted" fontSize="xs" color="danger">
                {form.error}
              </Text>
            )}
          </>
        ) : (
          <TextField
            label="Pull-request URL"
            value={form.url}
            onChange={(e) => form.setUrl(e.target.value)}
            placeholder="https://github.com/owner/repo/pull/123"
            helper="Paste the GitHub PR URL — we'll parse the number."
            error={form.error ?? undefined}
            autoFocus
          />
        )}
        {noBranchHint && (
          <Text variant="muted" fontSize="xs">
            Add a branch to the task first to open a PR from here.
          </Text>
        )}
      </Flex>
    </Dialog>
  )
}

function dialogTitle(isEditing: boolean, mode: PrFormMode): string {
  if (isEditing) return 'Edit PR link'
  return mode === 'create' ? 'Open pull request' : 'Link pull request'
}

function primaryLabel(isEditing: boolean, mode: PrFormMode): string {
  if (isEditing) return 'Save'
  return mode === 'create' ? 'Open PR on GitHub' : 'Link'
}

function renderDescription({
  isEditing,
  mode,
  isGithubConnected,
  hasBranch,
  repoFullName,
}: {
  isEditing: boolean
  mode: PrFormMode
  isGithubConnected: boolean
  hasBranch: boolean
  repoFullName?: string
}): string {
  if (isEditing) return "Updating the link doesn't touch GitHub."
  if (mode === 'create' && isGithubConnected && hasBranch) {
    return repoFullName
      ? `We'll open the PR on ${repoFullName} from the task's branch.`
      : "We'll open the PR on the project's repo from the task's branch."
  }
  if (!isGithubConnected) {
    return "Project isn't connected to GitHub yet — we can still link a PR URL."
  }
  return "Paste the URL of an existing PR — we'll attach it to the task."
}
