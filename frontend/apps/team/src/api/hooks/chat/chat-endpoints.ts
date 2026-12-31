import {
  projectSessionsBranchSearchRetrieve,
  projectSessionsBranchSearchRetrieveQueryKey,
  projectSessionsHistoryRetrieve,
  projectSessionsHistoryRetrieveQueryKey,
  projectSessionsInterruptCreate,
  projectSessionsMessagesCreate,
  projectSessionsMessagesList,
  projectSessionsMessagesListQueryKey,
  projectSessionsPrFilesList,
  projectSessionsPrFilesListQueryKey,
  projectSessionsRetryCreate,
  projectSessionsRunsFileRetrieve,
  projectSessionsRunsFileRetrieveQueryKey,
  projectSessionsRunsOutputRetrieve,
  projectSessionsRunsOutputRetrieveQueryKey,
  projectSessionsSandboxesRetrieve,
  projectSessionsSandboxesRetrieveQueryKey,
  projectSessionsSandboxRebuildCreate,
  projectSessionsStopCreate,
  projectSessionsUsageRetrieve,
  projectSessionsUsageRetrieveQueryKey,
  tasksBranchSearchRetrieve,
  tasksBranchSearchRetrieveQueryKey,
  tasksHistoryRetrieve,
  tasksHistoryRetrieveQueryKey,
  tasksMessagesCreate,
  tasksMessagesList,
  tasksMessagesListQueryKey,
  tasksRunInterruptCreate,
  tasksRunRetryCreate,
  tasksRunsFileRetrieve,
  tasksRunsFileRetrieveQueryKey,
  tasksRunsOutputRetrieve,
  tasksRunsOutputRetrieveQueryKey,
  tasksPrFilesList,
  tasksPrFilesListQueryKey,
  tasksRunStopCreate,
  tasksSandboxesRetrieve,
  tasksSandboxesRetrieveQueryKey,
  tasksSandboxRebuildCreate,
  tasksUsageRetrieve,
  tasksUsageRetrieveQueryKey,
  type ChatHistory,
  type TaskMessage,
  type TaskPrFile,
  type CodebaseSearch,
  type SandboxMachines,
  type SandboxRebuild,
  type TaskRun,
  type TaskUsage,
} from '@blacksmith/api'
import type { ChatView } from '@blacksmith/common/chat-view'
import {
  projectSessionsHistoryKeyPrefix,
  projectSessionsMineKeyPrefix,
  projectSessionsWithKeyPrefix,
} from '../project-sessions/session-keys'
import { taskHistoryQueryKeyPrefix, taskMessagesQueryKeyPrefix } from '../tasks/run-keys'
import type { ChatTarget } from './chat-target'

export interface ChatMessageBody {
  body: string
  upload_ids: string[]
  design_note_ids: string[]
  /** The page a project session's message is sent from. */
  view?: ChatView
}

export interface RunOutput {
  output: string
}

/** A step's file read: the file, null when none was kept, or `undefined` with the error. */
interface FileRead {
  data?: TaskPrFile | null
  status?: number
  error?: unknown
}

type Step = { run_id: string; ref: string }

/** Which page of a chat's history: how many turns, read back from where the newer page starts. */
export interface HistoryPage {
  turns: number
  upto?: string
}

/** A search of the chat's code. */
export interface CodeQuery {
  q: string
  match_case: boolean
  regex: boolean
}

/** Every call a chat makes, to its ticket's endpoints or its session's: the one place that chooses. */
export interface ChatEndpoints {
  messagesKey: readonly unknown[]
  messages: (signal?: AbortSignal) => Promise<TaskMessage[]>
  /** Its turns and what was said among them, a page at a time: `turns` of them read back from `upto`, the newest
   *  page without it. */
  historyKey: readonly unknown[]
  history: (page: HistoryPage, signal?: AbortSignal) => Promise<ChatHistory>
  usageKey: readonly unknown[]
  usage: (signal?: AbortSignal) => Promise<TaskUsage>
  outputKey: (step: Step) => readonly unknown[]
  output: (step: Step, signal?: AbortSignal) => Promise<RunOutput>
  fileKey: (step: Step) => readonly unknown[]
  file: (step: Step, signal?: AbortSignal) => Promise<FileRead>
  post: (body: ChatMessageBody) => Promise<TaskMessage>
  interrupt: () => Promise<TaskRun>
  stop: () => Promise<TaskRun>
  retry: () => Promise<TaskRun>
  sandboxesKey: readonly unknown[]
  sandboxes: (signal?: AbortSignal) => Promise<SandboxMachines>
  rebuildSandbox: () => Promise<SandboxRebuild>
  /** What the chat's branch changed, file by file: from its sandbox while one runs, or one push's. */
  changesKey: (push: string | null) => readonly unknown[]
  changes: (push: string | null, signal?: AbortSignal) => Promise<TaskPrFile[]>
  searchKey: (query: CodeQuery) => readonly unknown[]
  search: (query: CodeQuery, signal?: AbortSignal) => Promise<CodebaseSearch>
  /** What to read again after something is sent or a run is told to stop. */
  invalidates: unknown[][]
}

const sure = { throwOnError: true } as const

export function chatEndpoints(target: ChatTarget): ChatEndpoints {
  if (target.kind === 'task') {
    const path = { id: target.taskId }
    return {
      messagesKey: tasksMessagesListQueryKey({ path }),
      messages: async (signal) => (await tasksMessagesList({ path, signal, ...sure })).data,
      historyKey: tasksHistoryRetrieveQueryKey({ path }),
      history: async (query, signal) => (await tasksHistoryRetrieve({ path, query, signal, ...sure })).data,
      usageKey: tasksUsageRetrieveQueryKey({ path }),
      usage: async (signal) => (await tasksUsageRetrieve({ path, signal, ...sure })).data,
      outputKey: (step) => tasksRunsOutputRetrieveQueryKey({ path: { ...path, ...step } }),
      output: async (step, signal) =>
        (await tasksRunsOutputRetrieve({ path: { ...path, ...step }, signal, ...sure })).data,
      fileKey: (step) => tasksRunsFileRetrieveQueryKey({ path: { ...path, ...step } }),
      file: async (step, signal) => {
        const { data, response, error } = await tasksRunsFileRetrieve({ path: { ...path, ...step }, signal })
        return { data, status: response?.status, error }
      },
      post: async (body) => (await tasksMessagesCreate({ path, body, ...sure })).data,
      interrupt: async () => (await tasksRunInterruptCreate({ path, ...sure })).data,
      stop: async () => (await tasksRunStopCreate({ path, ...sure })).data,
      retry: async () => (await tasksRunRetryCreate({ path, ...sure })).data,
      sandboxesKey: tasksSandboxesRetrieveQueryKey({ path }),
      sandboxes: async (signal) => (await tasksSandboxesRetrieve({ path, signal, ...sure })).data,
      rebuildSandbox: async () => (await tasksSandboxRebuildCreate({ path, ...sure })).data,
      changesKey: (push) => tasksPrFilesListQueryKey({ path, query: push ? { push } : { machine: true } }),
      changes: async (push, signal) =>
        (await tasksPrFilesList({ path, query: push ? { push } : { machine: true }, signal, ...sure })).data,
      searchKey: (query) => tasksBranchSearchRetrieveQueryKey({ path, query }),
      search: async (query, signal) => (await tasksBranchSearchRetrieve({ path, query, signal, ...sure })).data,
      invalidates: [taskMessagesQueryKeyPrefix(), taskHistoryQueryKeyPrefix()],
    }
  }
  const path = { id: target.sessionId }
  return {
    messagesKey: projectSessionsMessagesListQueryKey({ path }),
    messages: async (signal) => (await projectSessionsMessagesList({ path, signal, ...sure })).data,
    historyKey: projectSessionsHistoryRetrieveQueryKey({ path }),
    history: async (query, signal) => (await projectSessionsHistoryRetrieve({ path, query, signal, ...sure })).data,
    usageKey: projectSessionsUsageRetrieveQueryKey({ path }),
    usage: async (signal) => (await projectSessionsUsageRetrieve({ path, signal, ...sure })).data,
    outputKey: (step) => projectSessionsRunsOutputRetrieveQueryKey({ path: { ...path, ...step } }),
    output: async (step, signal) =>
      (await projectSessionsRunsOutputRetrieve({ path: { ...path, ...step }, signal, ...sure })).data,
    fileKey: (step) => projectSessionsRunsFileRetrieveQueryKey({ path: { ...path, ...step } }),
    file: async (step, signal) => {
      const { data, response, error } = await projectSessionsRunsFileRetrieve({ path: { ...path, ...step }, signal })
      return { data, status: response?.status, error }
    },
    post: async (body) => (await projectSessionsMessagesCreate({ path, body, ...sure })).data,
    interrupt: async () => (await projectSessionsInterruptCreate({ path, ...sure })).data,
    stop: async () => (await projectSessionsStopCreate({ path, ...sure })).data,
    retry: async () => (await projectSessionsRetryCreate({ path, ...sure })).data,
    sandboxesKey: projectSessionsSandboxesRetrieveQueryKey({ path }),
    sandboxes: async (signal) => (await projectSessionsSandboxesRetrieve({ path, signal, ...sure })).data,
    rebuildSandbox: async () => (await projectSessionsSandboxRebuildCreate({ path, ...sure })).data,
    changesKey: (push) => projectSessionsPrFilesListQueryKey({ path, query: push ? { push } : { machine: true } }),
    changes: async (push, signal) =>
      (await projectSessionsPrFilesList({ path, query: push ? { push } : { machine: true }, signal, ...sure })).data,
    searchKey: (query) => projectSessionsBranchSearchRetrieveQueryKey({ path, query }),
    search: async (query, signal) => (await projectSessionsBranchSearchRetrieve({ path, query, signal, ...sure })).data,
    invalidates: [
      [...projectSessionsMessagesListQueryKey({ path })],
      [...projectSessionsHistoryRetrieveQueryKey({ path })],
      // A chat's first message names it in the history, and in the lists of the person's chats.
      projectSessionsHistoryKeyPrefix(),
      projectSessionsWithKeyPrefix(),
      projectSessionsMineKeyPrefix(),
    ],
  }
}
