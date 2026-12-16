from django.core.cache import cache
from django.db import migrations

#: Each kind's trial plan, as `TrialSettings.DEFAULTS` names it today.
TRIAL_FOR_KIND = {
    'personal': 'trial',
    'team': 'team_trial',
    'school': 'school_trial',
    'hiring': 'hiring_trial',
}


def remove_free(apps, schema_editor):
    """There is no free plan, only trials. Workspaces still on `free` move
    to their kind's trial plan, keeping their status and trial end, and
    the plan goes."""
    Plan = apps.get_model('billing', 'Plan')
    Subscription = apps.get_model('billing', 'Subscription')
    TrialSettings = apps.get_model('billing', 'TrialSettings')

    configured = dict(TrialSettings.objects.values_list('kind', 'plan__slug'))
    for kind, default in TRIAL_FOR_KIND.items():
        Subscription.objects.filter(plan_slug='free', organization__kind=kind).update(
            plan_slug=configured.get(kind, default),
        )
    Plan.objects.filter(slug='free').delete()
    # The cached catalog would still name it until it expired.
    cache.delete('billing:plan-catalog:v2')


class Migration(migrations.Migration):

    dependencies = [
        ('billing', '0038_plans_gate_credits_and_previews_only'),
    ]

    operations = [
        migrations.RunPython(remove_free, migrations.RunPython.noop),
    ]
