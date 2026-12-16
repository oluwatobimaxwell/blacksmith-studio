export type RealtimeErrorReason = 'server' | 'disconnected' | 'timeout'

export class RealtimeError extends Error {
  readonly reason: RealtimeErrorReason

  constructor(reason: RealtimeErrorReason, message: string) {
    super(message)
    this.name = 'RealtimeError'
    this.reason = reason
  }
}
