"""Backfill: every existing `CustomUser` gets a Plus subscription in
trialing status + empty wallet, with a 30-day `grandfathered_until`
window so any post-launch limit changes don't immediately break
existing usage.

History: this migration has been rewritten several times as the
catalog evolved (v1: `free` plan; v2: `trial` plan with 7-day pool;
v3: every plan ships with a 30-day trial — default lands on `plus`).
Pre-launch product, no prod data — the historical edit is safe.

Idempotent — uses `get_or_create` on (user) for both rows. Safe to
re-run via `--fake` or by reversing and re-applying.
"""

from datetime import timedelta

from django.conf import settings
from django.db import migrations
from django.utils import timezone


def forwards(apps, schema_editor):
    User = apps.get_model(settings.AUTH_USER_MODEL.split('.')[0], 'CustomUser')
    Subscription = apps.get_model('billing', 'Subscription')
    CreditWallet = apps.get_model('billing', 'CreditWallet')

    grandfather_until = timezone.now() + timedelta(days=30)

    for user in User.objects.iterator():
        # Subscription shell: placeholder plan_slug, status=INCOMPLETE,
        # no trial_end. Frontend reads `incomplete` and routes the
        # user to the Plans page to pick a plan and activate the
        # 30-day trial.
        Subscription.objects.get_or_create(
            user=user,
            defaults={
                'plan_slug': 'plus',
                'status': 'incomplete',
                'trial_end': None,
                'grandfathered_until': grandfather_until,
            },
        )
        CreditWallet.objects.get_or_create(user=user, defaults={})


def reverse(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')
    CreditWallet = apps.get_model('billing', 'CreditWallet')
    # Only drop subjects we created — placeholder plus, no provider sub id.
    Subscription.objects.filter(
        user__isnull=False,
        plan_slug='plus',
        provider_subscription_id='',
    ).delete()
    CreditWallet.objects.filter(user__isnull=False, purchased_balance=0).delete()


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0001_initial'),
        # Don't depend on a specific users migration — just ensure the
        # auth user table exists when this runs.
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
