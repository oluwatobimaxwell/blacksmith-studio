import { CliError } from '../../core/cli-error.js'

export type Fetch = typeof fetch

/** Studio's API at a server, as the CLI's key when it has one. */
export class StudioApi {
  static readonly KEYWORD = 'DeveloperKey'

  constructor(
    readonly server: string,
    private readonly key = '',
    readonly send: Fetch = fetch,
  ) {}

  async call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    if (this.key) headers.Authorization = `${StudioApi.KEYWORD} ${this.key}`
    let answer: Response
    try {
      answer = await this.send(`${this.server.replace(/\/+$/, '')}/api/${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
      })
    } catch {
      throw new CliError(`Studio did not answer at ${this.server}. Check the address and that it is running.`)
    }
    const text = await answer.text()
    const parsed = text ? (JSON.parse(text) as unknown) : undefined
    if (answer.status === 401) throw new CliError('You are signed out: run `blacksmith-apps login` again.')
    if (!answer.ok) throw new CliError(StudioApi.refusal(parsed) ?? `Studio answered ${answer.status}.`)
    return parsed as T
  }

  /** Studio's own sentence for a refusal: its `detail`, or the first field's first message. */
  private static refusal(body: unknown): string | undefined {
    if (!body || typeof body !== 'object') return undefined
    const { detail, ...fields } = body as Record<string, unknown>
    if (typeof detail === 'string') return detail
    const [field, said] = Object.entries(fields)[0] ?? []
    const first = Array.isArray(said) ? said[0] : said
    return field && typeof first === 'string' ? `${field}: ${first}` : undefined
  }
}
