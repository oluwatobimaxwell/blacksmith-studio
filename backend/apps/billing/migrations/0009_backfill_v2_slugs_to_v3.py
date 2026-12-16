"""Backfill any subscription rows still carrying v2 catalog slugs
(trial/starter/basic/premium/org_basic/org_premium) onto their v3
equivalents.

Mapping (v2 → v3):
  trial       → plus      (trial is no longer a tier — every plan
                           ships with a 30-day trial; we land on the
                           highlighted default which is plus)
  starter     → lite
  basic       → plus
  premium     → max
  org_basic   → team_plus
  org_premium → team_max
  pro         → pro       (unchanged; the slug name stuck)

Pre-launch product — no production data — but dev databases that
existed before this rename hold rows the v3 PlanTier choices reject.
Without this backfill, any authenticated request from such a user
crashes in `_subscription_summary` when `get_plan('basic')` raises
`UnknownPlanSlug`.

Idempotent — `.filter(plan_slug=…)` is a no-op when no rows match.
"""

from datetime import timedelta

from django.db import migrations
from django.utils import timezone


_RENAME_MAP = {
    'starter': 'lite',
    'basic': 'plus',
    'premium': 'max',
    'org_basic': 'team_plus',
    'org_premium': 'team_max',
}


def forwards(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')

    # Trial rows take a special path: re-anchor them to `plus` and
    # restart the 30-day window. Other renames are pure relabels.
    trial_end = timezone.now() + timedelta(days=30)
    Subscription.objects.filter(plan_slug='trial').update(
        plan_slug='plus',
        status='trialing',
        trial_end=trial_end,
    )
    for old, new in _RENAME_MAP.items():
        Subscription.objects.filter(plan_slug=old).update(plan_slug=new)


def reverse(apps, schema_editor):
    # Pre-launch one-way migration — no rollback path. v2 slugs are
    # no longer valid choices on Subscription.plan_slug.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0008_plan_tier_v3'),
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
