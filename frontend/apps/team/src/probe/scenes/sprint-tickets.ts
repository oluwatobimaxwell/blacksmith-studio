import type { Message } from '@blacksmith/api'
import { buildAssistantMessage, buildUserMessage } from '@/__tests__/mocks/fixtures'
import type { ChatView } from '@blacksmith/common/chat-view'
import { DRAFT_SPRINT_ID, LEDGER_DRAFT_SPRINT } from '../ledger/draft-sprint'
import { personId } from '../ledger/people'
import { LEDGER_SPRINT_CHAT } from '../ledger/sprint-chat'
import { play } from './play'
import { pushConversationMessage, pushConversationTyping } from './server-events'
import type { Scene } from './scene'
import { wordBeats } from './word-beats'

const CONVERSATION = 'ledger-chat-adaeze'
/** The plan's editor, which the writes are for. */
const VIEW: ChatView = { kind: 'sprint_writing', sprint: DRAFT_SPRINT_ID }
const RUN = 'run-adaeze-tickets'

/** The two tickets Amara asks for, as the agent writes them into the plan. */
const WRITES = [
  {
    tool: 'add_task',
    section: 'tasks',
    key: 'd-205',
    title: 'Reminder copy that sounds human',
    description: 'Three tones, friendly, firm and final, written and tested with five clients.',
    priority: 'low',
    domain: 'design',
    assignee_user_id: personId('ines'),
    depends_on: [],
    after: 'd-204',
  },
  {
    tool: 'add_task',
    section: 'tasks',
    key: 'd-206',
    title: 'Test cases for the payment page',
    description: 'Cards, wallets, partial amounts and expired links, on desktop and phone.',
    priority: 'medium',
    domain: 'qa',
    assignee_user_id: personId('daniel'),
    depends_on: ['d-202'],
    after: 'd-205',
  },
]

const REPLY =
  'Both are in. The reminder copy waits on nothing, so Ines can start on day one. The test cases wait on the payment page, and Daniel takes them.'

/** Its reply as it is saved: what it wrote into the plan, each a card, then what it says. */
function reply(at: string): Message {
  const calls = WRITES.map((write, index) => ({
    id: `call-task-${index + 1}`,
    write: { ...write, written_at: at, view: VIEW },
  }))
  return buildAssistantMessage(REPLY, {
    id: 'm-reply',
    created_at: at,
    content_blocks: [
      ...calls.map(({ id, write }) => ({ type: 'tool_use', id, name: write.tool, input: write })),
      { type: 'text', text: REPLY },
    ],
    tool_cards: Object.fromEntries(calls.map(({ id, write }) => [id, { ok: true, ...write }])),
  })
}

/** What the agent said when it wrote the first four tickets. */
const PLANNED = buildAssistantMessage(
  [
    'Most late invoices here are forgotten, not disputed, so I have built it around reminders and an easy way to pay:',
    '',
    '1. **Smart reminder timing**: Daniel. Each reminder goes when that client usually pays.',
    '2. **Pay in two clicks**: Sofia, once the timing lands.',
    '3. **Who owes what**: you, an ageing report on the dashboard.',
    '4. **Why it was late**: Kenji.',
    '',
    'That leaves two days of the fortnight. Late fees stay off.',
  ].join('\n'),
  { id: 'm-2', created_at: '2026-12-02T09:13:00Z' },
)

/** Sprint 8's plan with four of its six tickets: Amara asks the agent for the other two, and it writes them into the
 *  plan from the chat. */
export function sprintTicketsScene(): Scene {
  const chat = [...LEDGER_SPRINT_CHAT.slice(0, 1), PLANNED]
  return {
    // Saved when the agent wrote its first four tickets, so what it writes now is newer and goes in.
    draft: { ...LEDGER_DRAFT_SPRINT, tasks: LEDGER_DRAFT_SPRINT.tasks.slice(0, 4), updated_at: '2026-12-02T09:13:00Z' },
    conversations: { adaeze: chat },
    onConversationMessage: (_slug, body) => {
      const sent = buildUserMessage(body, { id: 'm-ask', created_at: new Date().toISOString() })
      const typing = wordBeats(REPLY, (text) =>
        pushConversationTyping(CONVERSATION, { action: 'typing', run_id: RUN, agent_slug: 'adaeze', text }),
      )
      play([
        [
          200,
          () => {
            chat.push(sent)
            pushConversationMessage(CONVERSATION, sent)
          },
        ],
        [1200, () => undefined],
        ...typing,
        [
          400,
          () => {
            const message = reply(new Date().toISOString())
            chat.push(message)
            pushConversationTyping(CONVERSATION, { action: 'typing', run_id: RUN, agent_slug: 'adaeze', text: '' })
            pushConversationMessage(CONVERSATION, message)
          },
        ],
      ])
      return sent
    },
  }
}
