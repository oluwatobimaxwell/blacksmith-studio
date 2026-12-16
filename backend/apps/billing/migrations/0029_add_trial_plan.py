"""The trial plan, on a database whose catalog was made before it existed.

`DefaultPlans` writes it into an empty catalog; a catalog with rows is
staff's, so the trial plan is added here and only if it's missing.
"""

from django.db import migrations

FEATURES = ('certificates',)
LIMITS = {'active_projects': 1, 'active_sprints': 1, 'concurrent_voice': 1}


def add_trial_plan(apps, schema_editor):
    Plan = apps.get_model('billing', 'Plan')
    PlanPrice = apps.get_model('billing', 'PlanPrice')
    PlanLimit = apps.get_model('billing', 'PlanLimit')
    PlanFeature = apps.get_model('billing', 'PlanFeature')
    if not Plan.objects.exists() or Plan.objects.filter(slug='trial').exists():
        return
    plan = Plan.objects.create(
        slug='trial', name='Trial', audience='personal', is_listed=False, order=0,
        monthly_credits=500, rollover_days=0, trial_days=7, review_digest_mode='on_demand',
    )
    for interval in ('month', 'year'):
        PlanPrice.objects.create(plan=plan, currency='usd', interval=interval, amount_minor=0)
    for kind, value in LIMITS.items():
        PlanLimit.objects.create(plan=plan, kind=kind, value=value)
    for kind in FEATURES:
        PlanFeature.objects.create(plan=plan, kind=kind)


class Migration(migrations.Migration):
    dependencies = [('billing', '0028_trial_and_expiry')]

    operations = [migrations.RunPython(add_trial_plan, migrations.RunPython.noop)]
