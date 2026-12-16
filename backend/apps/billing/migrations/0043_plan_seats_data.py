# The seat plans in place: the trial plans get their seats (listed plans
# come from `apply_plan_catalog`, which publishes their prices), personal
# Pro is retired onto Max, and each seat workspace's seeded per-member
# budget becomes its seat's credits.

from django.db import migrations

TRIAL_SEATS = {
    # slug: (included seats, credits each seat brings, monthly credits)
    'school_trial': (5, 1_500, 7_500),
    'team_trial': (3, 4_000, 3_000),
    'hiring_trial': (2, 3_000, 6_000),
}
SEAT_CREDITS = {'school': 1_500, 'team': 4_000, 'hiring': 3_000}
SEEDED_MEMBER_MONTH = 5_000
SEEDED_MEMBER_DAY = 200


def forwards(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    Subscription = apps.get_model('billing', 'Subscription')
    CreditBudget = apps.get_model('billing', 'CreditBudget')

    for slug, (seats, seat_credits, credits) in TRIAL_SEATS.items():
        Plan.objects.filter(slug=slug).update(
            included_seats=seats, extra_seat_credits=seat_credits, monthly_credits=credits,
        )

    Subscription.objects.filter(plan_slug='pro').update(plan_slug='max')
    Plan.objects.filter(slug='pro').delete()

    for kind, seat in SEAT_CREDITS.items():
        members = CreditBudget.objects.filter(organization__kind=kind, scope='all_members')
        members.filter(period_kind='month', limit=SEEDED_MEMBER_MONTH).update(limit=seat)
        if kind == 'hiring':
            members.filter(period_kind='day', limit=SEEDED_MEMBER_DAY).delete()


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0042_plan_seats'),
        ('organizations', '0024_drop_org_projects'),
    ]

    operations = [
        migrations.RunPython(forwards, migrations.RunPython.noop),
    ]
