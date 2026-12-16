import { http, HttpResponse } from 'msw'
import type { Conversation, ConversationKindEnum } from '@blacksmith/api'
import { buildConversation, CONVERSATION_ID } from '../fixtures'
import { getMockState, patchMockState } from '../state'

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

interface GetOrCreateBody {
  kind: ConversationKindEnum
  project_id: string
  agent_slugs: string[]
  extra_user_ids: string[]
}

/** Mirrors the backend's kind-aware identity check for the fixture
 *  set the specs need — enough to exercise "found" vs "created" paths
 *  without pulling in the real Django logic. */
function findExisting(conversations: Conversation[], body: GetOrCreateBody): Conversation | undefined {
  const targetAgents = new Set(body.agent_slugs)
  const targetHumans = new Set(body.extra_user_ids)
  return conversations.find((c) => {
    if (c.kind !== body.kind) return false
    if (c.project !== body.project_id) return false
    const agents = new Set<string>(c.participants.filter((p) => p.agent_slug).map((p) => String(p.agent_slug)))
    const humans = new Set<string>(c.participants.filter((p) => p.user != null).map((p) => String(p.user)))
    if (agents.size !== targetAgents.size) return false
    for (const s of targetAgents) if (!agents.has(s)) return false
    for (const id of targetHumans) if (!humans.has(id)) return false
    return true
  })
}

export const conversationHandlers = [
  http.get(`${API_URL}/api/ai/conversations/`, () => {
    const { conversations } = getMockState()
    return HttpResponse.json({
      count: conversations.length,
      next: null,
      previous: null,
      results: conversations,
    })
  }),

  http.post(`${API_URL}/api/ai/conversations/`, () => {
    const convo = buildConversation({ id: CONVERSATION_ID })
    patchMockState({ conversations: [convo] })
    return HttpResponse.json(convo, { status: 201 })
  }),

  // Before `:id/`, which would otherwise read "recent" as an id.
  http.get(`${API_URL}/api/ai/conversations/recent/`, () => {
    const recent = getMockState().conversations.filter(
      (c) => (c.kind === 'channel' || c.kind === 'one_to_one') && c.last_message_at,
    )
    return HttpResponse.json({
      count: recent.length,
      total_pages: 1,
      page: 1,
      page_size: 20,
      next: null,
      previous: null,
      results: recent,
    })
  }),
  http.get(`${API_URL}/api/ai/conversations/:id/`, ({ params }) => {
    const { conversations } = getMockState()
    const convo = conversations.find((c) => c.id === params.id)
    if (!convo) return new HttpResponse(null, { status: 404 })
    return HttpResponse.json(convo)
  }),

  http.post(`${API_URL}/api/ai/conversations/get-or-create/`, async ({ request }) => {
    const body = (await request.json()) as GetOrCreateBody
    const { conversations } = getMockState()
    const existing = findExisting(conversations, body)
    if (existing) return HttpResponse.json(existing, { status: 200 })
    const convo = buildConversation({
      id: CONVERSATION_ID,
      kind: body.kind,
      project: body.project_id,
    })
    patchMockState({ conversations: [...conversations, convo] })
    return HttpResponse.json(convo, { status: 201 })
  }),
]
