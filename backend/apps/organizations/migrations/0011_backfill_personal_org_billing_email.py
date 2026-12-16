"""Backfill `billing_email` on existing personal orgs from the owner's
user email.

Phase B of the billing-subject unification collapses `subject.user`
away — Stripe customer email, dunning notifications, and invoice
"To:" fields now read `organization.billing_email` for both personal
and team orgs. Personal orgs used to seed `billing_email=''`; this
migration points them at their owner's email so downstream reads
find a real address.

Idempotent — only touches rows where `billing_email` is empty.
"""

from __future__ import annotations

from django.db import migrations


def _backfill(apps, schema_editor):
    Organization = apps.get_model('organizations', 'Organization')
    personals = Organization.objects.filter(
        kind='personal', billing_email='',
    ).select_related('created_by')
    for org in personals.iterator():
        email = getattr(org.created_by, 'email', '') or ''
        if not email:
            continue
        org.billing_email = email
        org.save(update_fields=['billing_email'])


def _noop_reverse(apps, schema_editor):
    """No-op reverse — dev-only backfill, nothing to unwind."""


class Migration(migrations.Migration):

    dependencies = [
        ('organizations', '0010_backfill_personal_owner_managers'),
    ]

    operations = [
        migrations.RunPython(_backfill, reverse_code=_noop_reverse),
    ]
