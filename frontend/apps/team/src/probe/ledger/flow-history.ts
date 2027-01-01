import type { FlowActionRun, FlowDraft, FlowTicketMove, TaskStatusEnum } from '@blacksmith/api'

interface Step {
  to: TaskStatusEnum
  at: string
  /** Who moved it; nobody when Flow did. */
  by?: string
  /** What the stage did once the ticket was in it, each with what it found to say. */
  did?: { summary: string; message?: string; isRunning?: boolean }[]
}

/** One ticket's way through Flow, a move per stage, each with what its stage set off. */
function movesOf(number: number, steps: Step[]): FlowTicketMove[] {
  const taskId = `t-${number}`
  return steps.map(({ to, at, by = '', did = [] }, index) => {
    const from = steps[index - 1]?.to ?? 'backlog'
    return {
      id: `move-${number}-${to}`,
      task_id: taskId,
      task_code: `LDG-${number}`,
      from_status: from,
      to_status: to,
      at,
      by_name: by,
      stopped: '',
      runs: did.map(({ summary, message = '', isRunning = false }, place): FlowActionRun => ({
        id: `run-${number}-${to}-${place}`,
        task_id: taskId,
        stage: to,
        moment: 'entered',
        from_status: from,
        to_status: to,
        action: summary,
        kind: 'agent',
        summary,
        status: isRunning ? 'running' : 'done',
        chat_id: null,
        created_at: at,
        started_at: at,
        finished_at: isRunning ? null : at,
        message,
      })),
    }
  })
}

const PLANNED = (day: string): Step[] => [
  {
    to: 'plan',
    at: `${day}T09:00:00Z`,
    did: [
      { summary: 'Draft the intent for the owner to approve.' },
      { summary: 'Review the intent in place of the owner.' },
    ],
  },
  {
    to: 'specs',
    at: `${day}T09:20:00Z`,
    did: [
      { summary: 'Draft the spec from the approved intent.' },
      { summary: 'Review the spec in place of the owner.' },
    ],
  },
]

/** What moved Ledger's tickets through Flow, oldest first for each. */
export const LEDGER_FLOW_MOVES: FlowTicketMove[] = [
  ...movesOf(104, PLANNED('2026-12-02')),
  ...movesOf(105, [
    ...PLANNED('2026-11-30'),
    {
      to: 'build',
      at: '2026-11-30T10:00:00Z',
      did: [{ summary: "Start the AI teammate on the ticket's branch." }],
    },
    {
      to: 'review',
      at: '2026-12-01T10:10:00Z',
      did: [{ summary: 'Queue the AI code review of the pull request.' }],
    },
    {
      to: 'test',
      at: '2026-12-01T12:00:00Z',
      did: [{ summary: "Run the ticket's test cases on its preview.", isRunning: true }],
    },
  ]),
]

/** The intent and the spec Flow wrote for the tickets past Plan, by ticket. */
export const LEDGER_FLOW_DRAFTS: Record<string, FlowDraft[]> = {
  't-104': [
    {
      part: 'intent',
      stage: 'plan',
      text: 'Some clients have agreed late fees and most have not. Let the team set a fee per client, off by default, so an overdue invoice adds it only where the client signed up to it.\n\nDone when:\n\n- A client has a late fee: none, a fixed amount or a percentage.\n- An overdue invoice shows the fee as its own line.\n- Nothing changes for clients without one.',
      approved_at: '2026-12-02T09:18:00Z',
      approved_by_name: 'Reviewer',
    },
    {
      part: 'spec',
      stage: 'specs',
      text: '**Data.** `Client` gains `late_fee_kind` and `late_fee_value`, both empty for every client today.\n\n**Behaviour.** The nightly task that marks invoices overdue adds one fee line, once. Paying the invoice in part does not add another.\n\n**Out of scope.** Interest that grows by the day.',
      approved_at: null,
      approved_by_name: '',
    },
  ],
  't-105': [
    {
      part: 'intent',
      stage: 'plan',
      text: "An invoice's PDF should look like the client's own paperwork, with their logo at the top in its own shape.",
      approved_at: '2026-11-30T09:15:00Z',
      approved_by_name: 'Reviewer',
    },
    {
      part: 'spec',
      stage: 'specs',
      text: 'The header fits the logo inside 240 by 80, never stretched, and shows the company name when there is none.',
      approved_at: '2026-11-30T09:50:00Z',
      approved_by_name: 'Reviewer',
    },
  ],
}
