import type { Fetch } from '../studio/api/studio-api.js'

export interface Called {
  method: string
  url: string
  headers: Record<string, string>
  body: unknown
}

/** Studio answering the CLI from a list of answers by `METHOD url-suffix`, each used in turn; it keeps every call. */
export class FakeStudio {
  readonly calls: Called[] = []
  private readonly answers = new Map<string, { status: number; body: unknown }[]>()

  answer(route: string, body: unknown, status = 200): this {
    this.answers.set(route, [...(this.answers.get(route) ?? []), { status, body }])
    return this
  }

  readonly fetch: Fetch = async (input, init) => {
    const url = String(input)
    const method = init?.method ?? 'GET'
    const headers = (init?.headers ?? {}) as Record<string, string>
    const raw = init?.body
    this.calls.push({ method, url, headers, body: typeof raw === 'string' ? JSON.parse(raw) : raw })
    const route = [...this.answers.keys()].find((each) => {
      const [wanted, suffix = ''] = each.split(' ')
      return wanted === method && url.endsWith(suffix)
    })
    const queue = route ? this.answers.get(route) : undefined
    const next = queue && (queue.length > 1 ? queue.shift() : queue[0])
    if (!next) return new Response('{"detail":"Not found."}', { status: 404 })
    return new Response(next.body === undefined ? '' : JSON.stringify(next.body), { status: next.status })
  }
}
