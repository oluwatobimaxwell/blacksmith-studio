import type { ActiveRun } from '@/api/hooks/tasks'

/**
 * The project's runs, and the few things a bar and a drawer ask of
 * them.
 *
 * A class rather than a handful of helpers for the same reason
 * `ReviewSet` is one: the bar, the drawer and the thread all read the
 * same list, and three surfaces each deriving "how many are there,
 * really" from a raw array is three chances to disagree on a
 * re-render.
 *
 * Running sorts ahead of queued. The bar leads with one of them, and
 * a teammate who is actually working is more use to name than one
 * still waiting for a worker.
 */
export class RunSet {
  readonly running: ActiveRun[]
  readonly queued: ActiveRun[]

  constructor(runs: ActiveRun[]) {
    this.running = runs.filter((run) => run.state === 'running')
    this.queued = runs.filter((run) => run.state === 'queued')
  }

  /** Every run, the ones underway first. */
  get rows(): ActiveRun[] {
    return [...this.running, ...this.queued]
  }

  get isEmpty(): boolean {
    return this.rows.length === 0
  }

  get count(): number {
    return this.rows.length
  }

  /** The run the bar is about. */
  get head(): ActiveRun | null {
    return this.rows[0] ?? null
  }

  /** True when everything is still waiting — the bar stops claiming
   *  anybody is working and says what is actually going on. */
  get isWaiting(): boolean {
    return this.running.length === 0 && this.queued.length > 0
  }

  /** The bar's sentence while somebody is working. `name` is the one
   *  agent's. */
  workingLine(name: string): string {
    const tickets = this.count
    if (tickets > 1) return `${name} is working on ${tickets} tickets`
    return `${name} is working on ${this.head?.taskCode || 'a ticket'}`
  }

  /** The run on this ticket, if one is. Lets a surface that knows its
   *  task ask whether it is looking at work in progress. */
  forTask(taskId: string | null | undefined): ActiveRun | null {
    if (!taskId) return null
    return this.rows.find((run) => run.taskId === taskId) ?? null
  }

  /** The run on this ticket, working on it or queued. */
  onTask(taskId: string): ActiveRun | null {
    return this.forTask(taskId)
  }

  /** What the drawer is a list of. */
  get title(): string {
    // The drawer outlives the runs it lists — it stays mounted for
    // the project, so the last one finishing while somebody reads it
    // should not leave "0 teammates working" behind.
    if (this.isEmpty) return 'Nobody is working right now'
    return this.count > 1 ? `The agent is working on ${this.count} tickets` : 'The agent is working'
  }
}
