import type { ProjectDocument, ProjectSession, SessionTicket } from '@blacksmith/api'
import { WEBHOOKS_ARTIFACT } from '../artifacts'
import { bankFeedSpec } from '../chats/bank-feed'
import { CHECKLIST, invoicePdfSpec } from '../chats/invoice-pdf'
import { overdueViewChat } from '../chats/overdue-view'
import { remindersSpec } from '../chats/reminders'
import { stripeLinkSpec } from '../chats/stripe-link'
import { webhooksSpec } from '../chats/webhooks'
import { isOnFlow } from '../delivery-mode'
import { onFlow } from '../flow-stages'
import { buildTicketChat, type TicketChat } from '../ticket-chat'
import { LEDGER_TICKETS } from '../tickets'
import { projectSession } from './project-session'

/** A codebase chat that works tickets. */
interface TicketSession {
  session: ProjectSession
  chat: TicketChat
  /** The tickets it works, by id. */
  tickets: string[]
  /** The artifacts its agent wrote or changed. */
  artifacts: ProjectDocument[]
}

interface TicketSessionSpec {
  id: string
  title: string
  branch: string
  pr?: number
  updatedAt: string
  tickets: string[]
  artifacts?: ProjectDocument[]
  chat: TicketChat
}

const ticketSession = ({
  id,
  title,
  branch,
  pr,
  updatedAt,
  tickets,
  artifacts = [],
  chat,
}: TicketSessionSpec): TicketSession => ({
  session: projectSession({ id, kind: 'agent', agent: 'agent', title, branch, pr: pr ?? null, updatedAt }),
  chat,
  tickets,
  artifacts,
})

export const REMINDERS_SESSION_ID = 'session-reminders'
export const WEBHOOKS_SESSION_ID = 'session-webhooks'

/** The invoice PDF's checklist, each case naming the ticket it checks. */
const INVOICE_PDF_CHECKLIST = {
  ...CHECKLIST,
  cases: CHECKLIST.cases.map((each) => ({ ...each, ticket_code: 'LDG-105' })),
}

/** The chats working Sprint 7's tickets, newest first. */
const TICKET_SESSIONS: TicketSession[] = [
  ticketSession({
    id: REMINDERS_SESSION_ID,
    title: 'Send invoice reminders on a schedule',
    branch: 'ldg-101',
    updatedAt: '2026-12-02T09:29:00Z',
    tickets: ['t-101', 't-109'],
    chat: buildTicketChat(remindersSpec(REMINDERS_SESSION_ID)),
  }),
  ticketSession({
    id: 'session-stripe-link',
    title: 'Pay any invoice from a Stripe link',
    branch: 'ldg-102',
    pr: 214,
    updatedAt: '2026-12-02T09:28:00Z',
    tickets: ['t-102'],
    chat: buildTicketChat(stripeLinkSpec('session-stripe-link')),
  }),
  ticketSession({
    id: 'session-overdue-view',
    title: 'Overdue invoices view',
    branch: 'ldg-106',
    pr: 212,
    updatedAt: '2026-12-02T09:20:00Z',
    tickets: ['t-106'],
    chat: overdueViewChat('session-overdue-view'),
  }),
  ticketSession({
    id: 'session-bank-feed',
    title: 'Match bank payments to invoices',
    branch: 'ldg-103',
    updatedAt: '2026-12-02T09:10:00Z',
    tickets: ['t-103'],
    chat: buildTicketChat(bankFeedSpec('session-bank-feed')),
  }),
  ticketSession({
    id: 'session-invoice-pdf',
    title: 'Put the client logo on the invoice PDF',
    branch: 'ldg-105',
    pr: 211,
    updatedAt: '2026-12-02T09:00:00Z',
    tickets: ['t-105'],
    chat: buildTicketChat({ ...invoicePdfSpec('session-invoice-pdf'), qa: INVOICE_PDF_CHECKLIST }),
  }),
  ticketSession({
    id: WEBHOOKS_SESSION_ID,
    title: 'Retry failed payment webhooks',
    branch: 'ldg-110',
    updatedAt: '2026-12-01T17:00:00Z',
    tickets: ['t-110'],
    artifacts: [WEBHOOKS_ARTIFACT],
    chat: buildTicketChat(webhooksSpec(WEBHOOKS_SESSION_ID)),
  }),
]

export const TICKET_CHAT_SESSIONS = TICKET_SESSIONS.map((each) => each.session)

export const TICKET_SESSION_CHATS: Record<string, TicketChat> = Object.fromEntries(
  TICKET_SESSIONS.map((each) => [each.session.id, each.chat]),
)

/** The ids of the chats that work a ticket. */
export const sessionsWorking = (taskId: string) =>
  TICKET_SESSIONS.filter((each) => each.tickets.includes(taskId)).map((each) => each.session.id)

/** The artifacts a chat's agent wrote or changed. */
export const artifactsWrittenIn = (sessionId: string) =>
  TICKET_SESSIONS.find((each) => each.session.id === sessionId)?.artifacts ?? []

/** The tickets a chat works, as the app lists them. */
export function sessionTickets(sessionId: string): SessionTicket[] {
  const ids = TICKET_SESSIONS.find((each) => each.session.id === sessionId)?.tickets ?? []
  const tickets = LEDGER_TICKETS.filter((ticket) => ids.includes(ticket.id))
  return (isOnFlow() ? tickets.map(onFlow) : tickets).map((ticket) => ({
    id: `${sessionId}-${ticket.id}`,
    task_id: ticket.id,
    code: ticket.code,
    title: ticket.title,
    status: ticket.status,
    added_at: '2026-12-02T08:20:00Z',
    pr_number: ticket.github_pr_number ?? null,
    pr_url: ticket.github_pr_url || null,
    pr_branch: null,
  }))
}
