import { getTicketNote } from './get-ticket-note.js'
import { getTicketSummary } from './get-ticket-summary.js'
import { saveTicketNote } from './save-ticket-note.js'

export const routes = [getTicketSummary, getTicketNote, saveTicketNote]
