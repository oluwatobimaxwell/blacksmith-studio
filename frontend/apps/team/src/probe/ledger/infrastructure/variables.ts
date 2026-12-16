import type { PreviewVariable, ResolvedVariable, TargetVariableListing } from '@blacksmith/api'
import { LEDGER_ENVIRONMENTS } from '../environments'

const variable = (
  key: string,
  value: string | null,
  target: PreviewVariable['target'] = 'compose',
  isSecret = false,
): PreviewVariable => ({
  id: `var-${key}`,
  target,
  key,
  value: isSecret ? null : value,
  is_secret: isSecret,
  updated_at: '2026-11-28T14:10:00Z',
})

/** What every environment reads, and what each one sets for itself on top: its own addresses, by reference. */
const SHARED = [
  variable('DJANGO_SETTINGS_MODULE', 'ledger.settings.deployed', 'backend'),
  variable('STRIPE_SECRET_KEY', null, 'backend', true),
  variable('POSTMARK_TOKEN', null, 'backend', true),
  variable('CELERY_BROKER_URL', 'redis://redis:6379/0', 'backend'),
]

function own(environment: string): PreviewVariable[] {
  return [
    variable('ALLOWED_HOSTS', '{env.configs.services.api.host}', 'backend'),
    variable('GUNICORN_BIND', '0.0.0.0:{env.configs.services.api.target_port}', 'backend'),
    variable('VITE_API_URL', '{env.configs.services.api.url}', 'frontend'),
    variable('DATABASE_URL', null, 'backend', true),
    variable('SENTRY_ENVIRONMENT', '{env.configs.name}', 'backend'),
    ...(environment === 'env-production' ? [variable('GUNICORN_WORKERS', '4', 'backend')] : []),
  ]
}

const HOSTS: Record<string, string> = {
  'env-production': 'api.app.useledger.io',
  'env-staging': 'api.staging.useledger.io',
  'env-ldg-106': 'api.ldg-106.preview.useledger.io',
  'env-ldg-105': 'api.ldg-105.preview.useledger.io',
}

export function ledgerVariables(environment: string): TargetVariableListing {
  return { shared: SHARED, own: own(environment) }
}

/** Those that refer to something, each worked out as the server would. */
export function ledgerResolvedVariables(environment: string): ResolvedVariable[] {
  const host = HOSTS[environment] ?? ''
  const values: Record<string, string> = {
    ALLOWED_HOSTS: host,
    GUNICORN_BIND: '0.0.0.0:8000',
    VITE_API_URL: `https://${host}`,
    SENTRY_ENVIRONMENT: LEDGER_ENVIRONMENTS.find((each) => each.id === environment)?.label ?? '',
  }
  return [...SHARED, ...own(environment)]
    .filter((each) => each.value?.includes('{env.'))
    .map((each) => ({
      key: each.key,
      value: values[each.key] ?? each.value ?? '',
      problem: '',
      is_hidden: each.is_secret,
    }))
}
