"""Backfill any subscription rows still carrying v1 catalog slugs
('free' / 'academy') onto their v2 equivalents.

Pre-launch product — no production data — but dev databases that
existed before the v2 catalog migration still hold rows with the old
slugs. Without this backfill, every authenticated request from such
a user crashes in `users.serializers.profile._subscription_summary`
when `get_plan('free')` raises `UnknownPlanSlug`.

Mapping:
  free    → trial      (closest semantic match — limited, no
                        recurring price; trial_end gets set so the
                        downgrade UX shows the right grace state)
  academy → org_basic  (the entry-level org tier)

Idempotent — `.filter(plan_slug=…)` is a no-op when no rows match.
"""

from datetime import timedelta

from django.db import migrations
from django.utils import timezone


def forwards(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')

    trial_end = timezone.now() + timedelta(days=7)
    Subscription.objects.filter(plan_slug='free').update(
        plan_slug='trial',
        status='trialing',
        trial_end=trial_end,
    )
    Subscription.objects.filter(plan_slug='academy').update(
        plan_slug='org_basic',
    )


def reverse(apps, schema_editor):
    # Pre-launch one-way migration — no rollback path. v1 slugs are
    # no longer valid choices on Subscription.plan_slug.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0006_plan_tier_v2'),
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
