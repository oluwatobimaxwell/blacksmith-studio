import { MessageSquare, Server, Ticket } from 'lucide-react'

/** The glyph a sandbox's row starts with: what it runs for. */
export const HOLDER_ICON = { chat: MessageSquare, ticket: Ticket, project: Server } as const
