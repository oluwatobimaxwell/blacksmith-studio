import type { Message } from '@blacksmith/api'
import { buildAssistantMessage, buildUserMessage } from '@/__tests__/mocks/fixtures'

const BRIEF = 'Set NEXT_PUBLIC_API_URL for staging, fall back to the API host when it is missing, and redeploy staging.'

/** Amara asks why staging failed: the agent files a ticket for it, cannot move one that is already done, offers the
 *  studio for the fix, and draws where staging reads its settings (a second view could not be drawn). */
export const LEDGER_DEPLOYS_CHAT: Message[] = [
  buildUserMessage('Why did the staging deploy fail?', { id: 'd-1', created_at: '2026-12-03T11:02:00Z' }),
  buildAssistantMessage('The build reads NEXT_PUBLIC_API_URL, and staging does not set it.', {
    id: 'd-2',
    created_at: '2026-12-03T11:05:00Z',
    content_blocks: [
      { type: 'tool_use', id: 'call-add', name: 'add_task', input: {} },
      { type: 'tool_use', id: 'call-update', name: 'update_task', input: {} },
      {
        type: 'text',
        text: 'The build reads NEXT_PUBLIC_API_URL, and staging does not set it. I filed LDG-131 for it.',
      },
      { type: 'tool_use', id: 'call-offer', name: 'offer_studio', input: { brief: BRIEF } },
      {
        type: 'tool_use',
        id: 'call-canvas',
        name: 'render_canvas',
        input: {
          title: 'Where staging reads its settings',
          canvas_id: 'canvas-staging-env',
          summary: 'Each variable the build reads, and where staging sets it',
        },
      },
      { type: 'tool_use', id: 'call-canvas-failed', name: 'render_canvas', input: { title: 'The deploy timeline' } },
    ],
    tool_cards: {
      'call-add': {
        ok: true,
        tool: 'add_task',
        section: 'tasks',
        key: 'd-207',
        title: 'Set the staging API address',
        written_at: '2026-12-03T11:05:00Z',
      },
      'call-update': { ok: false, message: 'LDG-118 is done, so it stays where it is.' },
      'call-offer': { ok: true, brief: BRIEF },
    },
  }),
]
