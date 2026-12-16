import type { TaskRun } from '@blacksmith/api'
import { mergeSteps, type WorkStep } from '@blacksmith/common'
import type { ChannelMessage } from '@blacksmith/common/realtime'
import type { TaskWorkEvent } from '../types'
import { asSteps } from './as-steps'
import { inScope, scopeKey, type RunScope } from './run-scope'
import { withRun, withStep } from './run-merge'

type StepEvent = Extract<TaskWorkEvent, { action: 'step' }>

/**
 * A ticket's runs, oldest first: the database's, with each move and step the
 * socket reports folded in as it comes. A step for a run not held yet is kept
 * until that run's own event arrives, and put back on whenever a fresher copy
 * of its run replaces the one it was added to.
 */
export class LiveRunsFold {
  private runs: TaskRun[]
  private readonly stepsByRun = new Map<string, WorkStep[]>()

  constructor(dbRuns: readonly TaskRun[]) {
    this.runs = [...dbRuns].sort((a, b) => a.created_at.localeCompare(b.created_at))
  }

  get current(): TaskRun[] {
    return this.runs
  }

  apply(data: TaskWorkEvent): void {
    if (data.action === 'moved') {
      this.runs = withRun(this.runs, data.run)
      this.restoreSteps(data.run.id)
    } else if (data.action === 'step') {
      this.keepStep(data)
      this.runs = withStep(this.runs, data.run_id, data) ?? this.runs
    }
  }

  private keepStep(data: StepEvent): void {
    const step: WorkStep = {
      seq: data.seq,
      line: data.line,
      kind: data.kind ?? 'step',
      at: data.at ?? null,
      ref: data.ref ?? '',
    }
    this.stepsByRun.set(data.run_id, mergeSteps(this.stepsByRun.get(data.run_id) ?? [], [step]))
  }

  private restoreSteps(runId: string): void {
    const steps = this.stepsByRun.get(runId)
    if (!steps) return
    this.runs = this.runs.map((run) =>
      run.id === runId ? { ...run, steps: mergeSteps(asSteps(run.steps), steps) } : run,
    )
  }
}

/**
 * Follows a ticket's socket buffer across renders, folding in only the
 * messages that arrived since the last read. A new database read, another
 * ticket, or a buffer that no longer holds the last message read starts the
 * fold again from the start.
 */
export class LiveRunsTracker {
  private fold: LiveRunsFold | null = null
  private dbRuns: readonly TaskRun[] | null = null
  private scope = ''
  private last: ChannelMessage<TaskWorkEvent> | null = null

  read(messages: readonly ChannelMessage<TaskWorkEvent>[], scope: RunScope, dbRuns: readonly TaskRun[]): TaskRun[] {
    let from = this.last ? messages.lastIndexOf(this.last) + 1 : 0
    if (!this.fold || dbRuns !== this.dbRuns || scopeKey(scope) !== this.scope || (this.last && from === 0)) {
      this.fold = new LiveRunsFold(dbRuns)
      this.dbRuns = dbRuns
      this.scope = scopeKey(scope)
      from = 0
    }
    for (const message of messages.slice(from)) {
      if (inScope(message.data, scope)) this.fold.apply(message.data)
    }
    this.last = messages[messages.length - 1] ?? this.last
    return this.fold.current
  }
}

/** The runs from the whole buffer at once. */
export function liveRuns(
  messages: readonly ChannelMessage<TaskWorkEvent>[],
  scope: RunScope,
  dbRuns: readonly TaskRun[],
): TaskRun[] {
  return new LiveRunsTracker().read(messages, scope, dbRuns)
}
