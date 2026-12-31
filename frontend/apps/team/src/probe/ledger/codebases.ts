import type { ChatCodebase } from '@blacksmith/api'

/** The project's one repository, which every chat works in. */
export const LEDGER_CODEBASES: ChatCodebase[] = [
  { id: null, key: '', kind: 'repository', name: 'ledger', on_chat: true, logo_url: '' },
]

/** The app the dispute desk chat made, beside the repository. */
export const DISPUTE_DESK_CODEBASE: ChatCodebase = {
  id: 'app-dispute-desk',
  key: 'ledger.dispute-desk',
  kind: 'app',
  name: 'Dispute Desk',
  on_chat: true,
  logo_url: '',
}
