import type { ProjectSession } from '@blacksmith/api'

/** What a chat with no ticket is about: deploying the project, its code, its docs, or fixing its security findings. */
export type SessionKind = ProjectSession['kind']

/** The one chat with no ticket the agent has with each person on a project, which follows them around the app. */
export const AGENT_SESSION_KIND: SessionKind = 'agent'
