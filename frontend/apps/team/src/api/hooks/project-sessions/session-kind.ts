import type { ProjectSession } from '@blacksmith/api'

/** What a chat with no ticket is about: deploying the project, its code, its docs, or fixing its security findings. */
export type SessionKind = ProjectSession['kind']
