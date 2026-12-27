import type { FlowDraft, Task } from '@blacksmith/api'
import type { PipelineStep, PipelineStepKey } from '@blacksmith/common'
import type { TaskQaChecklist } from '@/shared/components/qa-checklist'
import { qaStageValue } from '@/shared/components/qa-checklist/utils'
import { formatRelativeTime, REVIEW_RESULT_META, TASK_STATUS_META } from '@/shared/utils'

type TestProgress = TaskQaChecklist['progress']

type Stage = Extract<PipelineStepKey, 'backlog' | 'plan' | 'specs' | 'build' | 'test' | 'deploy' | 'done' | 'maintain'>

const STAGES: readonly Stage[] = ['backlog', 'plan', 'specs', 'build', 'test', 'deploy', 'done']

/** What a stage's written part says: approved, by whom; written, and waiting for approval once the ticket is in its
 *  stage; or not written yet. A spec lives in the description, so a stage still ahead is never written. */
function draftValue(draft: FlowDraft | undefined, name: string, isCurrent: boolean, isAhead: boolean) {
  if (isAhead) return { value: null, placeholder: `${name} not written yet` }
  if (draft?.approved_at)
    return { value: `${name} approved by ${draft.approved_by_name || 'the owner'}`, placeholder: '' }
  if (draft?.text) return { value: isCurrent ? `${name} waiting for approval` : `${name} written`, placeholder: '' }
  return { value: null, placeholder: `${name} not written yet` }
}

/** What each stage holds for this ticket: what happened there once it is behind it, what it waits for until then. */
function stageFacts(
  stage: Stage,
  task: Task,
  drafts: readonly FlowDraft[],
  tests: TestProgress | undefined,
  isPast: boolean,
  isCurrent: boolean,
) {
  const isAhead = !isPast && !isCurrent
  const part = (name: FlowDraft['part']) => drafts.find((draft) => draft.part === name)
  switch (stage) {
    case 'backlog':
      return isPast
        ? { value: 'Taken in', placeholder: '', href: null }
        : { value: null, placeholder: 'Waiting to be planned', href: null }
    case 'plan':
      return { ...draftValue(part('intent'), 'Intent', isCurrent, isAhead), href: null }
    case 'specs':
      return { ...draftValue(part('spec'), 'Spec', isCurrent, isAhead), href: null }
    case 'build':
      return {
        value: task.github_pr_url ? 'Pull request opened' : task.github_branch ? 'Code on its branch' : null,
        placeholder: 'No code yet',
        href: null,
      }
    case 'test': {
      const review = task.latest_review_result ? REVIEW_RESULT_META[task.latest_review_result] : null
      const run = tests?.total ? qaStageValue(tests) : null
      return {
        value: run ?? (review ? `Review: ${review.label.toLowerCase()}` : null),
        placeholder: 'Not reviewed yet',
        href: null,
      }
    }
    case 'deploy':
      if (isPast) return { value: 'Merged', placeholder: '', href: null }
      return { value: null, placeholder: isCurrent ? 'Waiting to be merged' : 'Not merged yet', href: null }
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
 *  it is blocked), those ahead still to come. Maintain shows only for a ticket in it. Test says how far its cases have
 *  got, once there are any. */
export function flowTrack(task: Task, drafts: readonly FlowDraft[], tests?: TestProgress): PipelineStep[] {
  const stages: Stage[] = task.status === 'maintain' ? [...STAGES, 'maintain'] : [...STAGES]
  const at = stages.indexOf(task.status as Stage)
  return stages.map((stage, index) => {
    const state = stageState(task, index, at, stage === 'done')
    const facts = stageFacts(stage, task, drafts, tests, state === 'done', index === at)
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
