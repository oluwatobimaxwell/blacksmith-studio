import type { Deployment, DeploymentRuntime } from '@blacksmith/api'

/** A deploy of the project started, moved to another stage, or ended: as an environment's history lists it. */
export interface DeployEvent {
  action: 'changed'
  deployment: Deployment
}

/** `text` added to a deploy's build log: it starts at `at` characters in, and the log now ends at `cursor`. */
export interface DeployLogEvent {
  action: 'appended'
  at: number
  cursor: number
  text: string
}

/** What a served deploy runs, after a report from a server near it: its containers, and whether its server is there. */
export interface RuntimeEvent extends Pick<DeploymentRuntime, 'containers' | 'is_server_online' | 'reported_at'> {
  action: 'ran'
}

/** Lines its services printed, the newest of them numbered `cursor`. */
export interface RuntimeLogEvent {
  action: 'appended'
  cursor: number
  lines: string[]
}
