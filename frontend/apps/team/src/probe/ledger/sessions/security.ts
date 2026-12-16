import { buildTicketChat, type TicketChat } from '../ticket-chat'
import { SECURITY_FIX_SPEC, SECURITY_SESSION_ID } from '../chats/security-fix'
import { projectSession } from './project-session'

/** Amara's chat fixing two threats this morning's scan found. */
export const SECURITY_SESSION = projectSession({
  id: SECURITY_SESSION_ID,
  kind: 'agent',
  agent: 'agent',
  title: 'Fix the Stripe key and the raw SQL',
  branch: SECURITY_FIX_SPEC.branch,
  pr: SECURITY_FIX_SPEC.pr?.number ?? null,
  updatedAt: '2026-12-02T08:55:00Z',
})

export const SECURITY_CHATS: Record<string, TicketChat> = { [SECURITY_SESSION_ID]: buildTicketChat(SECURITY_FIX_SPEC) }
