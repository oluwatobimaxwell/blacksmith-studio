import { StudioScreen } from '@blacksmith/apps-sdk/screen'
import { showTicketSummary } from '../views/show-ticket-summary.js'

const studio = await StudioScreen.connect()
showTicketSummary(document.getElementById('status'), await studio.server.get('ticket-summary'))
