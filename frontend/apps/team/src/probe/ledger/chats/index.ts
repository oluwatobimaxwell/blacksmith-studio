import type { TicketChat } from '../ticket-chat'
import { BANK_FEED_CHAT } from './bank-feed'
import { INVOICE_PDF_CHAT } from './invoice-pdf'
import { OVERDUE_VIEW_CHAT } from './overdue-view'
import { REMINDERS_CHAT } from './reminders'
import { STRIPE_LINK_CHAT } from './stripe-link'

/** The tickets whose chats have begun, by the ticket. */
export const TICKET_CHATS: Record<string, TicketChat> = {
  't-101': REMINDERS_CHAT,
  't-102': STRIPE_LINK_CHAT,
  't-103': BANK_FEED_CHAT,
  't-105': INVOICE_PDF_CHAT,
  't-106': OVERDUE_VIEW_CHAT,
}
