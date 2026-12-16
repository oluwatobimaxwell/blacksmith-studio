import { RealtimeError } from './realtime-error'

interface Pending {
  resolve: () => void
  reject: (error: RealtimeError) => void
  timer: ReturnType<typeof setTimeout>
}

/** Requests waiting for the `ok` or `error` that carries their `ref`. */
export class PendingReplies {
  private readonly pending = new Map<string, Pending>()
  private counter = 0

  constructor(private readonly timeoutMs: number) {}

  add(): { ref: string; reply: Promise<void> } {
    this.counter += 1
    const ref = String(this.counter)
    const reply = new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.settle(ref)?.reject(new RealtimeError('timeout', 'No reply from the server.'))
      }, this.timeoutMs)
      this.pending.set(ref, { resolve, reject, timer })
    })
    return { ref, reply }
  }

  resolve(ref: string): void {
    this.settle(ref)?.resolve()
  }

  reject(ref: string, error: RealtimeError): void {
    this.settle(ref)?.reject(error)
  }

  rejectAll(error: RealtimeError): void {
    for (const ref of [...this.pending.keys()]) this.reject(ref, error)
  }

  private settle(ref: string): Pending | undefined {
    const entry = this.pending.get(ref)
    if (!entry) return undefined
    clearTimeout(entry.timer)
    this.pending.delete(ref)
    return entry
  }
}
