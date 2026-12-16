/** Every kind of channel. Mirrors `apps.realtime_v2.utils.ChannelKind`. */
export const ChannelKind = {
  User: 'user',
  Project: 'project',
  Conversation: 'conv',
  Call: 'call',
  Workspace: 'workspace',
  Deploy: 'deploy',
  Runtime: 'runtime',
  PreviewRuntime: 'preview_runtime',
} as const

export type ChannelKind = (typeof ChannelKind)[keyof typeof ChannelKind]
