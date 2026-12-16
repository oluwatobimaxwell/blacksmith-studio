"""Flip INCOMPLETE shell subscriptions to Free-trialing so existing
dev users skip the plan-picker gate that's being removed.

Signup no longer creates a plan-picker shell — new users land on the
Free plan (30-day trial, no card). This migration brings any lingering
INCOMPLETE rows onto the same footing so they see the same experience
as fresh signups.

Only INCOMPLETE rows without a provider subscription id get touched —
anyone with a real Stripe subscription is either paying or mid-flow and
should stay put.

Pre-launch product — safe to migrate all dev data.
"""

from datetime import timedelta

from django.db import migrations
from django.utils import timezone

FREE_TRIAL_DAYS = 30


def forwards(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')

    trial_end = timezone.now() + timedelta(days=FREE_TRIAL_DAYS)
    Subscription.objects.filter(
        status='incomplete',
        provider_subscription_id='',
    ).update(
        plan_slug='free',
        status='trialing',
        trial_end=trial_end,
    )


def reverse(apps, schema_editor):
    # No rollback — the new signup flow is the source of truth.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0012_drop_user_fks_from_subject_models'),
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
