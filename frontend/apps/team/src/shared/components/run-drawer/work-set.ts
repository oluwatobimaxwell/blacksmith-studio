import { reviewLabel } from '@blacksmith/common/github'
import { ReviewSet } from '@blacksmith/common/review-drawer'
import type { RunSet } from './run-set'

/** What the strip is saying: somebody is working, tickets are queued,
 *  a ticket waits on its owner, or a stopped review is clearing. */
export type WorkMode = 'working' | 'queued' | 'stopping'

/**
 * Everything the agent is doing: the tickets it is on and the pull
 * requests it is reading. A review is the agent at work like any other,
 * so the strip counts it among the things rather than giving it a strip
 * of its own.
 */
export class WorkSet {
  /** The reviews read here as they happen: those of a person's ticket. A
   *  review of a teammate's ticket is a step of its flow, a run like any
   *  other, so it is drawn as that ticket and watched in its studio. */
  readonly reviews: ReviewSet

  constructor(
    readonly runs: RunSet,
    reviews: ReviewSet,
  ) {
    const inFlow = new Set(runs.rows.filter((run) => run.kind === 'review').map((run) => run.taskId))
    this.reviews =
      inFlow.size === 0
        ? reviews
        : new ReviewSet(reviews.rows.filter((review) => !review.taskId || !inFlow.has(review.taskId)))
  }

  private get hasRuns(): boolean {
    return !this.runs.isEmpty
  }

  get isEmpty(): boolean {
    return !this.hasRuns && this.reviews.isEmpty
  }

  /** True while somebody is on something, a ticket or a review. */
  get isWorking(): boolean {
    return this.runs.running.length > 0 || this.reviews.running.length > 0
  }

  get mode(): WorkMode {
    if (this.isWorking) return 'working'
    if (this.runs.head) return 'queued'
    return 'stopping'
  }

  /** Tickets and reviews underway. */
  get count(): number {
    return this.runs.count + this.reviews.running.length
  }

  /** The strip's button: one row is named, several are "all". */
  get actionLabel(): string {
    const rows = this.count + this.reviews.stopping.length
    if (rows > 1) return 'View all'
    if (this.runs.head) return 'View work'
    return this.reviews.running.length > 0 ? 'View review' : 'View'
  }

  /** The strip's sentence while somebody is working. `name` is the one
   *  teammate's, used when there is only one. */
  workingLine(name: string): string {
    const { running } = this.reviews
    const [first] = running
    if (!first) return this.runs.workingLine(name)
    if (this.runs.count > 0) return `${name} is working on ${this.count} things`
    if (running.length > 1) return `${name} is reviewing ${running.length} pull requests`
    return `${name} is reviewing ${reviewLabel(first)}`
  }

  /** The strip's sentence when all that is left is a review being stopped. */
  get stoppingLine(): string {
    const { head, extra } = this.reviews
    if (!head) return ''
    return `Stopping the review on ${reviewLabel(head)}${extra > 0 ? ` (+${extra} more)` : ''}`
  }

  /** What the drawer is a list of. */
  get title(): string {
    if (this.isEmpty) return 'Nobody is working right now'
    if (this.mode === 'stopping') return this.reviews.title
    if (this.reviews.running.length === 0) return this.runs.title
    return this.count > 1 ? `The agent is working on ${this.count} things` : 'The agent is working'
  }
}
