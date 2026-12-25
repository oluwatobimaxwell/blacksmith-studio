import type { FlowDraft, Task } from '@blacksmith/api'
import type { PipelineStep, PipelineStepKey } from '@blacksmith/common'
import { formatRelativeTime, REVIEW_RESULT_META, TASK_STATUS_META } from '@/shared/utils'

type Stage = Extract<PipelineStepKey, 'backlog' | 'plan' | 'specs' | 'build' | 'test' | 'deploy' | 'done' | 'maintain'>

const STAGES: readonly Stage[] = ['backlog', 'plan', 'specs', 'build', 'test', 'deploy', 'done']

/** What a stage's written part says: approved, by whom; written, and waiting for approval once the ticket is in its
 *  stage; or not written yet. */
function draftValue(draft: FlowDraft | undefined, name: string, isCurrent: boolean) {
  if (draft?.approved_at)
    return { value: `${name} approved by ${draft.approved_by_name || 'the owner'}`, placeholder: '' }
  if (draft?.text) return { value: isCurrent ? `${name} waiting for approval` : `${name} written`, placeholder: '' }
  return { value: null, placeholder: `${name} not written yet` }
}

/** What each stage holds for this ticket: what happened there once it is behind it, what it waits for until then. */
function stageFacts(stage: Stage, task: Task, drafts: readonly FlowDraft[], isPast: boolean, isCurrent: boolean) {
  const part = (name: FlowDraft['part']) => drafts.find((draft) => draft.part === name)
  switch (stage) {
    case 'backlog':
      return isPast
        ? { value: 'Taken in', placeholder: '', href: null }
        : { value: null, placeholder: 'Waiting to be planned', href: null }
    case 'plan':
      return { ...draftValue(part('intent'), 'Intent', isCurrent), href: null }
    case 'specs':
      return { ...draftValue(part('spec'), 'Spec', isCurrent), href: null }
    case 'build':
      return task.github_pr_number
        ? { value: `Pull request #${task.github_pr_number}`, placeholder: '', href: task.github_pr_url || null }
        : { value: task.github_branch || null, placeholder: 'No code yet', href: task.github_branch_url }
    case 'test': {
      const review = task.latest_review_result ? REVIEW_RESULT_META[task.latest_review_result] : null
      return {
        value: review ? `Review: ${review.label.toLowerCase()}` : null,
        placeholder: 'Not reviewed yet',
        href: null,
      }
    }
    case 'deploy':
      return isPast
        ? { value: 'Merged', placeholder: '', href: null }
        : { value: null, placeholder: 'Waiting for the owner to merge', href: null }
    case 'done':
      return task.completed_at
        ? { value: `Shipped ${formatRelativeTime(task.completed_at)}`, placeholder: '', href: null }
        : { value: null, placeholder: 'Not shipped yet', href: null }
    case 'maintain':
      return { value: null, placeholder: 'Raised for a fix after shipping', href: null }
  }
}

/** Behind the ticket, where it is (in trouble while blocked), or ahead; Done once reached is behind it. Every stage of
 *  a cancelled ticket was left. */
function stageState(task: Task, index: number, at: number, isDone: boolean): PipelineStep['state'] {
  if (task.status === 'cancelled') return 'skipped'
  if (index < at || (isDone && index === at)) return 'done'
  if (index > at) return 'todo'
  return task.blocked_reason ? 'attention' : 'active'
}

/** A Flow ticket's way through its stages, in order: those behind it done, the one it is in current (in trouble when
 *  it is blocked), those ahead still to come. Maintain shows only for a ticket in it. */
export function flowTrack(task: Task, drafts: readonly FlowDraft[]): PipelineStep[] {
  const stages: Stage[] = task.status === 'maintain' ? [...STAGES, 'maintain'] : [...STAGES]
  const at = stages.indexOf(task.status as Stage)
  return stages.map((stage, index) => {
    const state = stageState(task, index, at, stage === 'done')
    const facts = stageFacts(stage, task, drafts, state === 'done', index === at)
    return {
      key: stage,
      label: TASK_STATUS_META[stage].label,
      value: facts.value,
      placeholder: facts.placeholder,
      state,
      meaning: TASK_STATUS_META[stage].meaning,
      isLive: false,
      tone: 'accent',
      href: facts.href,
    }
  })
}
