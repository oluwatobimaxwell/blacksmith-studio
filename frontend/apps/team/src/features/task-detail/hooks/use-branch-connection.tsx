import { type ReactNode } from 'react'
import { GitBranch } from 'lucide-react'
import { ConfirmModal, useDisclosure, useToast, type ActionMenuItem } from '@blacksmith/ui-kit'
import type { Task } from '@blacksmith/api'
import { useLinkTaskGithub } from '@/api/hooks/tasks'
import { useCurrentProject } from '@/shared/hooks'
import { isGithubConnected } from '@/shared/utils'
import { BranchModal } from '../components/connections/branch'
import { useConnectionMenu } from '../components/connections/use-connection-menu'

export interface TaskConnection {
  /** Overflow menu for the pipeline step. */
  items: ActionMenuItem[]
  /** Opens the create / link modal. The next-step button calls this. */
  open: () => void
  /** Every modal this connection owns, rendered once by its caller. */
  dialogs: ReactNode
}

interface UseBranchConnectionArgs {
  task: Task
  isReadOnly: boolean
}

/**
 * The branch, as something the page can act on.
 *
 * The modal, the remove confirmation and the toasts used to live
 * inside the rail tile that rendered the branch name. They are not the
 * tile's business — the pipeline step shows the same branch and the
 * next-step panel opens the same modal, and two copies of this wiring
 * would be two chances for them to disagree.
 */
export function useBranchConnection({ task, isReadOnly }: UseBranchConnectionArgs): TaskConnection {
  const editModal = useDisclosure()
  const removeModal = useDisclosure()
  const { project } = useCurrentProject()
  const link = useLinkTaskGithub()
  const toast = useToast()

  const filledItems = useConnectionMenu({
    kind: 'branch',
    copyValue: task.github_branch ?? '',
    copyLabel: 'Copy branch name',
    externalUrl: task.github_branch_url,
    isReadOnly,
    editLabel: 'Edit branch',
    removeLabel: 'Remove branch',
    onEdit: editModal.onOpen,
    onRemove: removeModal.onOpen,
  })

  const emptyItems: ActionMenuItem[] = isReadOnly
    ? []
    : [
        {
          icon: <GitBranch size={14} aria-hidden />,
          label: 'Create branch',
          onClick: editModal.onOpen,
        },
      ]

  // `mutate` — see `useReviewRequest`. Only `mutate` maps this payload
  // onto the request's path and body.
  const confirmRemove = () =>
    link.mutate(
      { taskId: task.id, githubBranch: '', githubPrUrl: task.github_pr_url },
      {
        onSuccess: removeModal.onClose,
        onError: (err) =>
          toast({
            intent: 'danger',
            title: 'Could not remove branch',
            description: err.message,
          }),
      },
    )

  return {
    items: task.github_branch ? filledItems : emptyItems,
    open: editModal.onOpen,
    dialogs: (
      <>
        <BranchModal
          task={task}
          projectId={project?.id}
          isOpen={editModal.isOpen}
          onClose={editModal.onClose}
          repoFullName={project?.repo_full_name}
          isGithubConnected={isGithubConnected(project)}
          onCreated={({ wasExisting, sourceBranch }) =>
            toast(
              wasExisting
                ? { intent: 'success', title: 'Branch already existed — linked' }
                : {
                    intent: 'success',
                    title: 'Branch created on GitHub',
                    description: sourceBranch
                      ? `Off ${sourceBranch} on ` + `${project?.repo_full_name ?? 'the repo'}.`
                      : undefined,
                  },
            )
          }
          onLinked={() => toast({ intent: 'success', title: 'Branch linked' })}
        />
        <ConfirmModal
          isOpen={removeModal.isOpen}
          onClose={removeModal.onClose}
          onConfirm={confirmRemove}
          isLoading={link.isPending}
          title="Remove branch?"
          description={
            task.github_branch
              ? `This will disconnect "${task.github_branch}" from the task. ` +
                `The branch itself won't be deleted on GitHub.`
              : undefined
          }
          confirmLabel="Remove branch"
          intent="danger"
        />
      </>
    ),
  }
}
