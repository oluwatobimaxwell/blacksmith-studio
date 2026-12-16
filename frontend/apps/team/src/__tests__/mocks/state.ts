import type {
  CodebaseAccessStatus,
  Conversation,
  DevelopmentPlan,
  Message,
  Project,
  ProjectDashboard,
  ProjectProgress,
  Sprint,
  DeployTarget,
  Task,
} from '@blacksmith/api'
import {
  buildCodebaseAccess,
  buildConversation,
  buildDashboard,
  buildProjectProgress,
  buildPlan,
  buildProject,
  openingMessage,
} from './fixtures'

export interface MockState {
  project: Project
  conversations: Conversation[]
  messages: Message[]
  plan: DevelopmentPlan | null
  agentReplyText: string
  codebaseAccess: CodebaseAccessStatus
  sprints: Sprint[]
  /** Every sprint's tasks, as the tasks list returns them. */
  tasks: Task[]
  dashboard: ProjectDashboard
  /** The project's environments, as Deployments lists them. None until a test deploys some. */
  /** The project's environments made in Infrastructures. */
  environments: DeployTarget[]
  progress: ProjectProgress
  /** Query string of the newest dashboard request, for specs to assert on. */
  lastDashboardQuery: Record<string, string> | null
}

const defaults = (): MockState => ({
  project: buildProject(),
  conversations: [buildConversation()],
  messages: [openingMessage],
  plan: buildPlan(),
  agentReplyText: 'Got it. Tell me more.',
  codebaseAccess: buildCodebaseAccess(),
  sprints: [],
  tasks: [],
  dashboard: buildDashboard(),
  environments: [],
  progress: buildProjectProgress(),
  lastDashboardQuery: null,
})

let state: MockState = defaults()

export function resetMockState() {
  state = defaults()
}

export function getMockState(): MockState {
  return state
}

export function patchMockState(patch: Partial<MockState>) {
  state = { ...state, ...patch }
}
