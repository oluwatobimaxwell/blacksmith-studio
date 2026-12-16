import { http, HttpResponse } from 'msw'
import { sceneAnswer } from './scene-answer'
import type { ConversationKindEnum, Message } from '@blacksmith/api'
import { buildConversation } from '@/__tests__/mocks/fixtures'
import { LEDGER_BACKLOG_CHAT } from '../ledger/backlog-chat'
import { LEDGER_DEPLOYS_CHAT } from '../ledger/deploys-chat'
import { LEDGER } from '../ledger/ids'
import { activeScene } from '../scenes'
import { LEDGER_SPRINT_CHAT } from '../ledger/sprint-chat'
import { onePage } from './page'

const api = (path: string) => `${LEDGER.apiUrl}${path}`

/** Each chat, by its slug: one plans the sprint, one keeps the backlog, and one looks into a deploy. */
const CHATS: Record<string, Message[]> = {
  adaeze: LEDGER_SPRINT_CHAT,
  maya: LEDGER_BACKLOG_CHAT,
  deploys: LEDGER_DEPLOYS_CHAT,
}
const conversationId = (slug: string) => `ledger-chat-${slug}`
const slugOf = (id: unknown) => String(id).replace('ledger-chat-', '')
/** A teammate's chat: the scene's, while one plays, else its usual one. */
const chatOf = (slug: string) => activeScene()?.conversations?.[slug] ?? CHATS[slug] ?? LEDGER_SPRINT_CHAT

/** The viewer's plain chats with the agent on the project, the latest active first; the first reads the backlog's. */
const PLAIN_CHATS = [
  {
    id: conversationId('maya'),
    title: 'Which tickets are stuck this sprint?',
    last_message_at: '2026-12-08T06:12:00Z',
  },
  { id: conversationId('adaeze'), title: 'Plan the payments sprint', last_message_at: '2026-12-07T16:40:00Z' },
  { id: 'ledger-chat-deploys', title: 'Why did the staging deploy fail?', last_message_at: '2026-12-03T11:05:00Z' },
]

export const ledgerConversationHandlers = [
  http.get(api('/api/ai/conversations/'), () =>
    HttpResponse.json(
      onePage(
        PLAIN_CHATS.map((chat) => buildConversation({ ...chat, kind: 'project_chat', project: LEDGER.projectId })),
      ),
    ),
  ),
  http.get(api('/api/ai/conversations/:id/'), ({ params }) => {
    const chat = PLAIN_CHATS.find((each) => each.id === params.id)
    return chat
      ? HttpResponse.json(buildConversation({ ...chat, kind: 'project_chat', project: LEDGER.projectId }))
      : new HttpResponse(null, { status: 404 })
  }),
  http.post(api('/api/ai/conversations/get-or-create/'), async ({ request }) => {
    const body = (await request.json()) as { kind: ConversationKindEnum; project_id: string; agent_slugs: string[] }
    const slug = body.agent_slugs[0] ?? 'adaeze'
    return HttpResponse.json(buildConversation({ id: conversationId(slug), kind: body.kind, project: body.project_id }))
  }),
  http.get(api('/api/ai/conversations/:id/messages/'), ({ params }) => {
    const newestFirst = [...chatOf(slugOf(params.id))].reverse()
    return HttpResponse.json({ ...onePage(newestFirst), next: null, previous: null })
  }),
  // A message to a teammate in a scene's chat plays the reply; anywhere else it is only kept.
  http.post(api('/api/ai/conversations/:id/messages/'), async ({ params, request }) => {
    // Sent as a form when it may carry files, else as JSON.
    const isForm = request.headers.get('content-type')?.includes('form')
    const content = isForm
      ? String((await request.formData()).get('content') ?? '')
      : (((await request.json()) as { content?: string }).content ?? '')
    const message = activeScene()?.onConversationMessage?.(slugOf(params.id), content)
    return sceneAnswer(message)
  }),
]
