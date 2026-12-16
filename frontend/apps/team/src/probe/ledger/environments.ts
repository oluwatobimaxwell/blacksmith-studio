import type { Deployment, Environment } from '@blacksmith/api'

/** LDG-106's feature environment: the stand-in Ledger page, which the capture browser resolves to the probe's own
 *  server, so the Design page can frame it at an address that reads like a real one. */
export const PROBE_SITE_URL = 'http://ldg-106.preview.useledger.io/overdue'

interface EnvironmentSpec {
  id: string
  kind: Environment['kind']
  label: string
  branch?: string
  url: string
  sha: string
  message: string
  trigger: Deployment['trigger']
  at: string
}

function environment(spec: EnvironmentSpec): Environment {
  const deployment: Deployment = {
    id: `deploy-${spec.id}`,
    environment: spec.id,
    state: 'succeeded',
    stage: '',
    stage_service: '',
    copies_staging_data: spec.kind === 'feature',
    trigger: spec.trigger,
    started_by: spec.trigger === 'button' ? 'Amara Okafor' : '',
    branch: spec.branch ?? 'main',
    commit_sha: spec.sha,
    commit_message: spec.message,
    url: spec.url,
    addresses: [{ service: 'web', url: spec.url }],
    error: '',
    machine_name: spec.kind === 'production' ? 'ledger-prod-1' : 'ledger-shared-1',
    created_at: new Date(Date.parse(spec.at) - 212_000).toISOString(),
    finished_at: spec.at,
  }
  return {
    id: spec.id,
    kind: spec.kind,
    branch: spec.branch ?? '',
    label: spec.label,
    taken_down_at: null,
    latest: deployment,
    live: deployment,
    runtime: { state: 'running', detail: '' },
  }
}

/** Ledger's environments: production and staging from `main`, and a feature environment for each ticket in review. */
export const LEDGER_ENVIRONMENTS: Environment[] = [
  environment({
    id: 'env-production',
    kind: 'production',
    label: 'Production',
    url: 'https://app.useledger.io',
    sha: '9c41b2e',
    message: 'Export invoices to CSV (#201)',
    trigger: 'button',
    at: '2026-12-01T17:05:00Z',
  }),
  environment({
    id: 'env-staging',
    kind: 'staging',
    label: 'Staging',
    url: 'https://staging.useledger.io',
    sha: 'e07d5a1',
    message: 'Cash expected this month, on the dashboard (#207)',
    trigger: 'merge',
    at: '2026-12-02T08:41:00Z',
  }),
  environment({
    id: 'env-ldg-106',
    kind: 'feature',
    label: 'LDG-106',
    branch: 'ldg-106',
    url: PROBE_SITE_URL,
    sha: '4be19f0',
    message: 'Overdue invoices view',
    trigger: 'push',
    at: '2026-12-02T09:08:00Z',
  }),
  environment({
    id: 'env-ldg-105',
    kind: 'feature',
    label: 'LDG-105',
    branch: 'ldg-105',
    url: 'https://ldg-105.preview.useledger.io',
    sha: 'a41c9e2',
    message: "Invoice PDF with the client's logo",
    trigger: 'push',
    at: '2026-12-02T08:37:00Z',
  }),
]
