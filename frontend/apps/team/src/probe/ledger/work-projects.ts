import type { EnvironmentGlance, WorkProjectListing } from '@blacksmith/api'
import { LEDGER } from './ids'
import { LEDGER_TARGETS } from './infrastructure/targets'

/** An environment as a glance at it: where it runs, and what is live there. */
const glance = ({
  id,
  name,
  kind,
  infrastructure,
  needs_redeploy,
  deploy_refusal,
  latest,
  live,
  runtime,
}: EnvironmentGlance): EnvironmentGlance => ({
  id,
  name,
  kind,
  infrastructure,
  needs_redeploy,
  deploy_refusal,
  latest,
  live,
  runtime,
})

/** Another project's environment, live and well, or failing its health checks. */
function otherEnvironment(
  id: string,
  name: string,
  kind: EnvironmentGlance['kind'],
  state: EnvironmentGlance['runtime']['state'],
): EnvironmentGlance {
  const [production] = LEDGER_TARGETS
  return {
    ...glance(production!),
    id,
    name,
    kind,
    infrastructure: 'infra-shared',
    runtime: { state, detail: state === 'degraded' ? '1 of 2 containers failing health checks' : '' },
  }
}

const NO_PULL_REQUESTS = { approved: 0, changes: 0, review: 0, draft: 0 }

/** The workspace's projects: Ledger itself mid-sprint, and two others the team runs. */
export const LEDGER_WORK_PROJECTS: WorkProjectListing[] = [
  {
    id: LEDGER.projectId,
    name: 'Ledger',
    last_activity: '2026-12-02T09:40:00Z',
    sprint: {
      id: LEDGER.sprintId,
      name: 'Invoices that pay themselves',
      number: 7,
      end_date: '2026-12-11',
      health: 'on_track',
      tasks_done: 6,
      tasks_total: 16,
    },
    environments: LEDGER_TARGETS.map(glance),
    pull_requests: { approved: 2, changes: 1, review: 3, draft: 1 },
    status: 'active',
    setup_complete: true,
    is_member: true,
  },
  {
    id: 'ledger-mobile',
    name: 'Ledger Mobile',
    last_activity: '2026-12-01T16:05:00Z',
    sprint: {
      id: 'm3',
      name: 'Offline receipts',
      number: 3,
      end_date: '2026-12-09',
      health: 'at_risk',
      tasks_done: 4,
      tasks_total: 11,
    },
    environments: [
      otherEnvironment('env-mobile-api', 'Production', 'production', 'running'),
      otherEnvironment('env-mobile-staging', 'Staging', 'staging', 'degraded'),
    ],
    pull_requests: { ...NO_PULL_REQUESTS, review: 2 },
    status: 'active',
    setup_complete: true,
    is_member: true,
  },
  {
    id: 'ledger-site',
    name: 'Ledger Website',
    last_activity: '2026-11-28T11:20:00Z',
    sprint: null,
    environments: [otherEnvironment('env-site', 'Production', 'production', 'running')],
    pull_requests: NO_PULL_REQUESTS,
    status: 'active',
    setup_complete: true,
    is_member: false,
  },
]
