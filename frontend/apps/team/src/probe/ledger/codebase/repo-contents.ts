import { REMINDERS_FILES } from '../chats/reminders-files'

/** Ledger's invoice models as `ldg-101` leaves them, the lines its change added where its patch says they are. */
const MODELS = `from datetime import date
from decimal import Decimal

from django.contrib.postgres.fields import ArrayField
from django.db import models
from django.urls import reverse
from django.utils.crypto import get_random_string

from .emails import ReminderEmail


def default_reminder_offsets():
    """Three days before an invoice is due, on the day, then a week after."""
    return [-3, 0, 7]


def new_token():
    """What an invoice's payment page is found by: long enough that nobody guesses one."""
    return get_random_string(40)


class ClientQuerySet(models.QuerySet):
    def owing(self):
        """The clients with an invoice sent and not yet paid."""
        return self.filter(invoices__status="sent").distinct()

    def by_name(self):
        return self.order_by("name")


class Client(models.Model):
    """A business that Ledger's customer sends invoices to."""

    team = models.ForeignKey(
        "teams.Team",
        on_delete=models.CASCADE,
        related_name="clients",
    )
    objects = ClientQuerySet.as_manager()
    logo = models.ImageField(upload_to="logos/", blank=True)
    name = models.CharField(max_length=200)
    email = models.EmailField()
    currency = models.CharField(max_length=3, default="USD")
    reminder_offsets = ArrayField(
        models.IntegerField(),
        default=default_reminder_offsets,
        help_text="Days from the due date to remind on: -3 is three days before.",
    )

    def __str__(self):
        return self.name


class InvoiceQuerySet(models.QuerySet):
    def open(self):
        return self.filter(status=Invoice.Status.SENT)

    def overdue(self):
        return self.open().filter(due_date__lt=date.today())


class Invoice(models.Model):
    """What a client owes, from the draft until it is paid."""
    class Status(models.TextChoices):
        DRAFT = "draft", "Draft"
        SENT = "sent", "Sent"
        PAID = "paid", "Paid"
        VOID = "void", "Void"

    objects = InvoiceQuerySet.as_manager()

    client = models.ForeignKey(
        Client,
        on_delete=models.PROTECT,
        related_name="invoices",
    )
    number = models.CharField(max_length=32, unique=True)
    token = models.CharField(
        max_length=40,
        unique=True,
        default=new_token,
    )
    total = models.DecimalField(
        max_digits=12,
        decimal_places=2,
    )
    amount_paid = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0"),
    )
    stripe_session_id = models.CharField(
        max_length=255,
        blank=True,
    )
    due_date = models.DateField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    last_reminded_at = models.DateField(null=True, blank=True)

    def send_reminder(self):
        ReminderEmail(self).send()
        self.last_reminded_at = date.today()
        self.save(update_fields=["last_reminded_at"])

    @property
    def days_late(self) -> int:
        return max(0, (date.today() - self.due_date).days)

    @property
    def pay_url(self) -> str:
        return reverse("pay", args=[self.token])

    def mark_paid(self, amount):
        self.amount_paid += amount
        if self.amount_paid >= self.total:
            self.status = self.Status.PAID
        self.save(update_fields=["amount_paid", "status"])
`

/** The files the change added, whole: their patches without the plus signs. */
const ADDED = Object.fromEntries(
  REMINDERS_FILES.filter((file) => file.status === 'added').map((file) => [
    file.path,
    (file.patch ?? '')
      .split('\n')
      .slice(1)
      .map((line) => line.slice(1))
      .join('\n'),
  ]),
)

/** What a few files say, for the file viewer, search and the setup panel. Any other file reads as a short stand-in. */
export const REPO_CONTENTS: Record<string, string> = {
  ...ADDED,
  'blacksmith.config.json': JSON.stringify(
    {
      name: 'ledger',
      type: 'fullstack',
      backend: { framework: 'django', port: 8000 },
      frontend: { framework: 'react', port: 5173 },
    },
    null,
    2,
  ),
  'invoices/models.py': MODELS,
  'README.md': '# Ledger\n\nInvoices that pay themselves: send, remind, and get paid from a link.\n',
}
