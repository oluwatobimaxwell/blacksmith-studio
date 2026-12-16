/** The events a scene pushes as the server would: on Ledger's project channel, a deploy's channel, or a chat's. */
import { push } from '../realtime/realtime-link'
import { LEDGER } from '../ledger/ids'

const PROJECT_CHANNEL = `project:${LEDGER.projectId}`

/** Something a ticket's run did, on Ledger's channel: a run moving, a step, a message. */
export const pushTaskWork = (data: object) => push(PROJECT_CHANNEL, 'task_work', data)

/** The paragraph a run's teammate is writing, whole so far, or '' once it is said. */
export const pushTyping = (data: object) => push(PROJECT_CHANNEL, 'task_typing', data)

/** A command's output as it stands. */
export const pushOutput = (data: object) => push(PROJECT_CHANNEL, 'task_output', data)

/** A scan moved on, or the findings changed. */
export const pushSecurity = (data: object) => push(PROJECT_CHANNEL, 'security', data)

/** Where a ticket or a chat stands now: its pull request and checks, its tickets. */
export const pushTaskLive = (data: object) => push(PROJECT_CHANNEL, 'task_live', data)

/** A deploy of the project started, moved to another stage, or ended. */
export const pushDeploy = (deployment: object) => push(PROJECT_CHANNEL, 'deploy', { action: 'changed', deployment })

/** A part added to one deploy's build log, on that deploy's own channel. */
export const pushDeployLog = (deploymentId: string, data: object) => push(`deploy:${deploymentId}`, 'deploy_log', data)

/** A message in one of the person's chats with a teammate, whole, on that conversation's channel. */
export const pushConversationMessage = (conversationId: string, message: object) =>
  push(`conv:${conversationId}`, 'conversation', { action: 'created', message })

/** The reply a teammate is writing in that conversation, whole so far, or '' once it is sent. */
export const pushConversationTyping = (conversationId: string, data: object) =>
  push(`conv:${conversationId}`, 'conversation_typing', data)
