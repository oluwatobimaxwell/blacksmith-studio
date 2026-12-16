import type { ActiveReview } from '../github'

/**
 * The project's reviews, sorted into the ones still running and the
 * ones winding down.
 *
 * Cancelling is a request rather than a kill: the entry stays in the
 * registry until the pass notices and bows out, which for a review
 * already reading is however long that read has left. That is correct
 * — the checkout is still busy and nothing else can start — but the
 * strip was reading the raw list and announcing "is reviewing" over a
 * review the reader had just stopped. Telling the two apart is the
 * whole job of this object.
 *
 * Running reviews sort ahead of stopping ones, so the drawer leads
 * with what still needs watching.
 */
export class ReviewSet {
  readonly running: ActiveReview[]
  readonly stopping: ActiveReview[]

  constructor(reviews: ActiveReview[]) {
    this.running = reviews.filter((r) => r.state !== 'cancelled')
    this.stopping = reviews.filter((r) => r.state === 'cancelled')
  }

  /** Every review, running ones first. */
  get rows(): ActiveReview[] {
    return [...this.running, ...this.stopping]
  }

  get isEmpty(): boolean {
    return this.rows.length === 0
  }

  /** True when everything left is on its way out — the strip stops
   *  claiming work is happening and says what is actually going on. */
  get isStopping(): boolean {
    return this.running.length === 0 && this.stopping.length > 0
  }

  /** The review the strip is about. */
  get head(): ActiveReview | null {
    return this.rows[0] ?? null
  }

  /** How many others are in the same state as the head, for the
   *  "+2 more" the strip has room to admit to. */
  get extra(): number {
    const peers = this.isStopping ? this.stopping : this.running
    return Math.max(0, peers.length - 1)
  }

  /** The review reading this task's pull request, if one is. Lets a
   *  surface that knows its task — the thread on a ticket — ask
   *  whether it is looking at work under review right now. */
  forTask(taskId: string | null | undefined): ActiveReview | null {
    if (!taskId) return null
    return this.rows.find((review) => review.taskId === taskId) ?? null
  }

  /** What the drawer is a list of. */
  get title(): string {
    // The drawer outlives the reviews it lists — it stays mounted for
    // the project, so the last one finishing while somebody is
    // reading it should not leave "0 reviews running" behind.
    if (this.isEmpty) return 'No reviews running'
    if (this.isStopping) {
      return this.stopping.length === 1 ? 'One review stopping' : `${this.stopping.length} reviews stopping`
    }
    return this.running.length === 1 ? 'One review running' : `${this.running.length} reviews running`
  }
}
