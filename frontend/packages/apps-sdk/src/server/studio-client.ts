import { StudioError } from '../protocol/studio-error.js'

/** Calls to one part of Studio's API, all signed the same way: as a person (`AppToken`), or as the app's backend
 *  (`AppBackend`). A path is under `root`; a full URL, such as a list's next page, is taken as it is. */
export class StudioClient {
  constructor(
    private readonly root: string,
    private readonly authorization: string,
  ) {}

  /** The answer's JSON, null for none; a failure throws `StudioError`. */
  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const answer = await fetch(new URL(path, this.root), {
      method,
      headers: { Authorization: this.authorization, Accept: 'application/json', 'Content-Type': 'application/json' },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await answer.text()
    const json = text ? JSON.parse(text) : null
    if (!answer.ok) throw new StudioError(answer.status, json)
    return json as T
  }

  /** Every row of a paged list, following each page to the next. */
  async all<T>(path: string): Promise<T[]> {
    const rows: T[] = []
    for (let next: string | null = path; next;) {
      const page: Page<T> = await this.call<Page<T>>('GET', next)
      rows.push(...page.results)
      next = page.next
    }
    return rows
  }
}

/** One page of a list, as Studio pages them. */
interface Page<T> {
  count: number
  next: string | null
  results: T[]
}
