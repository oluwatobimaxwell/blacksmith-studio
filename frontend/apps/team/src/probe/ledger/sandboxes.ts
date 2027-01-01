import type { ProjectSandbox, ProjectSandboxes } from '@blacksmith/api'
import { LEDGER } from './ids'

const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000).toISOString()

const computer = (over: Partial<ProjectSandbox>): ProjectSandbox => ({
  id: 'box',
  name: 'box',
  project_id: LEDGER.projectId,
  project_name: 'Ledger',
  state: 'ready',
  is_busy: false,
  busy_with: null,
  busy_since: null,
  holder_kind: 'chat',
  holder_id: 'chat',
  holder_code: '',
  holder_title: '',
  owner_name: 'Nadia',
  agent_slug: '',
  agent_name: '',
  last_used_at: at(4),
  can_free: true,
  free_refusal: '',
  ...over,
})

/** The workspace's agent computers: one working a ticket, one starting, one idle, one busy in a project the reader
 *  cannot open, then two free and one this server holds back. */
export const LEDGER_SANDBOXES: ProjectSandboxes = {
  in_use: 4,
  limit: 6,
  allowance: 7,
  is_full: false,
  sandboxes: [
    computer({
      id: 'box-1',
      is_busy: true,
      busy_with: 'implement',
      agent_slug: 'agent',
      agent_name: 'Agent',
      busy_since: at(12),
      holder_kind: 'ticket',
      holder_code: 'LDG-42',
      holder_title: 'Send invoice reminders',
    }),
    computer({ id: 'box-2', state: 'pending', holder_title: 'Overdue invoices view' }),
    computer({ id: 'box-3', holder_title: 'Match bank payments', owner_name: 'Tomi', last_used_at: at(25) }),
  ],
}
