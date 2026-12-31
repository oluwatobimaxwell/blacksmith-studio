/** An answer from Studio other than success: its status, and the body it gave, which says why. */
export class StudioError extends Error {
  constructor(
    readonly status: number,
    readonly body: unknown,
  ) {
    super(`Studio answered ${status}: ${StudioError.reasonOf(body)}`)
    this.name = 'StudioError'
  }

  /** What Studio said was wrong, as it said it. */
  get reason(): string {
    return StudioError.reasonOf(this.body)
  }

  private static reasonOf(body: unknown): string {
    const detail = (body as { detail?: unknown } | null)?.detail
    return typeof detail === 'string' ? detail : JSON.stringify(body)
  }
}
