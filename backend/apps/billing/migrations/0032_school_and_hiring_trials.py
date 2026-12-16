"""Trial plans for school and hiring workspaces, and who has had a trial.

The plans are added only to a catalog that predates them (`DefaultPlans`
fills an empty one). Every existing workspace's creator is recorded as
having had that kind's trial, so nobody already here gets a second one.
"""

from django.db import migrations

PLANS = (
    ('school_trial', 'School trial', 'school', 10_000,
     {'active_projects': 3, 'active_sprints': 4, 'concurrent_voice': 1, 'seats': 10}),
    ('hiring_trial', 'Hiring trial', 'hiring', 5_000,
     {'active_projects': 10, 'active_sprints': 10, 'concurrent_voice': 1}),
)


def add_trials(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PlanLimit = apps.get_model('billing', 'PlanLimit')
    PlanFeature = apps.get_model('billing', 'PlanFeature')
    if Plan.objects.exists():
        for slug, name, audience, credits, limits in PLANS:
            if Plan.objects.filter(slug=slug).exists():
                continue
            plan = Plan.objects.create(
                slug=slug, name=name, audience=audience, is_listed=False, order=0,
                monthly_credits=credits, rollover_days=0, trial_days=30, review_digest_mode='on_demand',
                min_seats=1, pooled_credits=True,
            )
            for interval in ('month', 'year'):
                PlanPrice.objects.create(plan=plan, currency='usd', interval=interval, amount_minor=0)
            for kind, value in limits.items():
                PlanLimit.objects.create(plan=plan, kind=kind, value=value)
            PlanFeature.objects.create(plan=plan, kind='certificates')

    Organization = apps.get_model('organizations', 'Organization')
    TrialGrant = apps.get_model('billing', 'TrialGrant')
    for org in Organization.objects.order_by('created_at'):
        TrialGrant.objects.get_or_create(
            user_id=org.created_by_id, kind=org.kind, defaults={'organization_id': org.pk},
        )


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0031_trial_per_kind'),
        ('organizations', '0021_organization_kind'),
    ]

    operations = [migrations.RunPython(add_trials, migrations.RunPython.noop)]
