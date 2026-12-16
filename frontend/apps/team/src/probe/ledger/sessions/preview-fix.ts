import type { AgentProposal, DeploymentDetail, Environment } from '@blacksmith/api'
import { buildTicketChat, type TicketChat } from '../ticket-chat'
import { projectSession } from './project-session'

const BRANCH = 'feat/client-portal'
const SITE = 'https://feat-client-portal.preview.useledger.io'
const call = (tool: string, extra: object = {}) => JSON.stringify({ tool, why: '', ...extra })

/** Amara's chat getting the client portal showing in Previews. */
export const PREVIEW_FIX_SESSION = projectSession({
  id: 'session-preview',
  kind: 'agent',
  agent: 'maya',
  title: 'Get the client portal showing',
  branch: BRANCH,
  pr: null,
  updatedAt: '2026-12-02T09:30:00Z',
})

/** The first deploy, which failed at the build, then the second, live. */
export const PREVIEW_FIX_FAILED: DeploymentDetail = {
  id: 'deploy-portal-1',
  environment: 'env-portal',
  state: 'failed',
  stage: 'build',
  stage_service: 'web',
  copies_staging_data: false,
  trigger: 'agent',
  started_by: 'Amara Okafor',
  branch: BRANCH,
  commit_sha: '5d2e7a0',
  commit_message: 'Client portal: invoice list',
  url: '',
  addresses: [],
  error: 'npm run build exited 1',
  machine_name: 'ledger-shared-1',
  created_at: '2026-12-02T09:20:00Z',
  finished_at: '2026-12-02T09:21:10Z',
  log: '',
  log_cursor: 0,
}

export const PREVIEW_FIX_ENVIRONMENT: Environment = {
  id: 'env-portal',
  kind: 'feature',
  branch: BRANCH,
  label: 'feat/client-portal',
  taken_down_at: null,
  runtime: { state: 'running', detail: '' },
  latest: {
    id: 'deploy-portal-2',
    environment: 'env-portal',
    state: 'succeeded',
    stage: 'live',
    stage_service: '',
    copies_staging_data: false,
    trigger: 'agent',
    started_by: 'Amara Okafor',
    branch: BRANCH,
    commit_sha: '8a1f3c9',
    commit_message: 'Client portal: set NEXT_PUBLIC_API_URL',
    url: SITE,
    addresses: [{ service: 'web', url: SITE }],
    error: '',
    machine_name: 'ledger-shared-1',
    created_at: '2026-12-02T09:24:00Z',
    finished_at: '2026-12-02T09:26:30Z',
  },
  live: null,
}

const HEALTH = [
  'ledger-shared-1 (runs Staging, Feature): online, runner 1.6.2',
  '  4 CPUs, load 0.42, disk 3.1 GB free of 80 GB, 9 containers running',
  '  problem: disk almost full: 3.1 GB free of 80 GB',
  'ledger-prod-1 (runs Production): online, runner 1.6.2',
  '  8 CPUs, load 1.10, disk 112.4 GB free of 160 GB, 6 containers running',
  '  no problems seen',
].join('\n')

const CHAT = buildTicketChat({
  taskId: 'session-preview',
  owner: 'amara',
  teammate: 'maya',
  branch: BRANCH,
  turns: [
    {
      asked: '/fix-preview',
      at: '09:18',
      state: 'succeeded',
      steps: [
        { kind: 'preview', line: call('check_preview'), ref: 'call-check-1' },
        { kind: 'preview', line: call('server_health'), ref: 'call-health' },
        {
          kind: 'said',
          line: 'There is no site for this branch yet, and the shared server has room for one. Deploying it.',
        },
        { kind: 'preview', line: call('watch_deploy', { deployment_id: 'deploy-portal-1' }), ref: 'call-watch' },
        {
          kind: 'said',
          line: 'The build stopped: the app reads `NEXT_PUBLIC_API_URL`, which feature environments do not set. I fixed the fallback and pushed.',
        },
        { kind: 'preview', line: call('deploy_branch'), ref: 'call-deploy' },
        { kind: 'preview', line: call('check_preview'), ref: 'call-check-2' },
        {
          kind: 'said',
          line: 'It is live, but it sends `X-Frame-Options: DENY`, so the studio cannot show it. I can change that for feature environments only.',
        },
      ],
    },
  ],
  outputs: {
    'call-check-1':
      'No test environment is set, and this branch is not on a feature environment, so there is no site to show.',
    'call-health': HEALTH,
    'call-watch':
      'Deploy deploy-portal-1 failed while it was at build (web). Why: npm run build exited 1\nIts last lines:\n> next build\nError: NEXT_PUBLIC_API_URL is not set\n    at loadConfig (next.config.mjs:4:11)\nnpm ERR! code 1',
    'call-deploy': `Deploy deploy-portal-2 succeeded: ${BRANCH} at 8a1f3c9 is live at ${SITE}.`,
    'call-check-2': `${SITE} answered 200. It refuses to be shown in the studio (https://studio.useledger.io). The headers that refuse it: x-frame-options: DENY.`,
  },
})

export const PREVIEW_FIX_CHATS: Record<string, TicketChat> = { 'session-preview': CHAT }

/** What the agent proposed at the end of the turn, waiting on Amara. */
export const PREVIEW_FIX_PROPOSALS: AgentProposal[] = [
  {
    id: 'proposal-frame',
    run_id: 'run-session-preview-1',
    title: 'Let the studio show feature environments',
    why: 'The site sends X-Frame-Options: DENY. Feature environments should let the studio frame them; production keeps it.',
    changes: [
      { kind: 'set_variable', summary: 'Set FRAME_ANCESTORS on Feature to https://studio.useledger.io' },
      { kind: 'deploy_branch', summary: 'Deploy feat/client-portal again' },
    ],
    state: 'waiting',
    result: '',
    deployment_id: null,
    created_at: '2026-12-02T09:27:00Z',
    decided_at: null,
  },
]
