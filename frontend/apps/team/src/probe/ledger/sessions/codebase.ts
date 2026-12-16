import type { ProjectSession } from '@blacksmith/api'
import { changedFile } from '../changed-file'
import { buildTicketChat, type TicketChat, type TicketChatSpec } from '../ticket-chat'
import { projectSession } from './project-session'

const session = (id: string, title: string, branch: string, pr: number | null, updatedAt: string) =>
  projectSession({ id, kind: 'agent', agent: 'maya', title, branch, pr, updatedAt })

/** Amara's chats in the codebase studio, newest first: no ticket, each on its own branch. */
export const CODEBASE_SESSIONS: ProjectSession[] = [
  session('session-django', 'Upgrade Django to 5.1', 'chore/django-5-1', 216, '2026-12-02T09:24:00Z'),
  session('session-invoice-list', 'Speed up the invoice list', 'perf/invoice-list', 213, '2026-12-01T16:40:00Z'),
  session('session-settings', 'Split the settings module', 'chore/settings-split', null, '2026-11-30T11:15:00Z'),
]

const REQUIREMENTS = `@@ -1,6 +1,6 @@
-Django==4.2.16
+Django==5.1.4
 djangorestframework==3.15.2
-django-filter==23.5
+django-filter==24.3
 celery==5.4.0
 stripe==11.1.0`

const SETTINGS = `@@ -88,9 +88,11 @@ TIME_ZONE = "UTC"
 USE_TZ = True

-DEFAULT_FILE_STORAGE = "storages.backends.s3.S3Storage"
-STATICFILES_STORAGE = "whitenoise.storage.CompressedManifestStaticFilesStorage"
+STORAGES = {
+    "default": {"BACKEND": "storages.backends.s3.S3Storage"},
+    "staticfiles": {"BACKEND": "whitenoise.storage.CompressedManifestStaticFilesStorage"},
+}`

const FORMS = `@@ -14,7 +14,7 @@ class ClientForm(forms.ModelForm):
     class Meta:
         model = Client
         fields = ["name", "email", "currency", "logo"]
-        widgets = {"currency": forms.Select(choices=CURRENCIES, attrs={"class": "select"})}
+        widgets = {"currency": forms.Select(choices=CURRENCIES)}`

/** The current chat: the agent upgrading Django on a branch of its own, the pull request open. */
export const DJANGO_SPEC: TicketChatSpec = {
  taskId: 'session-django',
  owner: 'amara',
  teammate: 'maya',
  branch: 'chore/django-5-1',
  files: [
    changedFile('requirements/base.txt', 'modified', REQUIREMENTS),
    changedFile('ledger/settings/base.py', 'modified', SETTINGS),
    changedFile('clients/forms.py', 'modified', FORMS),
  ],
  pr: {
    number: 216,
    checks: [
      ['lint', 'passed'],
      ['typecheck', 'passed'],
      ['test (3.12)', 'passed'],
      ['migrations', 'passed'],
      ['build', 'passed'],
    ],
  },
  turns: [
    {
      asked:
        'Upgrade Django to 5.1. Fix whatever the deprecation warnings point at, and open a pull request. https://docs.djangoproject.com/en/5.1/releases/5.1/',
      at: '09:02',
      state: 'succeeded',
      pushed: ['requirements/base.txt', 'ledger/settings/base.py', 'clients/forms.py'],
      steps: [
        { line: 'reading `requirements/base.txt`' },
        { line: 'editing `requirements/base.txt`' },
        { line: 'running `pip install -r requirements/base.txt`', ref: 'call-pip' },
        { line: 'running `python -Wd manage.py check`', ref: 'call-check' },
        {
          kind: 'said',
          line: 'Two deprecations: the old storage settings, and a widget argument Django 5 dropped. Fixing both.',
        },
        { line: 'editing `ledger/settings/base.py`' },
        { line: 'editing `clients/forms.py`' },
        { line: 'running `pytest -q`', ref: 'call-pytest' },
        {
          kind: 'said',
          line: 'Django 5.1.4 is in and every test passes: 212 of them. The storage settings move to `STORAGES`, and django-filter goes to 24.3 to match.',
        },
      ],
    },
    { asked: '', at: '09:12', state: 'succeeded', kind: 'pull_request', steps: [] },
    {
      asked: [
        '/code-notes',
        '',
        '**Review comment d43bb504**',
        'On `clients/forms.py` lines 14-16:',
        '```python',
        'class Meta:',
        '    model = Client',
        '    widgets = {"currency": forms.Select(choices=CURRENCIES)}',
        '```',
        '> Should the currency list come from settings rather than this module?',
        '',
        'Keep the default as GBP.',
      ].join('\n'),
      at: '09:20',
      state: 'succeeded',
      steps: [
        { line: 'editing `clients/forms.py`' },
        {
          kind: 'said',
          line: 'The currencies now come from `settings.CURRENCIES`, with GBP first as the default. I marked the comment done.',
        },
      ],
    },
  ],
  outputs: {
    'call-check':
      'RemovedInDjango51Warning: The DEFAULT_FILE_STORAGE setting is deprecated. Use STORAGES instead.\nSystem check identified no issues (0 silenced).',
    'call-pytest': '212 passed, 3 skipped in 41.80s',
  },
}

const DJANGO_CHAT = buildTicketChat(DJANGO_SPEC)

export const CODEBASE_CHATS: Record<string, TicketChat> = {
  'session-django': DJANGO_CHAT,
}
