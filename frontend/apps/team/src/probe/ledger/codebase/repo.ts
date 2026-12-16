/** Ledger's repository as the code pages read it: every file, and the ones each imports. A Django API with its React
 *  frontend beside it. */

interface RepoFile {
  path: string
  imports?: string[]
}

const BACKEND: RepoFile[] = [
  { path: 'manage.py', imports: ['ledger/settings/base.py'] },
  { path: 'ledger/settings/base.py' },
  { path: 'ledger/urls.py', imports: ['invoices/urls.py', 'clients/urls.py', 'payments/urls.py', 'banking/urls.py'] },
  { path: 'ledger/celery.py', imports: ['ledger/settings/base.py'] },
  { path: 'invoices/models.py', imports: ['clients/models.py'] },
  { path: 'invoices/views.py', imports: ['invoices/models.py', 'invoices/serializers.py', 'invoices/pdf/render.py'] },
  { path: 'invoices/serializers.py', imports: ['invoices/models.py', 'clients/serializers.py'] },
  { path: 'invoices/urls.py', imports: ['invoices/views.py'] },
  { path: 'invoices/reminders.py', imports: ['invoices/models.py', 'invoices/emails.py'] },
  { path: 'invoices/admin.py', imports: ['invoices/models.py'] },
  { path: 'invoices/migrations/0014_client_reminder_offsets.py', imports: ['invoices/models.py'] },
  { path: 'invoices/templates/emails/reminder.txt' },
  { path: 'invoices/tests/test_reminders.py', imports: ['invoices/reminders.py'] },
  { path: 'invoices/tasks.py', imports: ['invoices/reminders.py'] },
  { path: 'invoices/emails.py', imports: ['invoices/models.py', 'payments/stripe_links.py'] },
  { path: 'invoices/pdf/render.py', imports: ['invoices/models.py', 'clients/models.py'] },
  { path: 'clients/models.py' },
  { path: 'clients/views.py', imports: ['clients/models.py', 'clients/serializers.py'] },
  { path: 'clients/serializers.py', imports: ['clients/models.py'] },
  { path: 'clients/urls.py', imports: ['clients/views.py'] },
  { path: 'payments/stripe_links.py', imports: ['invoices/models.py'] },
  { path: 'payments/webhooks.py', imports: ['invoices/models.py', 'payments/models.py'] },
  { path: 'payments/models.py', imports: ['invoices/models.py'] },
  { path: 'payments/views.py', imports: ['payments/stripe_links.py', 'invoices/models.py'] },
  { path: 'payments/urls.py', imports: ['payments/views.py', 'payments/webhooks.py'] },
  { path: 'banking/feed.py' },
  { path: 'banking/matching.py', imports: ['banking/feed.py', 'invoices/models.py', 'payments/models.py'] },
  { path: 'banking/tasks.py', imports: ['banking/matching.py', 'banking/feed.py'] },
  { path: 'banking/urls.py', imports: ['banking/views.py'] },
  { path: 'banking/views.py', imports: ['banking/matching.py'] },
]

const FRONTEND: RepoFile[] = [
  { path: 'frontend/src/main.tsx', imports: ['frontend/src/app.tsx'] },
  { path: 'frontend/src/app.tsx', imports: ['frontend/src/router.tsx', 'frontend/src/api/client.ts'] },
  {
    path: 'frontend/src/router.tsx',
    imports: [
      'frontend/src/pages/invoices/invoices-page.tsx',
      'frontend/src/pages/clients/clients-page.tsx',
      'frontend/src/pages/dashboard/dashboard-page.tsx',
      'frontend/src/pages/pay/pay-page.tsx',
    ],
  },
  { path: 'frontend/src/api/client.ts' },
  { path: 'frontend/src/api/invoices.ts', imports: ['frontend/src/api/client.ts'] },
  { path: 'frontend/src/api/clients.ts', imports: ['frontend/src/api/client.ts'] },
  {
    path: 'frontend/src/pages/invoices/invoices-page.tsx',
    imports: [
      'frontend/src/api/invoices.ts',
      'frontend/src/components/invoice-table.tsx',
      'frontend/src/components/status-badge.tsx',
    ],
  },
  {
    path: 'frontend/src/pages/clients/clients-page.tsx',
    imports: ['frontend/src/api/clients.ts', 'frontend/src/components/logo-upload.tsx'],
  },
  {
    path: 'frontend/src/pages/dashboard/dashboard-page.tsx',
    imports: [
      'frontend/src/api/invoices.ts',
      'frontend/src/components/cash-chart.tsx',
      'frontend/src/components/ageing-report.tsx',
    ],
  },
  {
    path: 'frontend/src/pages/pay/pay-page.tsx',
    imports: ['frontend/src/api/invoices.ts', 'frontend/src/components/status-badge.tsx'],
  },
  {
    path: 'frontend/src/components/invoice-table.tsx',
    imports: ['frontend/src/components/status-badge.tsx', 'frontend/src/utils/money.ts'],
  },
  { path: 'frontend/src/components/status-badge.tsx' },
  { path: 'frontend/src/components/logo-upload.tsx' },
  { path: 'frontend/src/components/cash-chart.tsx', imports: ['frontend/src/utils/money.ts'] },
  { path: 'frontend/src/components/ageing-report.tsx', imports: ['frontend/src/utils/money.ts'] },
  { path: 'frontend/src/utils/money.ts' },
]

const ROOT: RepoFile[] = [
  { path: 'README.md' },
  { path: 'blacksmith.config.json' },
  { path: 'docker-compose.yml' },
  { path: '.github/workflows/ci.yml' },
]

export const REPO_FILES: RepoFile[] = [...ROOT, ...BACKEND, ...FRONTEND]

const LANGUAGE: Record<string, string> = {
  py: 'python',
  ts: 'typescript',
  tsx: 'typescript',
  md: 'markdown',
  json: 'json',
  yml: 'yaml',
}

export const languageOf = (path: string) => LANGUAGE[path.split('.').pop() ?? ''] ?? 'text'
