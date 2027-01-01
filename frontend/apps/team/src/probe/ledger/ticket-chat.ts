import type {
  AgentSlugEnum,
  CodeNote,
  DesignReviewState,
  PrCheck,
  PrStatus,
  QaChecklist,
  SandboxMachines,
  TaskChatState,
  TaskMessage,
  TaskPrFile,
  TaskPush,
  TaskReviewRound,
  TaskRun,
} from '@blacksmith/api'
import { personBrief, type PersonKey } from './people'

/** One step of a turn, as the backend writes it: a tool's line, something said, or a question as JSON. */
export interface StepSpec {
  line: string
  kind?:
    'step' | 'said' | 'ask' | 'permit' | 'connector' | 'preview' | 'artefact' | 'security' | 'app' | 'answer' | 'todo'
  /** The tool call a command's output is kept under. */
  ref?: string
}

/** One turn: what the owner asked, and what the teammate did about it. */
export interface TurnSpec {
  /** Empty for a run started from a button rather than a message. */
  asked: string
  /** When it was asked, HH:MM on the shot's morning. */
  at: string
  state: TaskRun['state']
  steps: StepSpec[]
  /** The files its push changed, for a turn that pushed. */
  pushed?: string[]
  /** A turn, unless it is the QA engineer writing test cases. */
  kind?: TaskRun['kind']
  /** Who did it, when not the ticket's teammate. */
  agent?: AgentSlugEnum
  /** What the run said of how it ended, such as why it stopped. */
  ended?: string
  /** The turn before it that it carries on, by its place in the chat, after that one's session stopped responding. */
  continues?: number
}

export interface TicketChatSpec {
  taskId: string
  owner: PersonKey
  teammate: AgentSlugEnum
  branch: string
  turns: TurnSpec[]
  /** What each command wrote, by its tool call. */
  outputs?: Record<string, string>
  /** Every file changed on the branch. */
  files?: TaskPrFile[]
  /** Comments people left on the branch's lines. */
  codeNotes?: CodeNote[]
  /** The reviewer's rounds on the pull request, newest first. */
  reviews?: TaskReviewRound[]
  /** The test cases written for it, and how each was marked. */
  qa?: QaChecklist
  /** Its open pull request, and how each CI check came out. */
  pr?: { number: number; checks: [name: string, result: PrCheck['result']][] }
  /** Its design review: the notes left on its pages, and whether it was approved. */
  design?: DesignReviewState
  /** Others' chats on the same ticket, earlier or alongside. */
  others?: OtherChatSpec[]
}

/** Someone else's chat on the ticket, as the list of who is on it shows it. */
export interface OtherChatSpec {
  owner: PersonKey
  /** ISO 8601. */
  startedAt: string
  lastActiveAt: string
  isWorking?: boolean
}

/** A ticket's chat whole, as each endpoint of it answers. */
export interface TicketChat {
  state: TaskChatState
  messages: TaskMessage[]
  runs: TaskRun[]
  outputs: Record<string, string>
  machines: SandboxMachines
  /** The branch's changed files, or one push's when given its id. */
  files: (push: string | null) => TaskPrFile[]
  pushes: TaskPush[]
  codeNotes: CodeNote[]
  reviews: TaskReviewRound[]
  qa: QaChecklist | null
  pr: PrStatus | null
  design: DesignReviewState | null
}

const MORNING = '2026-12-02'
const at = (time: string, minutesLater = 0) => {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const total = hours * 60 + minutes + minutesLater
  return `${MORNING}T${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}:00Z`
}

const secondsBefore = (iso: string, seconds: number) => new Date(Date.parse(iso) - seconds * 1000).toISOString()

function turnRun(spec: TicketChatSpec, turn: TurnSpec, index: number): TaskRun {
  const isLive = turn.state === 'running' || turn.state === 'queued'
  return {
    id: `run-${spec.taskId}-${index + 1}`,
    chat: `chat-${spec.taskId}`,
    kind: turn.kind ?? 'turn',
    state: turn.state,
    phase: isLive ? 'writing' : 'ready',
    agent_slug: turn.agent ?? spec.teammate,
    conversation: null,
    branch: spec.branch,
    commit_sha: isLive ? '' : 'a41c9e2',
    pr_number: turn.kind === 'pull_request' ? (spec.pr?.number ?? null) : null,
    message:
      turn.ended ?? (turn.kind === 'pull_request' ? `Opened pull request #${spec.pr?.number ?? ''}` : turn.asked),
    summary: '',
    blocked_action: '',
    started_at: at(turn.at),
    ended_at: isLive ? null : at(turn.at, turn.steps.length),
    end_asked_at: null,
    stop_reason: '' as TaskRun['stop_reason'],
    continues: turn.continues === undefined ? null : `run-${spec.taskId}-${turn.continues + 1}`,
    created_at: at(turn.at),
    steps: turn.steps.map((step, seq) => ({
      seq: seq + 1,
      at: at(turn.at, Math.min(seq + 1, 13)),
      ref: '',
      kind: 'step',
      ...step,
    })),
    connectors: [],
    stage_part: '',
  }
}

function turnMessage(spec: TicketChatSpec, turn: TurnSpec, index: number): TaskMessage {
  return {
    id: `msg-${spec.taskId}-${index + 1}`,
    body: turn.asked,
    attachments: [],
    author: personBrief(spec.owner),
    run: `run-${spec.taskId}-${index + 1}`,
    // Just before the run it starts, so the chat draws the message first.
    delivered_at: secondsBefore(at(turn.at), 30),
    created_at: secondsBefore(at(turn.at), 30),
    flow: null,
  }
}

/** The machine the teammate works on, busy while a turn runs. */
function machines(spec: TicketChatSpec, isWorking: boolean, first: string, now: string): SandboxMachines {
  return {
    task_id: spec.taskId,
    session_id: null,
    at: now,
    machines: [
      {
        id: `machine-${spec.taskId}`,
        name: spec.branch,
        state: 'ready',
        busy_with: isWorking ? 'implement' : null,
        message: '',
        os_name: 'Debian GNU/Linux 12',
        kernel: '6.1.0',
        arch: 'x86_64',
        created_at: first,
        ready_at: first,
        ended_at: null,
        reading: {
          at: now,
          cpu_percent: isWorking ? 64 : 3,
          cpus: 4,
          memory_bytes: 1_610_612_736,
          memory_limit_bytes: 8_589_934_592,
          network_in_bytes: 48_234_496,
          network_out_bytes: 2_097_152,
          processes: isWorking ? 23 : 6,
        },
      },
    ],
  }
}

function prStatus(pr: NonNullable<TicketChatSpec['pr']>): PrStatus {
  return {
    pr_number: pr.number,
    status: 'open',
    mergeable_state: pr.checks.some(([, result]) => result === 'failed') ? 'unstable' : 'clean',
    head_sha: 'b71d0e4',
    base_ref: 'main',
    checks: pr.checks.map(([name, result], index) => ({
      name,
      result,
      url: `https://github.com/ledger-team/ledger/actions/runs/${7140 + index}`,
      started_at: at('09:20'),
      completed_at: result === 'running' ? null : at('09:20', 2 + index),
    })),
    checked_at: at('09:29'),
  }
}

/** A ticket's chat from the turns in it, owned by the person it is assigned to. */
export function buildTicketChat(spec: TicketChatSpec): TicketChat {
  const runs = spec.turns.map((turn, index) => turnRun(spec, turn, index))
  const first = runs[0]?.created_at ?? at('09:00')
  const last = runs[runs.length - 1]
  const isWorking = runs.some((run) => run.state === 'running')
  const lastActive = last?.ended_at ?? at('09:29')
  const chatId = `chat-${spec.taskId}`
  const pushes = spec.turns.flatMap((turn, index) =>
    turn.pushed
      ? [
          {
            id: `push-${spec.taskId}-${index + 1}`,
            paths: turn.pushed,
            at: at(turn.at, turn.steps.length),
            asked: turn.asked,
          },
        ]
      : [],
  )
  const files = spec.files ?? []
  return {
    state: {
      chat_id: chatId,
      owner: personBrief(spec.owner),
      mine: true,
      can_write: true,
      can_start: true,
      chats: [
        {
          id: chatId,
          owner: personBrief(spec.owner),
          started_at: first,
          last_active_at: lastActive,
          is_working: isWorking,
          is_current: true,
        },
        ...(spec.others ?? []).map((other) => ({
          id: `chat-${spec.taskId}-${other.owner}`,
          owner: personBrief(other.owner),
          started_at: other.startedAt,
          last_active_at: other.lastActiveAt,
          is_working: other.isWorking ?? false,
          is_current: false,
        })),
      ],
    },
    messages: spec.turns.flatMap((turn, index) => (turn.asked ? [turnMessage(spec, turn, index)] : [])),
    runs,
    outputs: spec.outputs ?? {},
    machines: machines(spec, isWorking, first, at('09:29')),
    files: (push) => {
      const pushed = pushes.find((each) => each.id === push)
      return pushed ? files.filter((file) => pushed.paths.includes(file.path)) : files
    },
    codeNotes: spec.codeNotes ?? [],
    reviews: spec.reviews ?? [],
    qa: spec.qa ?? null,
    pr: spec.pr ? prStatus(spec.pr) : null,
    design: spec.design ?? null,
    pushes: pushes.map((push, index) => ({
      id: push.id,
      commit_sha: `c0ffee${index + 1}`,
      before_sha: `c0ffee${index}`,
      pushed_at: push.at,
      asked: push.asked,
    })),
  }
}

/** A chat's runs with its session kept open after them: the teammate ready for the next message, not ended. */
export function waitingRuns(runs: TaskRun[]): TaskRun[] {
  return runs.map((each) => ({ ...each, state: 'running', phase: 'ready', ended_at: null }))
}
