import type { SearchHit } from '@blacksmith/api'
import { http, HttpResponse } from 'msw'
import { answerSearch, searchTerms } from '@/__tests__/mocks/handlers/search'
import { LEDGER } from '../ledger/ids'
import { buildSearchHit, searchTrail } from '@/__tests__/mocks/fixtures/search'
import { LEDGER_SPRINT } from '../ledger/project'
import { LEDGER_TICKETS } from '../ledger/tickets'
import { ALL_SESSIONS, CHATS } from './project-sessions'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

const TRAIL = searchTrail({
  workspace_id: LEDGER.workspaceId,
  workspace_name: 'Ledger',
  project_id: LEDGER.projectId,
  project_name: 'Ledger',
})

/** Ledger's chats, by title or by the latest thing said in them, and its tickets, as the endpoint answers them. */
function corpus(terms: string[]): SearchHit[] {
  const said = (text: string) => terms.filter((term) => text.toLowerCase().includes(term))
  const chats = ALL_SESSIONS.map((session) => {
    const line = [...(CHATS[session.id]?.messages ?? [])].reverse().find((message) => said(message.body).length)?.body
    const inTitle = said(session.title)
    return buildSearchHit({
      id: session.id,
      kind: 'session',
      title: session.title,
      trail: TRAIL,
      snippet: line ?? '',
      updated_at: session.updated_at,
      matched_terms: [...new Set([...inTitle, ...said(line ?? '')])],
      score: inTitle.length ? 8 : 5,
    })
  })
  const tickets = LEDGER_TICKETS.map((ticket) =>
    buildSearchHit({
      id: ticket.id,
      kind: 'task',
      title: ticket.title,
      trail: { ...TRAIL, parent_id: LEDGER.sprintId, parent_label: LEDGER_SPRINT.name },
      matched_terms: said(ticket.title),
    }),
  )
  return [...chats, ...tickets]
}

export const ledgerSearchHandlers = [
  http.get(api('/api/search/'), ({ request }) =>
    HttpResponse.json(answerSearch(corpus(searchTerms(request.url)), request.url)),
  ),
]
