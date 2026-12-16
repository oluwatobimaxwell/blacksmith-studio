import { docRef, docsMessage } from '@blacksmith/common/docs-screen'
import { logsMessage } from '@blacksmith/common/log-snippet'
import type { AgentProposal } from '@blacksmith/api'
import { PAYMENTS_ARTIFACT, WEBHOOKS_ARTIFACT } from '../artifacts'
import { changedFile } from '../changed-file'
import { LEDGER } from '../ids'
import { handedThreatsMessage } from '../handed-threats'
import type { StepSpec, TicketChatSpec } from '../ticket-chat'

/** A call to the workspace's Sentry, as a run records it. */
const sentry = (tool: string, detail: string): StepSpec => ({
  kind: 'connector',
  line: JSON.stringify({ name: 'Sentry', catalogue_key: 'sentry', tool, detail }),
})

export const SENTRY_ASK =
  "Sentry has been reporting the payment webhook since this morning. Find out what's failing before you change anything."

/** The agent reading the failure in Sentry before the code. */
export const SENTRY_STEPS: StepSpec[] = [
  sentry('find_issues', 'payments webhook, last 24 hours'),
  sentry('get_issue_details', 'LEDGER-API-4F2'),
  {
    kind: 'said',
    line: "It's one error, 31 times since 06:12: `IntegrityError` on `payments_payment.stripe_event_id`. Stripe retries a webhook it did not get a 200 for, and the retry tries to save the same payment again.",
  },
  { line: 'reading `payments/webhooks.py`' },
  { line: 'reading `payments/models.py`' },
  {
    kind: 'said',
    line: 'The handler saves the payment before it answers Stripe, so a slow save means a retry and a duplicate. I will make it skip an event it has already stored, and answer 200 for it.',
  },
]

const FIX_ASK = docsMessage(
  [docRef(PAYMENTS_ARTIFACT, `/${LEDGER.workspaceId}/projects/${LEDGER.projectId}/docs/${PAYMENTS_ARTIFACT.id}`)],
  logsMessage(
    [
      {
        key: 'api-log',
        title: 'Running logs',
        where: 'api on Production',
        range: '06:12:04–06:12:09',
        ids: 'environment Production',
        lines: [
          '06:12:04 api POST /webhooks/stripe/ evt_1QX4',
          '06:12:09 api IntegrityError: duplicate key value violates unique constraint "payments_payment_stripe_event_id_key"',
        ],
      },
    ],
    'Do it, and write down how it works.',
  ),
)

const KEY_ASK = handedThreatsMessage(['f-stripe-key'], 'Same files, so fix this one too.')

const WEBHOOK = `@@ -8,9 +8,11 @@ from .models import Payment, StripeEvent
 @csrf_exempt
 def stripe_webhook(request):
     event = stripe.Webhook.construct_event(request.body, request.headers["Stripe-Signature"], settings.STRIPE_WEBHOOK_SECRET)
-    Payment.objects.record(event)
+    _, is_new = StripeEvent.objects.get_or_create(stripe_id=event.id)
+    if is_new:
+        record_payment.delay(event.id)
     return HttpResponse(status=200)`

const TASKS = `@@ -0,0 +1,9 @@
+from celery import shared_task
+
+from .models import Payment
+
+
+@shared_task(bind=True, max_retries=5, default_retry_delay=60)
+def record_payment(self, event_id):
+    """Records the payment Stripe confirmed, trying again if it cannot."""
+    Payment.objects.record(event_id)`

const FIXTURES = `@@ -10,4 +10,4 @@ import pytest
 @pytest.fixture
 def stripe_key():
-    return "sk_live_..."
+    return os.environ["STRIPE_TEST_KEY"]`

/** LDG-110, the failing payment webhooks: found in Sentry, fixed, written down, and deployed to staging, with a
 *  threat in the same files fixed on the way. Asked under any id: a ticket's or a session's. */
export function webhooksSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'amara',
    teammate: 'tunde',
    branch: 'ldg-110',
    files: [
      changedFile('backend/payments/webhooks.py', 'modified', WEBHOOK),
      changedFile('backend/payments/tasks.py', 'added', TASKS),
      changedFile('backend/payments/tests/fixtures.py', 'modified', FIXTURES),
    ],
    turns: [
      { asked: SENTRY_ASK, at: '09:10', state: 'succeeded', steps: SENTRY_STEPS },
      {
        asked: FIX_ASK,
        at: '09:20',
        state: 'succeeded',
        pushed: ['backend/payments/webhooks.py', 'backend/payments/tasks.py'],
        steps: [
          { line: 'editing `backend/payments/webhooks.py`' },
          { line: 'writing `backend/payments/tasks.py`' },
          { line: 'running `pytest backend/payments -q`', ref: 'call-pytest' },
          {
            kind: 'artefact',
            line: JSON.stringify({ tool: 'write_document', title: WEBHOOKS_ARTIFACT.title }),
            ref: 'call-write',
          },
          {
            kind: 'said',
            line: 'Stripe now hears back at once, and each payment is recorded once. Staging needs a setting before we try it, so I have proposed it below.',
          },
        ],
      },
      {
        asked: KEY_ASK,
        at: '09:27',
        state: 'succeeded',
        pushed: ['backend/payments/tests/fixtures.py'],
        steps: [
          { line: 'editing `backend/payments/tests/fixtures.py`' },
          { kind: 'security', line: JSON.stringify({ tool: 'write_fix_ticket', finding_ids: ['f-raw-sql'] }) },
          {
            kind: 'said',
            line: 'The key is out of the test. It is still in the history, so revoke it in Stripe. The raw SQL is in another part of the code, so I wrote a ticket for it.',
          },
        ],
      },
    ],
    outputs: {
      'call-pytest': '======================= 22 passed in 1.84s =======================',
      'call-write': `Added ${WEBHOOKS_ARTIFACT.title} (${WEBHOOKS_ARTIFACT.id}) to Docs.`,
    },
  }
}

/** What the agent proposed for staging on the way, made once Amara said yes. */
export function webhooksProposals(taskId: string): AgentProposal[] {
  return [
    {
      id: 'proposal-webhooks',
      run_id: `run-${taskId}-2`,
      title: 'Retry payments on Staging',
      why: 'The new task reads how many times to try. Staging has no value for it yet.',
      changes: [
        { kind: 'set_variable', environment: 'env-staging', summary: 'Set PAYMENT_RETRIES on Staging to 5' },
        { kind: 'deploy_branch', environment: 'env-staging', summary: 'Deploy ldg-110 to Staging' },
      ],
      state: 'applied',
      result: 'PAYMENT_RETRIES is set, and ldg-110 is live on Staging.',
      deployment_id: null,
      created_at: '2026-12-02T09:25:00Z',
      decided_at: '2026-12-02T09:26:00Z',
    },
  ]
}
