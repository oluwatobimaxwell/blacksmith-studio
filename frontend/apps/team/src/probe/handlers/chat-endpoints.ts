import type { DesignNoteInputRequest } from '@blacksmith/api'
import { http, HttpResponse } from 'msw'
import { sceneAnswer } from './scene-answer'
import type { TicketChat } from '../ledger/ticket-chat'
import { repoFile } from '../ledger/codebase/repo-file'
import { repoListing } from '../ledger/codebase/repo-listing'
import { repoSearch } from '../ledger/codebase/repo-search'
import { LEDGER } from '../ledger/ids'
import { writtenDesignNote } from '../ledger/written-design-note'
import { activeScene } from '../scenes'

const NO_DESIGN = { required: false, needed: null, result: '', reviews: [], notes: [], can_review: true }
const NO_QA = { cases: [], total: 0, passed: 0, failed: 0, left: 0, can_mark: true, gates: false }

/** Every read of one chat's work, under `base` (a ticket's or a project session's address, its id as `:id`):
 *  its messages, history, machine, code, changes, pushes, review, test cases and pull request. */
export function chatEndpoints(base: string, chatOf: (id: string) => TicketChat | undefined) {
  const api = (path: string) => `${LEDGER.apiUrl}${base}${path}`
  const chat = (params: Record<string, unknown>) => chatOf(String(params.id))
  return [
    http.get(api('/messages/'), ({ params }) => HttpResponse.json(chat(params)?.messages ?? [])),
    // A message written in a scene's chat plays the teammate's turn; anywhere else it is only kept.
    http.post(api('/messages/'), async ({ params, request }) => {
      const { body = '' } = (await request.json()) as { body?: string }
      const message = activeScene()?.onMessage?.(String(params.id), body)
      return sceneAnswer(message)
    }),
    // The whole chat on one page: the probe's chats are short.
    http.get(api('/history/'), ({ params }) =>
      HttpResponse.json({ runs: chat(params)?.runs ?? [], messages: chat(params)?.messages ?? [], start: null }),
    ),
    http.get(api('/sandboxes/'), ({ params }) =>
      HttpResponse.json(
        chat(params)?.machines ?? { task_id: null, session_id: null, at: '2026-12-02T09:29:00Z', machines: [] },
      ),
    ),
    http.get(api('/branch/entries/'), ({ request }) =>
      HttpResponse.json(repoListing(new URL(request.url).searchParams.get('path') ?? '')),
    ),
    http.get(api('/branch/file/'), ({ request }) =>
      HttpResponse.json(repoFile(new URL(request.url).searchParams.get('path') ?? '')),
    ),
    http.get(api('/branch/search/'), ({ request }) =>
      HttpResponse.json(repoSearch(new URL(request.url).searchParams.get('q') ?? '')),
    ),
    http.get(api('/pr/files/'), ({ params, request }) =>
      HttpResponse.json(chat(params)?.files(new URL(request.url).searchParams.get('push')) ?? []),
    ),
    http.get(api('/pr/status/'), ({ params }) => HttpResponse.json({ pull_request: chat(params)?.pr ?? null })),
    http.get(api('/code-review/'), ({ params }) => HttpResponse.json({ notes: chat(params)?.codeNotes ?? [] })),
    http.get(api('/reviews/'), ({ params }) => HttpResponse.json(chat(params)?.reviews ?? [])),
    http.get(api('/qa/'), ({ params }) => HttpResponse.json(chat(params)?.qa ?? NO_QA)),
    http.get(api('/qa/cases/:caseId/'), ({ params }) => {
      const cases = chat(params)?.qa?.cases ?? []
      const index = cases.findIndex((each) => each.id === params.caseId)
      if (index === -1) return HttpResponse.json({ detail: 'Not found.' }, { status: 404 })
      const link = (at: number) => (cases[at] ? { id: cases[at].id, title: cases[at].title } : null)
      return HttpResponse.json({
        ...cases[index],
        previous: link(index - 1),
        next: link(index + 1),
        total: cases.length,
        can_mark: true,
      })
    }),
    http.get(api('/design-review/'), ({ params }) => HttpResponse.json(chat(params)?.design ?? NO_DESIGN)),
    // A note written on the Design page is kept with the chat's review, which answers as it stands after.
    http.post(api('/design-review/notes/'), async ({ params, request }) => {
      const design = chat(params)?.design
      if (!design) return HttpResponse.json({ detail: 'No design review here.' }, { status: 400 })
      design.notes.push(writtenDesignNote((await request.json()) as DesignNoteInputRequest))
      return HttpResponse.json(design, { status: 201 })
    }),
    http.get(api('/pushes/'), ({ params }) => HttpResponse.json(chat(params)?.pushes ?? [])),
    http.get(api('/runs/:runId/output/:ref/'), ({ params }) =>
      HttpResponse.json({ output: chat(params)?.outputs[String(params.ref)] ?? '' }),
    ),
  ]
}
