import type { TaskPrFile } from '@blacksmith/api'
import { changedFile } from '../changed-file'

const REMINDERS = `@@ -0,0 +1,38 @@
+from datetime import date, timedelta
+
+from django.db.models import Q
+
+from .models import Invoice
+
+
+class ReminderSchedule:
+    """Which open invoices are owed a reminder today, by each client's own offsets."""
+
+    def __init__(self, today: date):
+        self.today = today
+
+    def due(self):
+        return [invoice for invoice in self._open() if self._is_due(invoice)]
+
+    def _open(self):
+        return (
+            Invoice.objects.filter(status=Invoice.Status.SENT)
+            .filter(Q(last_reminded_at__isnull=True) | Q(last_reminded_at__lt=self.today))
+            .select_related("client")
+        )
+
+    def _is_due(self, invoice: Invoice) -> bool:
+        days = (self.today - invoice.due_date).days
+        offsets = invoice.client.reminder_offsets
+        if days in offsets:
+            return True
+        weekly = max(offsets)
+        return days > weekly and (days - weekly) % 7 == 0
+
+
+def send_due_reminders(today: date | None = None) -> int:
+    invoices = ReminderSchedule(today or date.today()).due()
+    for invoice in invoices:
+        invoice.send_reminder()
+    return len(invoices)`

const MODELS = `@@ -41,6 +41,14 @@ class Client(models.Model):
     name = models.CharField(max_length=200)
     email = models.EmailField()
     currency = models.CharField(max_length=3, default="USD")
+    reminder_offsets = ArrayField(
+        models.IntegerField(),
+        default=default_reminder_offsets,
+        help_text="Days from the due date to remind on: -3 is three days before.",
+    )
+
+    def __str__(self):
+        return self.name
@@ -88,7 +96,9 @@ class Invoice(models.Model):
     due_date = models.DateField()
     status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
-    reminded = models.BooleanField(default=False)
+    last_reminded_at = models.DateField(null=True, blank=True)
+
+    def send_reminder(self):
+        ReminderEmail(self).send()
+        self.last_reminded_at = date.today()
+        self.save(update_fields=["last_reminded_at"])`

const TASKS = `@@ -1,12 +1,9 @@
 from celery import shared_task

-from .models import Invoice
+from .reminders import send_due_reminders


 @shared_task
-def remind_overdue():
-    for invoice in Invoice.objects.filter(status=Invoice.Status.SENT, reminded=False):
-        invoice.send_reminder()
+def send_reminders():
+    return send_due_reminders()`

const CELERY = `@@ -18,6 +18,11 @@ app.conf.beat_schedule = {
     "sync-bank-feed": {
         "task": "banking.tasks.sync_feed",
         "schedule": crontab(minute="*/15"),
     },
+    "send-reminders": {
+        "task": "invoices.tasks.send_reminders",
+        "schedule": crontab(hour=8, minute=0),
+    },
 }`

const MIGRATION = `@@ -0,0 +1,22 @@
+import django.contrib.postgres.fields
+from django.db import migrations, models
+
+import invoices.models
+
+
+class Migration(migrations.Migration):
+    dependencies = [("invoices", "0013_invoice_pdf_logo")]
+
+    operations = [
+        migrations.AddField(
+            model_name="client",
+            name="reminder_offsets",
+            field=django.contrib.postgres.fields.ArrayField(
+                base_field=models.IntegerField(), default=invoices.models.default_reminder_offsets, size=None
+            ),
+        ),
+        migrations.RemoveField(model_name="invoice", name="reminded"),
+        migrations.AddField(
+            model_name="invoice", name="last_reminded_at", field=models.DateField(blank=True, null=True)
+        ),
+    ]`

const TESTS = `@@ -0,0 +1,30 @@
+from datetime import date
+
+import pytest
+
+from invoices.reminders import ReminderSchedule
+from invoices.tests.factories import ClientFactory, InvoiceFactory
+
+
+@pytest.mark.django_db
+class TestReminderSchedule:
+    def test_should_remind_three_days_before_the_due_date(self):
+        invoice = InvoiceFactory(due_date=date(2026, 12, 5), status="sent")
+        assert ReminderSchedule(date(2026, 12, 2)).due() == [invoice]
+
+    def test_should_remind_on_the_due_date(self):
+        invoice = InvoiceFactory(due_date=date(2026, 12, 2), status="sent")
+        assert ReminderSchedule(date(2026, 12, 2)).due() == [invoice]
+
+    def test_should_remind_weekly_once_overdue(self):
+        invoice = InvoiceFactory(due_date=date(2026, 11, 18), status="sent")
+        assert ReminderSchedule(date(2026, 12, 2)).due() == [invoice]
+
+    def test_should_follow_the_clients_own_offsets(self):
+        client = ClientFactory(reminder_offsets=[-7, 0])
+        InvoiceFactory(client=client, due_date=date(2026, 12, 5), status="sent")
+        assert ReminderSchedule(date(2026, 12, 2)).due() == []
+
+    def test_should_not_remind_a_paid_invoice(self):
+        InvoiceFactory(due_date=date(2026, 12, 2), status="paid")
+        assert ReminderSchedule(date(2026, 12, 2)).due() == []`

const ADMIN = `@@ -12,7 +12,7 @@ class ClientAdmin(admin.ModelAdmin):
 @admin.register(Invoice)
 class InvoiceAdmin(admin.ModelAdmin):
-    list_display = ("number", "client", "total", "due_date", "status", "reminded")
+    list_display = ("number", "client", "total", "due_date", "status", "last_reminded_at")
     list_filter = ("status",)`

const EMAIL = `@@ -1,6 +1,8 @@
 Hi {{ client.name }},

-Invoice {{ invoice.number }} for {{ invoice.total }} is overdue.
+{% if days_late > 0 %}Invoice {{ invoice.number }} for {{ invoice.total }} was due on {{ invoice.due_date }}.
+{% else %}Invoice {{ invoice.number }} for {{ invoice.total }} is due on {{ invoice.due_date }}.{% endif %}

-Please pay at your earliest convenience.
+You can pay it in two clicks here: {{ invoice.pay_url }}
+
 Thank you,`

/** The eight files the agent has changed on `ldg-101` so far. */
export const REMINDERS_FILES: TaskPrFile[] = [
  changedFile('invoices/reminders.py', 'added', REMINDERS),
  changedFile('invoices/models.py', 'modified', MODELS),
  changedFile('invoices/tasks.py', 'modified', TASKS),
  changedFile('ledger/celery.py', 'modified', CELERY),
  changedFile('invoices/migrations/0014_client_reminder_offsets.py', 'added', MIGRATION),
  changedFile('invoices/tests/test_reminders.py', 'added', TESTS),
  changedFile('invoices/admin.py', 'modified', ADMIN),
  changedFile('invoices/templates/emails/reminder.txt', 'modified', EMAIL),
]
