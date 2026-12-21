import type { WorkStepKind } from '@blacksmith/common'
import type {
  BranchSync,
  MachineReading,
  PrStatus,
  SandboxMachines,
  ServerCommand,
  AgentProposal,
  TaskMessage,
  TaskPrFile,
  TaskRun,
} from '@blacksmith/api'
import type { MyTasksLiveEvent, TicketLiveEvent } from '@blacksmith/common/live'
import type { RawRunsSnapshot } from '@blacksmith/common/queries/tasks'

/** Whose run an event is about: a ticket's (`task_id`), or a project session's (`session_id`, with no ticket). */
/** Whose chat a live event is about: a ticket's, or a project session's. */
export type ChatIds = { task_id: string; session_id?: never } | { session_id: string; task_id?: never }

export interface RunOwnerIds {
  task_id: string | null
  session_id?: string
}

/** The `data` of an `EventType.TaskWork` message on a project's channel. */
export type TaskWorkEvent =
  /** A run changed state or phase. `run` is the whole run, as the API returns it. */
  | ({ action: 'moved'; run: TaskRun } & RunOwnerIds)
  /** One thing a run just did. */
  | ({
      action: 'step'
      run_id: string
      line: string
      seq: number
      kind?: WorkStepKind
      at?: string | null
      ref?: string
    } & RunOwnerIds)
  /** The developer said something, or it reached the teammate's session. */
  | ({ action: 'message'; message: TaskMessage } & RunOwnerIds)

/** How a save from the studio went. */
export type FileSaveOutcome = 'saved' | 'changed' | 'gone' | 'refused' | 'failed' | 'no_machine'

/** The `data` of an `EventType.TaskLive` message on a project's channel. */
export type TaskLiveEvent =
  /** A ticket, or a sprint's tickets, after one changed. */
  | TicketLiveEvent
  /** Who is working on the project, whole, after a run or its sandbox changed. */
  | ({ action: 'working' } & RawRunsSnapshot)
  /** A ticket's or a chat's pull request and its CI checks, whole, after a push or a check moved. */
  | ({ action: 'pull_request'; pull_request: PrStatus } & ChatIds)
  /** Where the ticket's or the chat's machine stands against its branch on GitHub, read in the machine after a turn or
   *  a sync. */
  | ({ action: 'branch_sync'; sync: BranchSync } & ChatIds)
  /** The ticket's or the chat's sandbox's tree was read again: its files and change. Read them again to see it. */
  | ({ action: 'machine_code' } & ChatIds)
  /** A Studio app the chat works on was saved from its sandbox. Read the app's files again to see it. */
  | ({ action: 'app_saved'; app_id: string } & ChatIds)
  /** The Studio apps a chat works on changed: one added, by hand or by the agent, or one taken off. */
  | ({ action: 'apps_changed' } & ChatIds)
  /** The chat's agent opened a Studio app, by its id: its tab opens beside the chat. */
  /** `route`, where given, is the page of the app to open its tab on. */
  | ({ action: 'open_app'; app: string; route?: string } & ChatIds)
  /** How a file saved from the studio went: written into the machine, with the file's new sha256, or not and why.
   *  `changed` names the copy the machine has now, which moved on since the file was opened, by its sha256: the file's
   *  next read has it, for the person to choose between. */
  | ({
      action: 'file_saved'
      save_id: string
      path: string
      outcome: FileSaveOutcome
      sha: string
      theirs_sha: string
    } & ChatIds)
  /** Someone started a chat on the ticket. Read its chats again to see who. */
  | { action: 'chats'; task_id: string }
  /** The ticket's or the chat's QA checklist changed. Read it again to see how. */
  | ({ action: 'qa' } & ChatIds)
  /** The ticket's or the chat's design review changed: a verdict, or a note written, moved or drawn on. Read it
   *  again. */
  | ({ action: 'design_review' } & ChatIds)
  | ({ action: 'code_review' } & ChatIds)
  /** On your own channel: your open tickets on a project, the count and the first page. */
  | MyTasksLiveEvent

/** The `data` of an `EventType.TaskTyping` message: the paragraph a run's agent
 *  is writing, whole so far, or '' once it is finished and said as a step. */
export interface TaskTypingEvent extends RunOwnerIds {
  action: 'typing'
  run_id: string
  text: string
}

/** The `data` of an `EventType.TaskOutput` message: what one step of a run produced. */
export type TaskOutputEvent =
  /** A command's output as it stands, only its end (the last 16k characters): `whole` once it has
   *  finished, when all that was kept of it (more than is sent here) can be read from the server. */
  | { action: 'output'; run_id: string; task_id: string; ref: string; text: string; whole: boolean }
  /** The file an edit left, read back from its sandbox the moment the edit landed. */
  | { action: 'file'; run_id: string; task_id: string; ref: string; change: TaskPrFile }

/** The `data` of an `EventType.Sandbox` message: a ticket's or a project session's sandboxes, whole, after one of them changed. */
export type SandboxEvent = { action: 'machines' } & SandboxMachines

/** The `data` of an `EventType.SandboxReading` message: a working sandbox's CPU and memory, every few seconds. */
export interface SandboxReadingEvent extends RunOwnerIds {
  action: 'reading'
  sandbox_id: string
  reading: MachineReading
}

/** The `data` of an `EventType.ServerCommand` message: a command as its card shows it, after it was asked for, answered
 *  or ended. */
export type ServerCommandEvent = { action: 'changed'; command: ServerCommand } & ChatIds
export type AgentProposalEvent = { action: 'changed'; proposal: AgentProposal } & ChatIds
