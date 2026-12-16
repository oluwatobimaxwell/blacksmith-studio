import type { Conversation } from '@blacksmith/api'
import { PROJECT_ID } from './projects'

export const CONVERSATION_ID = 'conversation-uuid-1'

export function buildConversation(overrides: Partial<Conversation> = {}): Conversation {
  return {
    id: CONVERSATION_ID,
    kind: 'onboarding',
    title: '',
    project: PROJECT_ID,
    last_message_at: '2026-05-13T00:00:00Z',
    created_at: '2026-05-13T00:00:00Z',
    updated_at: '2026-05-13T00:00:00Z',
    participants: [],
    capabilities: {
      can_archive: { state: true, reason: '' },
      can_clear: { state: true, reason: '' },
    },
    ...overrides,
  } as Conversation
}
