import type { ChatCodebase } from '@blacksmith/api'

/** The project's one repository, which every chat works in. */
export const LEDGER_CODEBASES: ChatCodebase[] = [
  { id: null, key: '', kind: 'repository', name: 'ledger', on_chat: true, logo_url: '' },
]
