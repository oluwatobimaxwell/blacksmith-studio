import type { DeployFigures, Deployment, DeployTarget } from '@blacksmith/api'

/** Production's deploys before the live one, newest first: what merged to main this week. */
const EARLIER: [sha: string, message: string, at: string, trigger: Deployment['trigger']][] = [
  ['5e8a0d7', 'Late fee on overdue invoices (#198)', '2026-11-30T16:22:00Z', 'merge'],
  ['c19b6f3', 'Fix rounding on split payments (#199)', '2026-11-29T11:48:00Z', 'merge'],
  ['82fd4e1', 'Client portal: download receipts (#194)', '2026-11-28T15:31:00Z', 'button'],
  ['3a7c2b9', 'Bump Stripe to 11.1 (#196)', '2026-11-27T10:05:00Z', 'merge'],
]

/** A target's deploys, newest first: the one on it now, then production's earlier ones. */
export function deployHistory(target: DeployTarget): Deployment[] {
  const latest = target.latest
  if (!latest) return []
  if (target.kind !== 'production') return [latest]
  return [
    latest,
    ...EARLIER.map(([sha, message, at, trigger]) => ({
      ...latest,
      id: `deploy-${sha}`,
      commit_sha: sha,
      commit_message: message,
      trigger,
      started_by: trigger === 'button' ? 'Kenji Watanabe' : '',
      created_at: new Date(Date.parse(at) - 198_000).toISOString(),
      finished_at: at,
    })),
  ]
}

const FIGURES: DeployFigures = {
  deploys: 46,
  per_week: 10.7,
  finished: 45,
  failed: 1,
  failure_rate: 2.2,
  go_live_median_seconds: 212,
  go_live_p90_seconds: 340,
  restore_median_seconds: 540,
  restores: 1,
  is_down: false,
}
const BEFORE: DeployFigures = {
  deploys: 31,
  per_week: 7.2,
  finished: 30,
  failed: 2,
  failure_rate: 6.7,
  go_live_median_seconds: 296,
  go_live_p90_seconds: 470,
  restore_median_seconds: 1_260,
  restores: 2,
  is_down: false,
}

/** How production delivered over a window: the last 30 days better than the 30 before. */
export function deployFigures(dateTo: string | null): DeployFigures {
  return dateTo && Date.parse(dateTo) < Date.parse('2026-11-15') ? BEFORE : FIGURES
}

const container = (service: string, replica: number, ports: string[] = []) => ({
  name: `ledger_${service}.${replica}`,
  service,
  image: `ghcr.io/ledger-team/ledger-${service}:9c41b2e`,
  state: 'running',
  health: 'healthy',
  started_at: '2026-12-01T17:04:10Z',
  ports,
  exposed: [],
})

/** What a deploy is running: each service's containers, healthy, and the last of their logs. */
export const LEDGER_RUNTIME = {
  containers: [
    container('web', 1, ['80/tcp']),
    container('web', 2, ['80/tcp']),
    container('api', 1, ['8000/tcp']),
    container('api', 2, ['8000/tcp']),
    container('api', 3, ['8000/tcp']),
    container('worker', 1),
    container('worker', 2),
  ],
  is_server_online: true,
  reported_at: '2026-12-02T09:29:40Z',
  lines: [
    'web-1  | 172.18.0.1 - "GET / HTTP/1.1" 200 1132',
    'api-2  | GET /api/invoices/?status=overdue 200 41ms',
    'api-2  | GET /api/clients/ 200 22ms',
    'api-2  | GET /api/dashboard/cash-expected/ 200 64ms',
    'worker-1  | invoices.tasks.send_due_reminders received',
    'api-2  | POST /api/payments/webhook/ 200 18ms',
    'worker-1  | invoices.tasks.send_due_reminders succeeded in 1.82s: 12 sent',
    'api-2  | GET /api/invoices/INV-0422/ 200 19ms',
    'api-2  | POST /api/invoices/INV-0422/remind/ 202 33ms',
    'worker-1  | invoices.tasks.send_reminder[INV-0422] succeeded in 0.41s',
    'api-2  | GET /pay/9f2c41/ 200 27ms',
    'api-2  | POST /api/payments/checkout/ 201 212ms',
    'api-2  | POST /api/payments/webhook/ 200 21ms',
    'worker-1  | payments.tasks.mark_paid[INV-0392] succeeded in 0.08s',
  ],
  cursor: 14,
  skipped: 0,
}
