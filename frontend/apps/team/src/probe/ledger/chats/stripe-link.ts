import type { TaskReviewRound } from '@blacksmith/api'
import { changedFile } from '../changed-file'
import { buildTicketChat, type TicketChatSpec } from '../ticket-chat'
import { todo } from '../todo-list'

const WEBHOOKS = `@@ -0,0 +1,24 @@
+import json
+
+from django.http import HttpResponse
+from django.views.decorators.csrf import csrf_exempt
+
+from invoices.models import Invoice
+
+
+@csrf_exempt
+def stripe_webhook(request):
+    event = json.loads(request.body)
+    if event["type"] != "checkout.session.completed":
+        return HttpResponse(status=200)
+    session = event["data"]["object"]
+    invoice = Invoice.objects.get(stripe_session_id=session["id"])
+    invoice.mark_paid(amount=session["amount_total"] / 100)
+    return HttpResponse(status=200)`

const LINKS = `@@ -0,0 +1,26 @@
+import stripe
+from django.conf import settings
+from django.urls import reverse
+
+from invoices.models import Invoice
+
+
+class PaymentLink:
+    """A Stripe Checkout page that pays one invoice in full."""
+
+    def __init__(self, invoice: Invoice):
+        self.invoice = invoice
+
+    def url(self, request) -> str:
+        session = stripe.checkout.Session.create(
+            mode="payment",
+            currency=self.invoice.currency.lower(),
+            line_items=[{"price_data": self._price(), "quantity": 1}],
+            success_url=request.build_absolute_uri(reverse("invoice-paid", args=[self.invoice.token])),
+            api_key=settings.STRIPE_SECRET_KEY,
+        )
+        self.invoice.stripe_session_id = session.id
+        self.invoice.save(update_fields=["stripe_session_id"])
+        return session.url`

const VIEWS = `@@ -1,8 +1,14 @@
 from django.shortcuts import get_object_or_404, redirect, render

 from invoices.models import Invoice
+from payments.stripe_links import PaymentLink


 def invoice_page(request, token):
     invoice = get_object_or_404(Invoice, token=token)
     return render(request, "invoices/public.html", {"invoice": invoice})
+
+
+def pay_invoice(request, token):
+    invoice = get_object_or_404(Invoice, token=token, status=Invoice.Status.SENT)
+    return redirect(PaymentLink(invoice).url(request))`

const URLS = `@@ -4,4 +4,6 @@ from . import views
 urlpatterns = [
     path("i/<str:token>/", views.invoice_page, name="invoice-page"),
+    path("i/<str:token>/pay/", views.pay_invoice, name="invoice-pay"),
+    path("stripe/webhook/", webhooks.stripe_webhook, name="stripe-webhook"),
 ]`

const FINDINGS = [
  {
    file: 'payments/webhooks.py',
    line: 11,
    severity: 'high',
    summary:
      'The webhook trusts any request. Anyone who can reach the address can post a made-up event and mark an invoice paid.',
    failure_scenario:
      'POST {"type": "checkout.session.completed", ...} with a real session id to /stripe/webhook/ marks that invoice paid without any money arriving.',
    things_to_learn:
      'Read the event with stripe.Webhook.construct_event, using the Stripe-Signature header and the endpoint secret.',
  },
  {
    file: 'payments/webhooks.py',
    line: 16,
    severity: 'medium',
    summary:
      'Stripe sends the same event again when it does not hear back in time, and each one records the payment again.',
    failure_scenario: 'A slow response makes Stripe retry, and the invoice shows twice the amount paid.',
    things_to_learn: 'Keep the event id and skip any event already handled.',
  },
  {
    file: 'payments/stripe_links.py',
    line: 15,
    severity: 'low',
    summary:
      'A new Checkout session is made every time the pay page opens, so an invoice can have several live sessions.',
    failure_scenario:
      'A client opens the link twice and pays in the first tab; the second session stays open for 24 hours.',
    things_to_learn: 'Reuse the open session while it has not expired.',
  },
]

const ROUND: TaskReviewRound = {
  id: 'round-102-1',
  commit_sha: 'b71d0e4',
  result: 'changes_requested',
  summary_text:
    'The flow is right and the tests cover the happy path. Two things must change before this can merge: the webhook has to check Stripe’s signature, and it has to ignore events it has already handled.',
  findings: FINDINGS,
  findings_total: FINDINGS.length,
  findings_by_severity: { high: 1, medium: 1, low: 1 },
  posted_at: '2026-12-02T09:05:00Z',
}

/** LDG-102: the agent built the Stripe link, the reviewer asked for changes, and the agent is acting on its notes. Asked
 *  under any id: a ticket's or a session's. */
export function stripeLinkSpec(taskId: string): TicketChatSpec {
  return {
    taskId,
    owner: 'amara',
    teammate: 'tunde',
    branch: 'ldg-102',
    files: [
      changedFile('payments/webhooks.py', 'added', WEBHOOKS),
      changedFile('payments/stripe_links.py', 'added', LINKS),
      changedFile('payments/views.py', 'modified', VIEWS),
      changedFile('payments/urls.py', 'modified', URLS),
    ],
    reviews: [ROUND],
    pr: {
      number: 214,
      checks: [
        ['lint', 'passed'],
        ['typecheck', 'passed'],
        ['test (3.12)', 'failed'],
        ['migrations', 'passed'],
        ['build', 'passed'],
      ],
    },
    turns: [
      {
        asked: 'Let a client pay any invoice from a Stripe Checkout link, and mark it paid when Stripe says so.',
        at: '08:20',
        state: 'succeeded',
        pushed: ['payments/webhooks.py', 'payments/stripe_links.py', 'payments/views.py', 'payments/urls.py'],
        steps: [
          todo([
            ['Make the Checkout link for an invoice', 'in_progress'],
            ['Mark the invoice paid from the webhook', 'pending'],
            ['Test both', 'pending'],
          ]),
          { line: 'reading `invoices/models.py`' },
          { line: 'writing `payments/stripe_links.py`' },
          { line: 'writing `payments/webhooks.py`' },
          { line: 'editing `payments/views.py`' },
          { line: 'editing `payments/urls.py`' },
          { line: 'running `pytest payments -q`', ref: 'call-pytest-1' },
          todo([
            ['Make the Checkout link for an invoice', 'completed'],
            ['Mark the invoice paid from the webhook', 'completed'],
            ['Test both', 'completed'],
          ]),
          {
            kind: 'said',
            line: 'The pay link and the webhook are in, with tests. Pull request #214 is open and in review.',
          },
        ],
      },
      {
        asked: 'Act on the reviewer’s notes.',
        at: '09:14',
        state: 'running',
        steps: [
          {
            kind: 'said',
            line: 'The reviewer is right on both counts. I will check the Stripe signature before reading the event, and keep each event id so a retry is skipped. The extra sessions are worth fixing too, so I will reuse an open one.',
          },
          todo([
            ['Check the Stripe signature before reading the event', 'in_progress', 'Checking the Stripe signature'],
            ['Skip an event already handled', 'pending'],
            ['Reuse an open Checkout session', 'pending'],
            ['Run the payments tests', 'pending'],
          ]),
          { line: 'reading `payments/webhooks.py`' },
          { line: 'searching for `STRIPE_WEBHOOK_SECRET`' },
          { line: 'editing `ledger/settings/base.py`' },
          { line: 'editing `payments/webhooks.py`' },
          todo([
            ['Check the Stripe signature before reading the event', 'completed'],
            ['Skip an event already handled', 'in_progress', 'Keeping each event id'],
            ['Reuse an open Checkout session', 'pending'],
            ['Run the payments tests', 'pending'],
          ]),
          { line: 'writing `payments/models.py`' },
          { line: 'running `python manage.py makemigrations payments`', ref: 'call-migrate' },
          todo([
            ['Check the Stripe signature before reading the event', 'completed'],
            ['Skip an event already handled', 'completed'],
            ['Reuse an open Checkout session', 'in_progress', 'Reusing an open Checkout session'],
            ['Run the payments tests', 'pending'],
          ]),
          { line: 'editing `payments/stripe_links.py`' },
          { line: 'editing `payments/tests/test_webhooks.py`' },
          todo([
            ['Check the Stripe signature before reading the event', 'completed'],
            ['Skip an event already handled', 'completed'],
            ['Reuse an open Checkout session', 'completed'],
            ['Run the payments tests', 'in_progress', 'Running the payments tests'],
          ]),
          { line: 'running `pytest payments -q`', ref: 'call-pytest-2' },
        ],
      },
    ],
    outputs: {
      'call-pytest-1': '..............                                        [100%]\n14 passed in 2.31s',
      'call-migrate':
        "Migrations for 'payments':\n  payments/migrations/0002_handledevent.py\n    - Create model HandledEvent",
      'call-pytest-2': '.............',
    },
  }
}

export const STRIPE_LINK_CHAT = buildTicketChat(stripeLinkSpec('t-102'))
