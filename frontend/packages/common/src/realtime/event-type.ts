/** What a message is about. Mirrors `apps.realtime_v2.utils.EventType`. */
export const EventType = {
  Conversation: 'conversation',
  ConversationTyping: 'conversation_typing',
  Comment: 'comment',
  CodeReview: 'code_review',
  CodeReviewStep: 'code_review_step',
  TaskWork: 'task_work',
  TaskTyping: 'task_typing',
  TaskOutput: 'task_output',
  TaskLive: 'task_live',
  Sandbox: 'sandbox',
  SandboxReading: 'sandbox_reading',
  Sprint: 'sprint',
  Planning: 'planning',
  Growth: 'growth',
  JobLog: 'job_log',
  Call: 'call',
  Meeting: 'meeting',
  Deploy: 'deploy',
  DeployLog: 'deploy_log',
  Runtime: 'runtime',
  RuntimeLog: 'runtime_log',
  MachineSample: 'machine_sample',
  MachineDisk: 'machine_disk',
  Placement: 'placement',
  Environment: 'environment',
  Infrastructure: 'infrastructure',
  Notice: 'notice',
  Badges: 'badges',
  Document: 'document',
  ServerCommand: 'server_command',
  /** Changes the agent proposed in a chat, made once the developer confirms. */
  AgentProposal: 'agent_proposal',
  RunUsage: 'run_usage',
  Job: 'job',
  /** A teammate's plain chat handed work to a new Claude Code chat of the person's: the panel beside the page opens it. */
  ProjectSession: 'project_session',
  Codebase: 'codebase',
  DevelopmentPlan: 'development_plan',
  Interview: 'interview',
  Preview: 'preview',
  PreviewLog: 'preview_log',
  PreviewServices: 'preview_services',
  /** A project's security scan was asked for, started or finished: its findings and scans read again. */
  Security: 'security',
  Connector: 'connector',
  WorkspaceConnector: 'workspace_connector',
  /** One of a workspace's sandboxes came up, was taken or let go, or went away: its lists of sandboxes read again. */
  WorkspaceSandboxes: 'workspace_sandboxes',
  /** An outside app changed for a project: a dev install came or went (`apps_changed`), or its screens changed
   *  (`screens_changed`, with the app's key). */
  App: 'app',
  /** Publishing an app built in Studio moved on: building, published, or turned down (with the app's id). */
  AppPublish: 'app_publish',
} as const

export type EventType = (typeof EventType)[keyof typeof EventType]
