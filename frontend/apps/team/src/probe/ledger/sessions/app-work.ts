import { buildTicketChat, type StepSpec, type TicketChat } from '../ticket-chat'
import { projectSession } from './project-session'

const APP = 'ledger.dispute-desk'
const BRANCH = 'feat/dispute-desk'
const app = (tool: string, extra: object = {}) => JSON.stringify({ tool, id: APP, ...extra })
const work = (line: string): StepSpec => ({ kind: 'app', line: app('work', { line }) })

/** Amara's chat building a small app on Ledger: made, then changed twice, once over a session that stopped. */
export const APP_WORK_SESSION = projectSession({
  id: 'session-app',
  kind: 'agent',
  agent: 'maya',
  title: 'A desk for invoice disputes',
  branch: BRANCH,
  pr: null,
  updatedAt: '2026-12-02T11:30:00Z',
})

const CHAT = buildTicketChat({
  taskId: 'session-app',
  owner: 'amara',
  teammate: 'maya',
  branch: BRANCH,
  turns: [
    {
      asked: 'Make an app where finance can log invoice disputes and see which are still open.',
      at: '10:02',
      state: 'succeeded',
      steps: [
        {
          kind: 'ask',
          ref: 'call-ask-look',
          line: JSON.stringify({
            questions: [
              {
                header: 'Look',
                question: 'How should the list show a dispute that is past its reply date?',
                options: [
                  { label: 'A red date (Recommended)', description: 'The reply date turns red, nothing else changes.' },
                  { label: 'Its own group', description: 'Overdue disputes move to a group at the top.' },
                  { label: 'A badge', description: 'An "Overdue" badge beside the amount.' },
                ],
              },
            ],
          }),
        },
        {
          kind: 'answer',
          line: JSON.stringify({
            question: 'call-ask-look',
            answers: { 'How should the list show a dispute that is past its reply date?': 'A red date (Recommended)' },
          }),
        },
        { kind: 'app', line: app('start_app', { name: 'Dispute Desk' }), ref: 'call-start' },
        work('reading `apps/ledger.dispute-desk/ui/app.tsx`'),
        work('editing `apps/ledger.dispute-desk/ui/app.tsx`'),
        work('writing `apps/ledger.dispute-desk/ui/dispute-list.tsx`'),
        work('running `npx tsc --noEmit`'),
        work('running `blacksmith-apps bundle`'),
        {
          kind: 'said',
          line: 'Dispute Desk is made: a list of disputes with their invoice, amount and who raised them, open ones first, and a form to log a new one. `tsc --noEmit` and `blacksmith-apps bundle` pass.',
        },
      ],
    },
    {
      asked: 'Use the app icon in the sidebar.',
      at: '11:03',
      state: 'failed',
      ended: 'The session stopped responding, so a new one is carrying on from where it got to.',
      steps: [
        work('reading `apps/ledger.dispute-desk/ui/sidebar.tsx`'),
        work('editing `apps/ledger.dispute-desk/ui/sidebar.tsx`'),
      ],
    },
    {
      asked: '',
      at: '11:26',
      state: 'succeeded',
      continues: 1,
      steps: [
        work('reading `apps/ledger.dispute-desk/ui/sidebar.tsx`'),
        work('running `npx tsc --noEmit`'),
        work('running `blacksmith-apps bundle`'),
        {
          kind: 'said',
          line: 'Picked up after the sidebar change: the sidebar shows `ui/icon.png` as the app icon, in place of the letter. `tsc --noEmit` and `blacksmith-apps bundle` pass.',
        },
      ],
    },
  ],
  outputs: {
    'call-start': JSON.stringify({ app_id: 'app-dispute-desk', name: 'Dispute Desk', message: 'Made.' }),
  },
})

export const APP_WORK_CHATS: Record<string, TicketChat> = { 'session-app': CHAT }
