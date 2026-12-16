import { GitPullRequest } from 'lucide-react'
import { ConfirmModal, useDisclosure, useToast, type ActionMenuItem } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useLinkTaskGithub, useTaskPr } from '@/api/hooks/tasks'
import { useCurrentProject } from '@/shared/hooks'
import { isGithubConnected } from '@/shared/utils'
import { PrModal } from '../components/connections/pr'
import { useConnectionMenu } from '../components/connections/use-connection-menu'
import type { PrState } from '../utils'
import type { TaskConnection } from './use-branch-connection'

interface UsePrConnectionArgs {
  task: Task
  isReadOnly: boolean
}

export interface PrConnection extends TaskConnection {
  /** GitHub's view of the PR, for the pipeline step's label. */
  state: PrState
}

/** The pull request, as something the page can act on. Mirror of
 *  `useBranchConnection`, plus the live PR state GitHub reports. */
export function usePrConnection({ task, isReadOnly }: UsePrConnectionArgs): PrConnection {
  const editModal = useDisclosure()
  const removeModal = useDisclosure()
  const { project } = useCurrentProject()
  const link = useLinkTaskGithub()
  const toast = useToast()

  const prQuery = useTaskPr({
    taskId: task.id,
    enabled: !!task.github_pr_url && isGithubConnected(project),
  })

  const state: PrState = (() => {
    const pr = prQuery.data
    if (!pr) return 'unknown'
    if (pr.merged) return 'merged'
    if (pr.draft) return 'draft'
    if (pr.state === 'closed') return 'closed'
    if (pr.state === 'open') return 'open'
    return 'unknown'
  })()

  const filledItems = useConnectionMenu({
    kind: 'pr',
    copyValue: task.github_pr_url ?? '',
    copyLabel: 'Copy PR URL',
    externalUrl: task.github_pr_url,
    isReadOnly,
    editLabel: 'Edit PR link',
    removeLabel: 'Remove PR link',
    onEdit: editModal.onOpen,
    onRemove: removeModal.onOpen,
  })

  const emptyItems: ActionMenuItem[] = isReadOnly
    ? []
    : [
        {
          icon: <GitPullRequest size={14} aria-hidden />,
          label: 'Open pull request',
          onClick: editModal.onOpen,
        },
      ]

  // `mutate` — see `useReviewRequest`. Only `mutate` maps this payload
  // onto the request's path and body.
  const confirmRemove = () =>
    link.mutate(
      { taskId: task.id, githubBranch: task.github_branch, githubPrUrl: '' },
      {
        onSuccess: removeModal.onClose,
        onError: (err) =>
          toast({
            intent: 'danger',
            title: 'Could not remove PR link',
            description: err.message,
          }),
      },
    )

  return {
    state,
    items: task.github_pr_url ? filledItems : emptyItems,
    open: editModal.onOpen,
    dialogs: (
      <>
        <PrModal
          task={task}
          projectId={project?.id}
          isOpen={editModal.isOpen}
          onClose={editModal.onClose}
          repoFullName={project?.repo_full_name}
          isGithubConnected={isGithubConnected(project)}
          onCreated={({ url, number }) =>
            toast({
              intent: 'success',
              title: 'PR opened on GitHub',
              description: number ? `#${number} on ${project?.repo_full_name ?? 'the repo'}.` : url,
            })
          }
          onLinked={() => toast({ intent: 'success', title: 'PR linked' })}
        />
        <ConfirmModal
          isOpen={removeModal.isOpen}
          onClose={removeModal.onClose}
          onConfirm={confirmRemove}
          isLoading={link.isPending}
          title="Remove PR link?"
          description="This will unlink the pull request from the task. The PR itself won't be affected on GitHub."
          confirmLabel="Remove PR link"
          intent="danger"
        />
      </>
    ),
  }
}
