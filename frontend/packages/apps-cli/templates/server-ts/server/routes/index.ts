import type { AppRoute } from '@blacksmith/apps-sdk/server'
import { getTicketNote } from './get-ticket-note'
import { getTicketSummary } from './get-ticket-summary'
import { saveTicketNote } from './save-ticket-note'

export const routes: AppRoute[] = [getTicketSummary, getTicketNote, saveTicketNote]
