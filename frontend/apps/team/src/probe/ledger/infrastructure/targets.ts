import type {
  ComposeService,
  DeploySetup,
  DeployTarget,
  Environment,
  ProjectBranch,
  TargetOverrides,
} from '@blacksmith/api'
import { LEDGER_ENVIRONMENTS } from '../environments'
import { LEDGER } from '../ids'
import {
  LEDGER_INFRASTRUCTURE_CHOICES,
  LEDGER_INFRASTRUCTURES,
  PRODUCTION_INFRASTRUCTURE,
  SHARED_INFRASTRUCTURE,
} from './servers'

/** Production runs more of each service, held to its share of the servers, replaced one at a time. */
const PRODUCTION_OVERRIDES: TargetOverrides = {
  replicas: { api: 3, web: 2, worker: 2 },
  resources: {
    api: { cpus: 1, memory_mb: 1024, cpus_reserved: 0.5, memory_mb_reserved: 512 },
    worker: { cpus: 1, memory_mb: 2048 },
  },
  rolling_update: { parallelism: 1, delay_seconds: 15, rollback: true },
  health_wait_seconds: 45,
}

function deployTarget(environment: Environment, infrastructure: string, overrides: TargetOverrides = {}): DeployTarget {
  const servers = LEDGER_INFRASTRUCTURES.find((each) => each.id === infrastructure)?.nodes ?? []
  return {
    id: environment.id,
    name: environment.label,
    kind: environment.kind,
    branch: environment.branch || 'main',
    infrastructure,
    overrides,
    needs_redeploy: false,
    removal: { servers: [], removes_servers: false },
    deploy_refusal: '',
    latest: environment.latest,
    live: environment.live,
    runtime: environment.runtime,
    servers: { infrastructure, total: servers.length, online: servers.length },
    created_at: '2026-10-14T10:05:00Z',
  }
}

/** Ledger's environments as Infrastructures reads them: production on its own three servers, the rest sharing one. */
export const LEDGER_TARGETS: DeployTarget[] = LEDGER_ENVIRONMENTS.map((environment) =>
  environment.kind === 'production'
    ? deployTarget(environment, PRODUCTION_INFRASTRUCTURE, PRODUCTION_OVERRIDES)
    : deployTarget(environment, SHARED_INFRASTRUCTURE),
)

export const LEDGER_SETUP: DeploySetup = {
  production_target: 'env-production',
  staging_target: 'env-staging',
  feature_target: 'env-ldg-106',
  targets: LEDGER_TARGETS,
  compose_file: 'docker-compose.yml',
  web_services: [
    { service: 'web', port: 80 },
    { service: 'api', port: 8000 },
  ],
  infrastructures: LEDGER_INFRASTRUCTURE_CHOICES,
  addresses_ready: true,
  can_manage: true,
  workspace_id: LEDGER.workspaceId,
  can_link_machines: true,
  repo_full_name: 'ledger-team/ledger',
}

const service = (name: string, port: number | null, target: number | null): ComposeService => ({
  name,
  port,
  ports: port && target ? [{ published: port, target }] : [],
  main_address: port ? `${name}.app.useledger.io` : '',
  address: port ? `${name}.useledger.io` : '',
})

/** What docker-compose.yml defines. */
export const LEDGER_COMPOSE_SERVICES: ComposeService[] = [
  service('web', 80, 80),
  service('api', 8000, 8000),
  service('worker', null, null),
  service('db', null, null),
  service('redis', null, null),
]

export const LEDGER_BRANCHES: ProjectBranch[] = [
  { name: 'main', commit_sha: '9c41b2e', is_default: true, is_protected: true },
  { name: 'ldg-106', commit_sha: '4be19f0', is_default: false, is_protected: false },
  { name: 'ldg-105', commit_sha: 'a41c9e2', is_default: false, is_protected: false },
  { name: 'ldg-101', commit_sha: '7d20c3a', is_default: false, is_protected: false },
]
