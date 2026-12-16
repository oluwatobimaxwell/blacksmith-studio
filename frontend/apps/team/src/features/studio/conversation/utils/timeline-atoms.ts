import { LIVE_RUN_STATES } from './live-run-states'
import type { AgentProposal, TaskMessage, TaskRun } from '@blacksmith/api'
import type { WorkStep } from '@blacksmith/common'
import { asSteps } from '@/api/ws-v2'

/** The smallest things the conversation is made of, before they are grouped. */
export type TimelineAtom =
  | { type: 'start'; run: TaskRun }
  | { type: 'step'; run: TaskRun; step: WorkStep }
  | { type: 'end'; run: TaskRun }
  | { type: 'message'; message: TaskMessage }
  | { type: 'proposal'; run: TaskRun; proposal: Pick<AgentProposal, 'id' | 'created_at'> }

interface Input {
  /** Oldest first. */
  runs: readonly TaskRun[]
  messages: readonly TaskMessage[]
  /** The changes the agent proposed, each where its turn was when it proposed them; one outside a turn is left out. */
  proposals?: readonly Pick<AgentProposal, 'id' | 'run_id' | 'created_at'>[]
}

const time = (iso: string) => Date.parse(iso)

/**
 * Every run's start, steps and end, every message, and every change proposed in a run, in the order they
 * happened. A step kept before steps were timed happens when its run began;
 * ties keep the order they were read in, which is each run's own. What an
 * agent is typing is not here: it goes on last, in `withLiveTyping`.
 */
export function timelineAtoms({ runs, messages, proposals = [] }: Input): TimelineAtom[] {
  const timed: { at: number; order: number; atom: TimelineAtom }[] = []
  const add = (at: number, atom: TimelineAtom) => timed.push({ at, order: timed.length, atom })

  for (const run of runs) {
    const began = time(run.started_at ?? run.created_at)
    add(time(run.created_at), { type: 'start', run })
    for (const step of asSteps(run.steps).sort((a, b) => a.seq - b.seq)) {
      add(step.at ? time(step.at) : began, { type: 'step', run, step })
    }
    if (!LIVE_RUN_STATES.includes(run.state)) add(run.ended_at ? time(run.ended_at) : began, { type: 'end', run })
  }
  for (const message of messages) add(time(message.created_at), { type: 'message', message })
  const byId = new Map(runs.map((run) => [run.id, run]))
  for (const proposal of proposals) {
    const run = proposal.run_id ? byId.get(proposal.run_id) : undefined
    if (run) add(time(proposal.created_at), { type: 'proposal', run, proposal })
  }

  return timed.sort((a, b) => a.at - b.at || a.order - b.order).map((entry) => entry.atom)
}
