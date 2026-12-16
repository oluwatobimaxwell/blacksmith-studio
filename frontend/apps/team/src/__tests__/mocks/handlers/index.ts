import { agentHandlers } from './agents'
import { authHandlers } from './auth'
import { canvasHandlers } from './canvases'
import { conversationHandlers } from './conversations'
import { githubHandlers } from './github'
import { messageHandlers } from './messages'
import { organizationHandlers } from './organizations'
import { planHandlers } from './plans'
import { projectHandlers } from './projects'
import { scaffoldHandlers } from './scaffold'
import { searchHandlers } from './search'
import { sprintHandlers } from './sprints'

export * from './agents'
export * from './auth'
export * from './canvases'
export * from './conversations'
export * from './github'
export * from './messages'
export * from './organizations'
export * from './plans'
export * from './projects'
export * from './scaffold'
export * from './search'
export * from './sprints'

export const handlers = [
  ...projectHandlers,
  ...agentHandlers,
  ...authHandlers,
  ...canvasHandlers,
  ...conversationHandlers,
  ...githubHandlers,
  ...messageHandlers,
  ...organizationHandlers,
  ...planHandlers,
  ...scaffoldHandlers,
  ...searchHandlers,
  ...sprintHandlers,
]
