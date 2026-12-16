import type { ProjectSession, ServerCommand } from '@blacksmith/api'
import { buildTicketChat, type TicketChat } from '../ticket-chat'
import { projectSession } from './project-session'

const DOCKER_STATS = 'docker stats --no-stream --format "table {{.Name}}\\t{{.CPUPerc}}\\t{{.MemUsage}}"'

/** Amara's chats about Infrastructures, newest first; the memory one opens in the studio too. */
export const DEVOPS_SESSIONS: ProjectSession[] = [
  projectSession({
    id: 'session-memory',
    kind: 'agent',
    agent: 'yusuf',
    title: 'Memory on ledger-prod-3',
    branch: '',
    pr: null,
    updatedAt: '2026-12-02T09:27:00Z',
  }),
  projectSession({
    id: 'session-staging-db',
    kind: 'devops',
    agent: 'yusuf',
    title: 'Copy production data to staging',
    branch: '',
    pr: null,
    updatedAt: '2026-12-01T15:10:00Z',
  }),
]

/** The current one: the agent reads the server's readings, then asks to look inside its containers. */
const MEMORY_CHAT = buildTicketChat({
  taskId: 'session-memory',
  owner: 'amara',
  teammate: 'yusuf',
  branch: '',
  turns: [
    {
      asked: "ledger-prod-3's memory has been climbing since yesterday's deploy. What is using it?",
      at: '09:24',
      state: 'running',
      steps: [
        { line: 'reading the readings of `ledger-prod-3` over 24 hours' },
        { line: 'reading the services placed on `ledger-prod-3`' },
        {
          kind: 'said',
          line: 'Memory went from 48% to 72% after 17:05 yesterday, when Export invoices to CSV went live. The worker runs on this server, and the export runs there. I want to see which container holds it.',
        },
        {
          kind: 'permit',
          line: JSON.stringify({
            command: DOCKER_STATS,
            why: 'Lists each container on ledger-prod-3 with its CPU and memory, once. It reads only, and changes nothing.',
          }),
        },
      ],
    },
  ],
})

/** The agent works on the project's servers, not on a machine of its own: the chat shows none. */
export const DEVOPS_CHATS: Record<string, TicketChat> = {
  'session-memory': { ...MEMORY_CHAT, machines: { ...MEMORY_CHAT.machines, machines: [] } },
}

/** What each chat asked to run on a server, and how it stands. */
export const DEVOPS_COMMANDS: Record<string, ServerCommand[]> = {
  'session-memory': [
    { id: 'cmd-docker-stats', command: DOCKER_STATS, state: 'waiting', output: '', exit_code: null, error: '' },
  ],
}
