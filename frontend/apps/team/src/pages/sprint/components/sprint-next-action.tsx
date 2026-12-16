import { CheckCircle2, GitMerge, Play, RefreshCw } from 'lucide-react'
import type { Sprint, Task } from '@blacksmith/api'
import { Banner, Button, Flex, useToast } from '@blacksmith/ui-kit'
import { useRefreshTaskPr } from '@/api/hooks/tasks'
import {
  useSprintNextAction,
  type CompleteSprintAction,
  type StartSprintAction,
  type UnmergedWorkAction,
} from '../hooks'

interface SprintNextActionProps {
  sprint: Sprint
  onStartSprint: () => void
  isStartingSprint: boolean
  /** Server-gated on `active` + nothing open. Same gate the header
   *  kebab reads, so the two never disagree about whether the sprint
   *  can be wrapped up. */
  canCompleteSprint: boolean
  onCompleteSprint: () => void
  isCompletingSprint: boolean
}

/**
 * The single "what should I do next on this sprint" banner. Dispatches
 * to the right variant based on `useSprintNextAction` — guarantees at
 * most one CTA is on screen so the page doesn't pile up three
 * half-relevant prompts above the board.
 */
export function SprintNextAction({
  sprint,
  onStartSprint,
  isStartingSprint,
  canCompleteSprint,
  onCompleteSprint,
  isCompletingSprint,
}: SprintNextActionProps) {
  const action = useSprintNextAction(sprint)

  if (action.kind === 'none') return null
  if (action.kind === 'start-sprint') {
    return <_StartSprint action={action} onStart={onStartSprint} isStarting={isStartingSprint} />
  }
  if (action.kind === 'unmerged-work') {
    return (
      <_UnmergedWork
        action={action}
        canComplete={canCompleteSprint}
        onComplete={onCompleteSprint}
        isCompleting={isCompletingSprint}
      />
    )
  }
  if (action.kind === 'complete-sprint') {
    return <_CompleteSprint action={action} onComplete={onCompleteSprint} isCompleting={isCompletingSprint} />
  }
  return null
}

interface UnmergedWorkProps {
  action: UnmergedWorkAction
  canComplete: boolean
  onComplete: () => void
  isCompleting: boolean
}

/**
 * Finished tickets whose code never landed.
 *
 * `warning` rather than `accent`: every other banner in this slot
 * proposes the next move, and this one reports that something already
 * behind the reader did not finish. The two should not look alike.
 *
 * A single ticket gets a direct link, because there is exactly one
 * place to go and making them hunt the board for it is the friction
 * this banner exists to remove. Past one, the description names them
 * and the cards carry the rest — a row of link buttons would be a
 * menu, not a warning.
 */
function _UnmergedWork({ action, canComplete, onComplete, isCompleting }: UnmergedWorkProps) {
  const only = action.tasks.length === 1 ? action.tasks[0] : null

  return (
    <Banner
      variant="warning"
      icon={<GitMerge size={18} aria-hidden />}
      title={action.title}
      description={action.description}
      action={
        <Flex direction="column" align="stretch" gap="xs">
          {only && <_RecheckPrButton task={only} />}
          {only?.github_pr_url && (
            <Button as="a" href={only.github_pr_url} target="_blank" rel="noreferrer" variant="ghost" size="sm">
              Open PR #{only.github_pr_number}
            </Button>
          )}
          {canComplete && <_CompleteSprintButton onComplete={onComplete} isCompleting={isCompleting} />}
        </Flex>
      }
    />
  )
}

/**
 * "I merged it — ask GitHub again."
 *
 * The banner's status is webhook-fed and re-checked on a half-hourly
 * sweep, so somebody who just merged would otherwise stare at a
 * warning about work they finished until the next cycle. One click
 * settles it now: merged and the banner clears itself through the
 * task list refresh; still open and the toast says so, which is also
 * an answer.
 */
function _RecheckPrButton({ task }: { task: Task }) {
  const refresh = useRefreshTaskPr()
  const toast = useToast()

  const recheck = () =>
    refresh.mutate(
      { path: { id: task.id } },
      {
        onSuccess: (data) => {
          if (data.pull_request_status === 'merged') {
            toast({
              intent: 'success',
              title: `PR #${task.github_pr_number} is merged`,
            })
          } else {
            toast({
              intent: 'info',
              title: `PR #${task.github_pr_number} is still open on GitHub`,
            })
          }
        },
        onError: () =>
          toast({
            intent: 'danger',
            title: "Couldn't reach GitHub to re-check",
          }),
      },
    )

  return (
    <Button
      variant="soft"
      size="sm"
      onClick={recheck}
      isLoading={refresh.isPending}
      leftIcon={<RefreshCw size={13} aria-hidden />}
      iconSpacing="6px"
    >
      Re-check status
    </Button>
  )
}

interface StartSprintProps {
  action: StartSprintAction
  onStart: () => void
  isStarting: boolean
}

function _StartSprint({ action, onStart, isStarting }: StartSprintProps) {
  return (
    <Banner
      variant="accent"
      icon={<Play size={18} aria-hidden />}
      title={action.title}
      description={action.description}
      action={
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<Play size={14} aria-hidden />}
          onClick={onStart}
          isLoading={isStarting}
        >
          Start sprint
        </Button>
      }
    />
  )
}

interface CompleteSprintProps {
  action: CompleteSprintAction
  onComplete: () => void
  isCompleting: boolean
}

/**
 * Finishing the last task used to raise a confirm modal by itself.
 * The work had just been finished and the first thing the page did
 * was cover it up, forcing a decision about the sprint on somebody
 * who wanted a moment to look at the board they had just cleared.
 *
 * Same slot, same chrome, and the same shape as the start-sprint
 * banner: the board stays readable, and the wrap-up is one click from
 * where the reader already is, whenever they are ready — the confirm
 * dialog then answers that click, the way starting a sprint does.
 * `announce` because this banner arrives mid-page rather than being
 * there on load.
 */
function _CompleteSprint({ action, onComplete, isCompleting }: CompleteSprintProps) {
  return (
    <Banner
      variant="accent"
      announce
      icon={<CheckCircle2 size={18} aria-hidden />}
      title={action.title}
      description={action.description}
      action={<_CompleteSprintButton onComplete={onComplete} isCompleting={isCompleting} />}
    />
  )
}

interface CompleteSprintButtonProps {
  onComplete: () => void
  isCompleting: boolean
}

/** Opens the completion confirm dialog, mirroring how the start
 *  banner's button opens the start one. Shared by the completion
 *  banner and the unmerged-work banner so the two cannot drift apart. */
function _CompleteSprintButton({ onComplete, isCompleting }: CompleteSprintButtonProps) {
  return (
    <Button
      variant="ghost"
      size="sm"
      leftIcon={<CheckCircle2 size={14} aria-hidden />}
      onClick={onComplete}
      isLoading={isCompleting}
      loadingText="Completing…"
    >
      Complete sprint
    </Button>
  )
}
