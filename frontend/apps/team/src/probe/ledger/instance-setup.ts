import type { CheckResult, SetupState, StepValue } from '@blacksmith/api'

/** Ledger's own instance, setup opened and nothing saved yet. */
export const LEDGER_SETUP_STATE: SetupState = {
  steps_done: [],
  owner_email: '',
  workspace_name: '',
  required_steps: ['checks', 'address', 'storage', 'sign_in', 'owner', 'ai', 'email', 'workspace'],
  tested_steps: ['storage', 'sign_in', 'ai', 'email'],
}

const passed = (key: string, title: string, group_label: string, finding: string, kind = 'required'): CheckResult => ({
  key,
  title,
  group: group_label,
  group_label,
  kind,
  status: 'passed',
  finding,
  fix: '',
  blocks_setup: false,
})

/** Ledger's instance at its system check: every group passed but the sandboxes, where the scanner image is not on
 *  the server yet. */
export const LEDGER_INSTANCE_CHECKS: CheckResult[] = [
  passed('secret_key', 'Secret key', 'Server settings', 'Not the default'),
  passed('encryption_key', 'Field-encryption key', 'Server settings', 'Set'),
  passed('debug', 'Debug mode', 'Server settings', 'Off'),
  passed('site_address', 'Site address', 'Server settings', 'Matches studio.useledger.io'),
  passed('https', 'Certificate', 'HTTPS', 'Valid until 3 Mar 2027', 'recommended'),
  passed('database', 'Connection', 'Database', 'PostgreSQL 16.4'),
  passed('vector', 'Vector extension', 'Database', 'Available'),
  passed('migrations', 'Migrations', 'Database', 'Up to date'),
  passed('redis', 'Redis', 'Cache and queues', 'Answers'),
  passed('workers', 'Workers', 'Cache and queues', 'A worker answers on each queue'),
  passed('beat', 'Scheduler', 'Cache and queues', 'Running'),
  passed('launcher', 'Launcher', 'Sandboxes', 'Answers with its token', 'recommended'),
  {
    key: 'images',
    title: 'Images',
    group: 'Sandboxes',
    group_label: 'Sandboxes',
    kind: 'recommended',
    status: 'warning',
    blocks_setup: false,
    finding: 'The scanner image is missing',
    fix: 'Security scans cannot run until it is here; AI agents can still write and test code. Pull it on the server, then check again: docker compose pull scanner',
  },
  passed('search', 'Embedding model', 'Search', 'Loaded', 'recommended'),
  passed('clock', 'Server clock', 'Clock', 'Within a second of the database', 'recommended'),
]

const value = (name: string, value: string, required = true): StepValue => ({
  name,
  secret: false,
  is_set: !!value,
  value,
  source: value ? 'saved' : 'default',
  required,
})
const secret = (name: string, required = true): StepValue => ({ ...value(name, '', required), secret: true })

/** The addresses the installer wrote, ready to confirm, and every other step still to fill in. */
export const LEDGER_SETUP_VALUES: Record<string, StepValue[]> = {
  address: [value('SITE_URL', 'https://api.studio.useledger.io'), value('TEAM_APP_URL', 'https://studio.useledger.io')],
  storage: [
    value('AWS_STORAGE_BUCKET_NAME', ''),
    value('AWS_S3_ENDPOINT_URL', '', false),
    value('AWS_S3_REGION_NAME', '', false),
    value('AWS_ACCESS_KEY_ID', ''),
    secret('AWS_SECRET_ACCESS_KEY'),
  ],
  sign_in: [
    value('FIREBASE_API_KEY', ''),
    value('FIREBASE_AUTH_DOMAIN', ''),
    value('FIREBASE_PROJECT_ID', ''),
    value('FIREBASE_APP_ID', ''),
    secret('FIREBASE_SERVICE_ACCOUNT'),
  ],
  ai: [
    secret('DEEPSEEK_API_KEY'),
    secret('ANTHROPIC_API_KEY', false),
    secret('OPENAI_API_KEY', false),
    secret('XAI_API_KEY', false),
  ],
  email: [
    value('EMAIL_HOST', ''),
    value('EMAIL_PORT', ''),
    value('EMAIL_HOST_USER', '', false),
    secret('EMAIL_HOST_PASSWORD', false),
    value('DEFAULT_FROM_EMAIL', ''),
  ],
  errors: [secret('SENTRY_DSN', false)],
}

/** Every step marked done, so the probe can open any of them from the rail. */
export const LEDGER_SETUP_WALKTHROUGH: SetupState = {
  ...LEDGER_SETUP_STATE,
  steps_done: [...LEDGER_SETUP_STATE.required_steps, 'github', 'errors'],
}
