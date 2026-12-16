import { http, HttpResponse } from 'msw'
import { buildAssistantMessage, buildUserMessage, CONVERSATION_ID } from '../fixtures'
import { getMockState } from '../state'

// Must track the generated client's base URL, which the codegen bakes
// in from the dev server it read the schema from. Hardcoding the old
// port here left the PATCH / DELETE routes unmatched, so those specs
// failed on an unhandled request rather than on their own assertion.
const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const PAGE_SIZE = 20

export const messageHandlers = [
  http.get(`${API_URL}/api/ai/conversations/:conversation_id/messages/`, ({ request }) => {
    const url = new URL(request.url)
    const page = parseInt(url.searchParams.get('page') ?? '1', 10)
    const { messages } = getMockState()
    const newestFirst = [...messages].sort(
      (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
    )
    const start = (page - 1) * PAGE_SIZE
    const slice = newestFirst.slice(start, start + PAGE_SIZE)
    const hasNext = newestFirst.length > start + PAGE_SIZE
    return HttpResponse.json({
      count: newestFirst.length,
      next: hasNext ? `${API_URL}/api/ai/conversations/${CONVERSATION_ID}/messages/?page=${page + 1}` : null,
      previous: page > 1 ? `${API_URL}/api/ai/conversations/${CONVERSATION_ID}/messages/?page=${page - 1}` : null,
      results: slice,
    })
  }),

  http.post(`${API_URL}/api/ai/conversations/:conversation_id/messages/`, async ({ request }) => {
    const body = (await request.json()) as { content: string }
    const state = getMockState()
    const now = Date.now()
    const userMsg = buildUserMessage(body.content, {
      id: `msg-user-${now}`,
      created_at: new Date(now).toISOString(),
    })
    const reply = buildAssistantMessage(state.agentReplyText, {
      id: `msg-assistant-${now}`,
      created_at: new Date(now + 1).toISOString(),
    })
    state.messages.push(userMsg, reply)
    return HttpResponse.json(reply, { status: 201 })
  }),

  // Clearing the thread — DELETE on the *collection*, as opposed to
  // the detail route below, which unsends one message.
  http.delete(`${API_URL}/api/ai/conversations/:conversation_id/messages/`, () => {
    const state = getMockState()
    state.messages.length = 0
    return new HttpResponse(null, { status: 204 })
  }),

  http.patch(`${API_URL}/api/ai/conversations/:conversation_id/messages/:message_id/`, async ({ params, request }) => {
    const body = (await request.json()) as { content: string }
    const state = getMockState()
    const target = state.messages.find((m) => m.id === params.message_id)
    if (!target) return new HttpResponse(null, { status: 404 })
    // Generated `content_blocks` is `readonly` — sidestep for the
    // mock so the PATCH-edit handler can reshape the persisted turn
    // without cloning the whole message. Leading semicolons keep ASI
    // from folding the paren into the preceding `return` expression.
    ;(target as { content_blocks: unknown }).content_blocks = [{ type: 'text', text: body.content }]
    ;(target as { edited_at?: string }).edited_at = new Date().toISOString()
    return HttpResponse.json(target)
  }),

  http.delete(`${API_URL}/api/ai/conversations/:conversation_id/messages/:message_id/`, ({ params }) => {
    const state = getMockState()
    const target = state.messages.find((m) => m.id === params.message_id)
    if (!target) return new HttpResponse(null, { status: 404 })
    ;(target as { content_blocks: unknown }).content_blocks = []
    ;(target as { is_deleted?: boolean }).is_deleted = true
    return HttpResponse.json(target)
  }),
]
