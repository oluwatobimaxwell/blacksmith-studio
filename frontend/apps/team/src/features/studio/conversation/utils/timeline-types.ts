import type { FlowAsked, FlowTicketMove, TaskRun } from '@blacksmith/api'
import type {
  TodoTask,
  AppStepTool,
  ArtifactStep,
  AskedQuestion,
  ConnectorCall,
  FlowStep,
  TestingStep,
  PresentedPlan,
  PreviewStep,
  QuestionAnswer,
  SecurityStep,
  ServerCommandAsk,
} from '@blacksmith/common'
import type { ContentBlock, ConversationMessage } from '@blacksmith/ui-kit'
import type { StepKind, StepTarget } from '@/shared/components/activity-log'
import type { OutgoingMessage } from './outgoing-message'
import type { SentMessage } from './sent-message'
import type { TurnSpeaker, TurnStatus } from './turn-state'

/** One thing the teammate did, read off its line. */
export interface ToolStep {
  id: string
  runId: string
  seq: number
  line: string
  kind: StepKind
  action: string
  target: StepTarget | null
  at: string | null
  /** The tool call it was, which a command's or a connector's output is kept under. Empty for anything else. */
  ref: string
  /** For a call to one of the workspace's connectors: which, and what it was about. */
  connector?: ConnectorCall
  /** For findings the agent muted or wrote a fix ticket for: which, and what it did. */
  security?: SecurityStep
}

/** A stretch of the teammate's tool calls, drawn as lines. */
export interface WorkBlock {
  type: 'work'
  id: string
  steps: ToolStep[]
}

/** A call that made one of the chat's Studio apps, opened its tab or offered Publish: what it answered is kept under
 *  `ref`. */
export interface AppCall {
  tool: Exclude<AppStepTool, 'work'>
  ref: string
}

/**
 * A turn is what the teammate said, and between those, the work it did:
 * every read, search, command and change. It ends on the pull request it
 * opened, the test cases the QA engineer wrote, or on how it stopped short.
 */
export type TurnBlock =
  | { type: 'prose'; id: string; text: string; isTyping: boolean }
  | { type: 'interrupted'; id: string }
  | WorkBlock
  | { type: 'pull-request'; id: string; run: TaskRun }
  /** How a run ended short; `isCarriedOn` when a later run picked it up, so the request goes on. */
  | { type: 'outcome'; id: string; run: TaskRun; isCarriedOn: boolean }
  /** The test cases the QA engineer wrote, for the developer to run. */
  | { type: 'qa-checklist'; id: string; run: TaskRun }
  /** Questions the teammate asked the developer in one call, which its reply waits on; `ref` is the call. */
  | { type: 'question'; id: string; ref: string; question: AskedQuestion }
  /** A plan the teammate presented after planning under `/plan`, which its reply waits on; `ref` is the call. */
  | { type: 'plan'; id: string; ref: string; plan: PresentedPlan }
  /** The reply started planning under `/plan` (`isOn`), or stopped: drawn as the marker by the composer, not here. */
  | { type: 'planning'; id: string; isOn: boolean }
  /** What the developer might send next, predicted after the reply: offered in the composer, not drawn here. */
  | { type: 'suggestion'; id: string; text: string }
  /** The developer's answer to a call's questions or decision on its plan, drawn on that call's card. */
  | { type: 'answer'; id: string; answer: QuestionAnswer }
  /** A command the teammate asked to run on the project's server, for the developer to allow or decline. */
  | { type: 'server-command'; id: string; ask: ServerCommandAsk }
  /** A step of getting the work showing in Previews: its tool call, kept under `ref` with what it answered. */
  | { type: 'preview'; id: string; runId: string; ref: string; at: string | null; step: PreviewStep }
  /** An artifact the agent wrote or changed: its tool call, kept under `ref` with what it answered. */
  | {
      type: 'artifact'
      id: string
      runId: string
      ref: string
      step: ArtifactStep
      /** What the call answered when its chat carries it with the call, as a plain chat does: null until it has.
       *  Left out when the answer is kept by the chat's session. */
      answer?: string | null
    }
  /** A Flow ticket's intent or spec written, or the ticket moved: its tool call, kept under `ref` with what it
   *  answered. */
  | { type: 'flow'; id: string; runId: string; ref: string; step: FlowStep }
  /** Test cases written, the preview tried or a case marked: its tool call, kept under `ref` with what it answered. */
  | { type: 'testing'; id: string; runId: string; ref: string; step: TestingStep }
  /** The agent's task list for the turn, drawn where it first wrote it, as it stands after its latest change. */
  /** The agent's task list as it last stood; `list` counts the lists a session made, a new one once all were done. */
  | { type: 'todo'; id: string; list: number; tasks: TodoTask[] }
  /** GitHub refused the developer's access: the card to reconnect it, where the teammate asked. */
  | { type: 'github'; id: string }
  /** Work on one of the chat's Studio apps, drawn as the app's card: making it, opening its tab, and the steps in its
   *  folder. One per app in a turn, moved on to where its work last was. */
  | { type: 'app'; id: string; runId: string; key: string; name: string; calls: AppCall[]; work: WorkBlock }
  /** A skill the agent took up, by its name; the latest test-cases one draws how the chat's test cases stand after it. */
  | { type: 'skill'; id: string; name: string; drawsCases?: boolean }
  /** Changes to the project's environments the agent proposed, where in the turn it proposed them; the card reads the
   *  proposal itself, by id, so its being confirmed redraws the card alone. */
  | { type: 'proposal'; id: string; proposalId: string }
  /** A tool call a plain chat draws as its own card, such as its offer of the studio or the tasks it added: the call,
   *  and the message it is on, which carries what it came to. */
  | { type: 'card'; id: string; call: Extract<ContentBlock, { type: 'tool_use' }>; message: ConversationMessage }

export interface TurnItem {
  type: 'turn'
  id: string
  /** What the turn is part of in its source, such as a code chat's run: parts with the same one are one turn. */
  sourceId: string
  speaker: TurnSpeaker
  status: TurnStatus
  /** Its session is open, so its questions and steps can still be acted on. */
  isLive: boolean
  /** When its first step happened, or when its run began for steps that were not timed. */
  at: string
  blocks: TurnBlock[]
  /** On Flow, the stage part its run plays, such as `tester`; '' for the chat's own agent, absent where runs say none. */
  stagePart?: string
  /** The last part of its run. A message sent in the middle of a turn splits
   *  it into parts; only the last is where the turn is now. */
  isLatest: boolean
}

/** A stage agent's part, worked in a session of its own beside the chat's agent: what Flow asked it, and its turns,
 *  drawn as one card whose transcript opens in the panel. */
export interface SubAgentItem {
  type: 'sub-agent'
  id: string
  flow: FlowAsked
  /** The brief Flow sent it. */
  brief: string
  /** When Flow asked it. */
  at: string
  /** The run that read the brief; null until one has. */
  runId: string | null
  turns: TurnItem[]
}

export type TimelineItem =
  | TurnItem
  | SubAgentItem
  | {
      type: 'message'
      id: string
      message: SentMessage
      /** Sent, and not yet read by the teammate's session. */
      isWaiting: boolean
    }
  /** Sent by the developer and not yet shown back by the server. */
  | { type: 'pending'; id: string; pending: OutgoingMessage }
  /** On Flow: a ticket of the chat moved to a stage, with the stage actions it set off, where it happened. */
  | { type: 'flow-move'; id: string; move: FlowTicketMove }

/** A testing tool call in a turn. */
export type TestingBlock = Extract<TurnBlock, { type: 'testing' }>
