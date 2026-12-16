"""Backfill `Subscription.seat_count` from current enrollment counts
so team-plan orgs land in a consistent state after the field is added.

For every org on a team plan, `seat_count` becomes
`max(min_seats, active + invited enrollment count)`. Individual plans
stay at `seat_count=1` (the field default) — seat billing doesn't
apply to them.

Pre-launch, so read-only orgs and mismatched provider quantities are
acceptable; support can reconcile out-of-band if anything drifts.
"""

from django.db import migrations
from django.db.models import Q


PER_SEAT_SLUGS = ('team_plus', 'team_max')

# Min-seat floors mirror `OrgPlanExtras.min_seats` on each plan.
# Kept as a constant here so this migration doesn't depend on the
# plan catalog module (import-time cost + circular risk).
MIN_SEATS_BY_PLAN = {
    'team_plus': 10,
    'team_max': 10,
}


def forwards(apps, schema_editor):
    Subscription = apps.get_model('billing', 'Subscription')
    Enrollment = apps.get_model('organizations', 'Enrollment')

    team_subs = Subscription.objects.filter(plan_slug__in=PER_SEAT_SLUGS)
    for sub in team_subs.iterator():
        count = Enrollment.objects.filter(
            Q(status='active') | Q(status='invited'),
            organization_id=sub.organization_id,
        ).count()
        floor = MIN_SEATS_BY_PLAN.get(sub.plan_slug, 1)
        sub.seat_count = max(floor, count)
        sub.save(update_fields=['seat_count', 'updated_at'])


def reverse(apps, schema_editor):
    # No-op — seat_count is derivable from enrollments if we ever
    # need to rehydrate. The field itself stays; only the values roll
    # back on `migrate 0014`, which sets everything to the default 1.
    pass


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0014_subscription_seat_count'),
        ('organizations', '0013_organization_seat_override'),
    ]

    operations = [
        migrations.RunPython(forwards, reverse, atomic=True),
    ]
