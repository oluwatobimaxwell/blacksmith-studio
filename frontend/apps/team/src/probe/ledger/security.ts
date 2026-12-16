import type { SecurityFinding, SecurityOverview, SecurityScan } from '@blacksmith/api'

const REQUIREMENTS = 'backend/requirements/base.txt'
const LOCKFILE = 'frontend/package-lock.json'

/** This morning's scan, run by the push that merged the cash forecast to main. */
const SCAN: SecurityScan = {
  id: 'scan-41',
  trigger: 'push',
  status: 'done',
  commit_sha: 'e07d5a1',
  tool_versions: { 'osv-scanner': '1.9.1', gitleaks: '8.21.2', semgrep: '1.97.0', trivy: '0.57.1' },
  counts: { new: 2, fixed: 1 },
  project_map: {
    files: 46,
    areas: [
      {
        path: 'backend',
        files: 26,
        spots: [
          { path: REQUIREMENTS, kind: 'packages' },
          { path: 'backend/Dockerfile', kind: 'config' },
        ],
      },
      {
        path: 'frontend',
        files: 16,
        spots: [
          { path: LOCKFILE, kind: 'packages' },
          { path: 'frontend/Dockerfile', kind: 'config' },
        ],
      },
      { path: '.github', files: 1, spots: [{ path: '.github/workflows/ci.yml', kind: 'config' }] },
    ],
    more_areas: 0,
    environments: [
      { name: 'Production', kind: 'production', services: ['web', 'api', 'worker'] },
      { name: 'Staging', kind: 'staging', services: ['web', 'api', 'worker'] },
    ],
  },
  message: '',
  started_at: '2026-12-02T08:41:20Z',
  ended_at: '2026-12-02T08:44:05Z',
  created_at: '2026-12-02T08:41:10Z',
}

interface FindingSpec {
  id: string
  kind: SecurityFinding['kind']
  tool: string
  rule: string
  severity: SecurityFinding['severity']
  title: string
  description: string
  location: Record<string, unknown>
  firstSeen?: string
  status?: SecurityFinding['status']
  ticket?: SecurityFinding['fix_ticket']
  mutedNote?: string
}

function finding(spec: FindingSpec): SecurityFinding {
  return {
    id: spec.id,
    kind: spec.kind,
    tool: spec.tool,
    rule: spec.rule,
    severity: spec.severity,
    status: spec.status ?? 'open',
    title: spec.title,
    description: spec.description,
    location: spec.location,
    first_seen_at: spec.firstSeen ?? '2026-11-26T02:30:00Z',
    last_seen_at: '2026-12-02T08:44:05Z',
    fixed_at: null,
    fix_ticket: spec.ticket ?? null,
    muted_note: spec.mutedNote ?? '',
  }
}

const django = (version: string) => ({ package: 'django', version, path: REQUIREMENTS })

/** What the scan found in Ledger and is still there: its packages, a key in a test, its own code and its servers. */
export const LEDGER_FINDINGS: SecurityFinding[] = [
  finding({
    id: 'f-django-hasKey',
    kind: 'dependency',
    tool: 'osv-scanner',
    rule: 'CVE-2024-53908',
    severity: 'high',
    title: 'Django: SQL injection in HasKey lookups on Oracle',
    description:
      'Direct use of the HasKey lookup with untrusted data as the left-hand side can run SQL an attacker writes. Only Oracle databases are affected, but the fix comes with the same release as the one below.',
    location: { ...django('4.2.16'), fixed_in: ['4.2.17', '5.0.10', '5.1.4'] },
  }),
  finding({
    id: 'f-django-striptags',
    kind: 'dependency',
    tool: 'osv-scanner',
    rule: 'CVE-2024-53907',
    severity: 'medium',
    title: 'Django: denial of service in strip_tags()',
    description:
      'strip_tags() and the striptags filter are slow on inputs with many nested, unclosed tags. Ledger strips the notes clients write on invoices, so one long note can tie up a worker.',
    location: { ...django('4.2.16'), fixed_in: ['4.2.17', '5.0.10', '5.1.4'] },
  }),
  finding({
    id: 'f-axios',
    kind: 'dependency',
    tool: 'osv-scanner',
    rule: 'CVE-2024-39338',
    severity: 'high',
    title: 'axios: server-side request forgery through path-relative URLs',
    description:
      'axios 1.7.2 treats a path-relative URL as protocol-relative, so a request meant for the API can be sent to another host.',
    location: { package: 'axios', version: '1.7.2', path: LOCKFILE, fixed_in: ['1.7.4'] },
    ticket: { id: 't-130', code: 'LDG-130', title: 'Upgrade axios past 1.7.4', sprint_id: 's7' },
  }),
  finding({
    id: 'f-stripe-key',
    kind: 'secret',
    tool: 'gitleaks',
    rule: 'stripe-access-token',
    severity: 'high',
    title: 'Stripe secret key in a test',
    description:
      'A live-format Stripe secret key is written into a test fixture. Anyone who can read the repository can use it.',
    location: { path: 'backend/payments/tests/fixtures.py', line: 12 },
    firstSeen: '2026-12-02T08:44:05Z',
  }),
  finding({
    id: 'f-raw-sql',
    kind: 'code',
    tool: 'semgrep',
    rule: 'python.django.security.injection.sql.sql-injection-using-raw',
    severity: 'medium',
    title: 'Raw SQL built from a string',
    description:
      'The bank feed matcher formats the reference into the query itself. Pass it as a parameter so the database driver escapes it.',
    location: {
      path: 'backend/banking/matching.py',
      line: 44,
      docs: 'https://docs.djangoproject.com/en/5.1/topics/db/sql/#passing-parameters-into-raw',
    },
    firstSeen: '2026-12-02T08:44:05Z',
  }),
  finding({
    id: 'f-hsts',
    kind: 'infrastructure',
    tool: 'trivy',
    rule: 'missing-hsts',
    severity: 'medium',
    title: 'No Strict-Transport-Security header',
    description:
      'Production answers over HTTPS but never tells browsers to keep to it, so a first visit over plain HTTP can be intercepted.',
    location: { environment: 'Production', service: 'web', fix: 'Set SECURE_HSTS_SECONDS to 31536000' },
  }),
  finding({
    id: 'f-docker-root',
    kind: 'config',
    tool: 'trivy',
    rule: 'DS002',
    severity: 'low',
    title: 'The API container runs as root',
    description:
      'The Dockerfile never switches to an unprivileged user, so a break-out from the app has root inside the container.',
    location: { path: 'backend/Dockerfile', line: 1, fix: 'Add a USER line after installing packages' },
  }),
]

export const LEDGER_MUTED: SecurityFinding[] = [
  finding({
    id: 'f-vite',
    kind: 'dependency',
    tool: 'osv-scanner',
    rule: 'CVE-2025-30208',
    severity: 'medium',
    title: 'Vite: dev server can read files outside the project',
    description: 'The dev server serves files it should refuse when the address ends in ?raw??.',
    location: { package: 'vite', version: '5.4.10', path: LOCKFILE, fixed_in: ['5.4.15'] },
    status: 'muted',
    mutedNote: 'Only the dev server, which never runs in a deployed environment.',
  }),
]

export const LEDGER_SECURITY: SecurityOverview = {
  latest_scan: SCAN,
  scan_under_way: null,
  open_by_severity: { critical: 0, high: 3, medium: 3, low: 1 },
  by_status: { open: LEDGER_FINDINGS.length, muted: LEDGER_MUTED.length, fixed: 4 },
  has_repository: true,
  repository: 'ledger-team/ledger',
  settings: { scan_on_push: true, schedule: 'daily' },
}
