"""Team workspaces: a one-week team trial plan, and Team Plus and Team Max
become team plans rather than school ones.

The trial plan is added only to a catalog that predates it
(`DefaultPlans` fills an empty one), with the school trial's features."""

from django.db import migrations

TEAM_PLANS = ('team_plus', 'team_max')
TRIAL_LIMITS = {
    'active_projects': 3, 'active_sprints': 4, 'concurrent_voice': 1,
    'seats': 10, 'people_per_project': 5, 'live_previews': 3,
}


def add_team(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PlanLimit = apps.get_model('billing', 'PlanLimit')
    PlanFeature = apps.get_model('billing', 'PlanFeature')

    if Plan.objects.exists() and not Plan.objects.filter(slug='team_trial').exists():
        school_trial = Plan.objects.filter(slug='school_trial').first()
        plan = Plan.objects.create(
            slug='team_trial', name='Team trial', audience='team', is_listed=False, order=0,
            monthly_credits=3_000, rollover_days=0, trial_days=7, review_digest_mode='on_demand',
            min_seats=1, pooled_credits=True,
            preview_size=school_trial.preview_size if school_trial else None,
        )
        for interval in ('month', 'year'):
            PlanPrice.objects.create(plan=plan, currency='usd', interval=interval, amount_minor=0)
        for kind, value in TRIAL_LIMITS.items():
            PlanLimit.objects.create(plan=plan, kind=kind, value=value)
        for kind in PlanFeature.objects.filter(plan=school_trial).values_list('kind', flat=True):
            PlanFeature.objects.create(plan=plan, kind=kind)

    Plan.objects.filter(slug__in=TEAM_PLANS).update(audience='team')


def remove_team(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    Organization = apps.get_model('organizations', 'Organization')
    Organization.objects.filter(kind='team').update(kind='school')
    Plan.objects.filter(slug__in=TEAM_PLANS).update(audience='school')
    Plan.objects.filter(slug='team_trial').delete()


class Migration(migrations.Migration):
    dependencies = [
        ('billing', '0035_team_kind_choices'),
        ('organizations', '0022_alter_organization_kind'),
    ]

    operations = [migrations.RunPython(add_team, remove_team)]
